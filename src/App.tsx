import React, {useEffect, useState} from 'react';
import {
  BarChart3,
  BatteryMedium,
  Github,
  Linkedin,
  ListChecks,
  MessageSquareText,
  Moon,
  ShieldAlert,
  SlidersHorizontal,
  Sun,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import type {
  ActiveTaskPlan,
  AppTab,
  BatteryCheckIn,
  CommunicationCard,
  SavedTranslation,
  ThemeMode,
} from './types';
import {
  loadActiveTask,
  loadBatteryHistory,
  loadCommunicationCards,
  loadTheme,
  loadTranslations,
  saveActiveTask,
  saveBatteryHistory,
  saveCommunicationCards,
  saveTheme,
  saveTranslations,
} from './utils/storage';
import {audioEngine, type AudioEngineState} from './utils/audioEngine';
import {useOnlineStatus} from './hooks/useOnlineStatus';
import {PWAInstallButton} from './components/PWAInstallButton';
import {SocialTranslator} from './components/SocialTranslator';
import {TaskUnblocker} from './components/TaskUnblocker';
import {BatteryTracker} from './components/BatteryTracker';
import {RegulationToolkit} from './components/RegulationToolkit';
import {CrisisModeOverlay} from './components/CrisisModeOverlay';
import {AccessStatsModal} from './components/AccessStatsModal';
import {recordAnonymousVisit} from './firebase';
import {CREATOR_LINKS} from './config/creator';

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  mobileLabel: string;
  heading: string;
  subtitle: string;
  icon: React.FC<{className?: string}>;
}> = [
  {
    id: 'tradutor',
    label: 'Tradutor',
    mobileLabel: 'Tradutor',
    heading: 'Tradutor Social e Corporativo',
    subtitle: 'Decodifique subtextos, identifique o tom emocional e escolha uma resposta clara.',
    icon: MessageSquareText,
  },
  {
    id: 'tarefas',
    label: 'Destravador',
    mobileLabel: 'Destravador',
    heading: 'Destravador de Tarefas',
    subtitle: 'Divida tarefas grandes em micro-passos de 2 a 5 minutos, um passo por vez.',
    icon: ListChecks,
  },
  {
    id: 'bateria',
    label: 'Bateria',
    mobileLabel: 'Bateria',
    heading: 'Bateria Social e Sensorial',
    subtitle: 'Check-in de 10 segundos para perceber seus limites antes da exaustão.',
    icon: BatteryMedium,
  },
  {
    id: 'regulacao',
    label: 'Regulação',
    mobileLabel: 'Regulação',
    heading: 'Cartões e Regulação Sensorial',
    subtitle: 'Cartões não-verbais em tela cheia, respiração 4-4-4-4 e som ambiente offline.',
    icon: SlidersHorizontal,
  },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>(() => {
    if (typeof window === 'undefined') return 'tradutor';
    const aba = new URLSearchParams(window.location.search).get('aba');
    if (aba === 'tarefas' || aba === 'bateria' || aba === 'regulacao' || aba === 'tradutor') {
      return aba;
    }
    return 'tradutor';
  });
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [crisisOpen, setCrisisOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('modo') === 'crise';
  });
  const [accessStatsOpen, setAccessStatsOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('painel') === 'acessos';
  });

  const [cards, setCards] = useState<CommunicationCard[]>(() => loadCommunicationCards());
  const [batteryHistory, setBatteryHistory] = useState<BatteryCheckIn[]>(() =>
    loadBatteryHistory()
  );
  const [activeTask, setActiveTask] = useState<ActiveTaskPlan | null>(() => loadActiveTask());
  const [translations, setTranslations] = useState<SavedTranslation[]>(() => loadTranslations());
  const [audioState, setAudioState] = useState<AudioEngineState>(() => audioEngine.getState());

  const isOnline = useOnlineStatus();

  useEffect(() => {
    void recordAnonymousVisit();
  }, []);

  useEffect(() => {
    return audioEngine.subscribe(setAudioState);
  }, []);

  // Sincroniza classe .dark e meta theme-color
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#181A1F' : '#F4F3EE');
    }
    saveTheme(theme);
  }, [theme]);

  const handleTabSelect = (tab: AppTab) => {
    setActiveTab(tab);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleSaveCards = (updated: CommunicationCard[]) => {
    setCards(updated);
    saveCommunicationCards(updated);
  };

  const handleAddBatteryCheckIn = (entry: BatteryCheckIn) => {
    const updated = [entry, ...batteryHistory];
    setBatteryHistory(updated);
    saveBatteryHistory(updated);
  };

  const handleDeleteBatteryCheckIn = (id: string) => {
    const updated = batteryHistory.filter((item) => item.id !== id);
    setBatteryHistory(updated);
    saveBatteryHistory(updated);
  };

  const handlePlanChange = (plan: ActiveTaskPlan | null) => {
    setActiveTask(plan);
    saveActiveTask(plan);
  };

  const handleSaveTranslation = (item: SavedTranslation) => {
    const updated = [item, ...translations].slice(0, 8);
    setTranslations(updated);
    saveTranslations(updated);
  };

  const handleClearTranslations = () => {
    setTranslations([]);
    saveTranslations([]);
  };

  const currentNav = NAV_ITEMS.find((item) => item.id === activeTab) ?? NAV_ITEMS[0];
  const latestBatteryLevel = batteryHistory[0]?.level ?? null;

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#F4F3EE] text-[#1E2026] transition-colors duration-200 dark:bg-[#181A1F] dark:text-[#E6E8EC]">
      {/* Cabeçalho superior estilo app Android nativo: Título, Tema Claro/Escuro e Modo Crise */}
      <header className="sticky top-0 z-30 h-14 md:h-16 border-b border-[#DDD9CE] bg-[#F4F3EE]/95 backdrop-blur-md dark:border-[#262A33] dark:bg-[#181A1F]/95">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-3 md:gap-8 px-4 sm:px-6">
          {/* Título */}
          <button
            type="button"
            onClick={() => handleTabSelect('tradutor')}
            className="font-display text-base sm:text-lg font-semibold tracking-tight text-[#1E2026] dark:text-[#F3F4F6] whitespace-nowrap shrink-0"
          >
            Espectro Adulto
          </button>

          {/* Navegação desktop (>= 768px) */}
          <nav
            aria-label="Navegação principal"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTabSelect(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative py-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-[#1E2026] dark:text-[#F3F4F6]'
                      : 'text-[#575B66] hover:text-[#1E2026] dark:text-[#9CA3AF] dark:hover:text-[#E6E8EC]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-[#6B9080]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Ações do topo: Tema (Claro/Escuro) + Modo Crise */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              aria-label={
                theme === 'dark' ? 'Ativar modo claro quente' : 'Ativar modo escuro suave'
              }
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#DDD9CE] bg-[#FBFAF7] px-2.5 sm:px-3 py-1.5 text-xs font-medium text-[#1E2026] transition-colors hover:bg-[#ECEAE2] active:scale-[0.98] dark:border-[#2E333E] dark:bg-[#20232A] dark:text-[#E6E8EC] dark:hover:bg-[#262A33] whitespace-nowrap shrink-0"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-4 w-4 text-[#D8A878]" aria-hidden="true" />
                  <span>Claro</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 text-[#5C7AEA]" aria-hidden="true" />
                  <span>Escuro</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setCrisisOpen(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#6B9080] px-3 sm:px-4 py-1.5 text-xs sm:text-sm font-semibold text-[#111417] transition-colors hover:bg-[#5E8272] active:scale-[0.98] whitespace-nowrap shrink-0"
            >
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              <span>Modo Crise</span>
            </button>
          </div>
        </div>
      </header>

      {/* Conteúdo principal com pb-24 no mobile para não ficar atrás da Bottom Bar */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-24 sm:px-6 md:pt-8 md:pb-12">
        {/* Aviso discreto de modo offline (sem pontos piscantes) */}
        {!isOnline && (
          <div
            role="status"
            className="mb-5 flex items-center gap-2.5 rounded-xl border border-[#DDD9CE] bg-[#FBFAF7] px-4 py-2.5 text-xs text-[#4B4F5A] dark:border-[#2E333E] dark:bg-[#20232A] dark:text-[#B8BEC9]"
          >
            <WifiOff className="h-4 w-4 shrink-0 text-[#5C7AEA]" aria-hidden="true" />
            <span>
              Modo offline ativo — Cartões, Respiração, Som Ambiente e Bateria seguem disponíveis.
            </span>
          </div>
        )}

        {/* Cabeçalho da seção atual + controles utilitários contextuais (som ativo / instalar PWA) */}
        <div className="mb-6 flex flex-col gap-3 border-b border-[#DDD9CE] pb-4 dark:border-[#262A33] sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-semibold tracking-tight text-[#1E2026] dark:text-[#F3F4F6]">
              {currentNav.heading}
            </h1>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[#575B66] dark:text-[#9CA3AF]">
              {currentNav.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {audioState.preset !== 'none' && (
              <button
                type="button"
                onClick={() => audioEngine.stop()}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#6B9080] bg-[#6B9080]/15 px-3 py-2 text-xs font-medium text-[#1E2026] transition-colors hover:bg-[#6B9080]/25 dark:text-[#E6E8EC] whitespace-nowrap"
              >
                <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  Pausar {audioState.preset === 'brown' ? 'ruído marrom' : 'chuva'}
                </span>
              </button>
            )}

            <PWAInstallButton />
          </div>
        </div>

        {/* Módulo ativo */}
        {activeTab === 'tradutor' && (
          <SocialTranslator
            history={translations}
            onSaveTranslation={handleSaveTranslation}
            onClearHistory={handleClearTranslations}
            isOnline={isOnline}
          />
        )}

        {activeTab === 'tarefas' && (
          <TaskUnblocker
            activePlan={activeTask}
            onPlanChange={handlePlanChange}
            latestBatteryLevel={latestBatteryLevel}
            isOnline={isOnline}
          />
        )}

        {activeTab === 'bateria' && (
          <BatteryTracker
            history={batteryHistory}
            onAddCheckIn={handleAddBatteryCheckIn}
            onDeleteCheckIn={handleDeleteBatteryCheckIn}
            onOpenCrisisMode={() => setCrisisOpen(true)}
          />
        )}

        {activeTab === 'regulacao' && (
          <RegulationToolkit
            cards={cards}
            onSaveCards={handleSaveCards}
            onOpenAccessStats={() => setAccessStatsOpen(true)}
          />
        )}
      </main>

      {/* Rodapé discreto no desktop */}
      <footer className="hidden md:block border-t border-[#DDD9CE] py-5 text-xs text-[#575B66] dark:border-[#262A33] dark:text-[#848C9A]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6">
          <span>Espectro Adulto · Privacidade local no navegador</span>
          <div className="flex items-center gap-5">
            <a
              href={CREATOR_LINKS.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-[#1E2026] dark:hover:text-[#E6E8EC]"
            >
              <Linkedin className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{CREATOR_LINKS.linkedinLabel}</span>
            </a>
            <a
              href={CREATOR_LINKS.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-[#1E2026] dark:hover:text-[#E6E8EC]"
            >
              <Github className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{CREATOR_LINKS.githubLabel}</span>
            </a>
            <button
              type="button"
              onClick={() => setAccessStatsOpen(true)}
              className="inline-flex items-center gap-1.5 transition-colors hover:text-[#1E2026] dark:hover:text-[#E6E8EC]"
            >
              <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Painel de acessos</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Barra de Navegação Inferior nativa Android (< 768px) com min-h-[56px] */}
      <nav
        aria-label="Navegação inferior"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#DDD9CE] bg-[#F4F3EE]/95 backdrop-blur-md pb-safe dark:border-[#262A33] dark:bg-[#181A1F]/95 md:hidden"
      >
        <div className="grid grid-cols-4 items-stretch px-1 py-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTabSelect(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-xl px-1 transition-colors active:scale-[0.97] ${
                  active
                    ? 'text-[#1E2026] dark:text-[#F3F4F6]'
                    : 'text-[#575B66] dark:text-[#8E96A4]'
                }`}
              >
                <span
                  className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                    active ? 'bg-[#6B9080]/25 text-[#3F6354] dark:text-[#8FB8A7]' : ''
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <span
                  className={`text-[11px] leading-none tracking-tight whitespace-nowrap ${
                    active ? 'font-semibold' : 'font-medium'
                  }`}
                >
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modo Crise & Sobrecarga Sensorial em 1 Toque */}
      <CrisisModeOverlay
        isOpen={crisisOpen}
        onClose={() => setCrisisOpen(false)}
        cards={cards}
        onSaveCards={handleSaveCards}
      />

      {/* Painel privado de acessos (somente proprietário autenticado) */}
      <AccessStatsModal isOpen={accessStatsOpen} onClose={() => setAccessStatsOpen(false)} />
    </div>
  );
}
