import React, {useEffect, useState} from 'react';
import {
  ArrowLeft,
  Menu,
  Moon,
  ShieldAlert,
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
import {getFeatureById} from './config/navigation';
import {AutoHideSidebar} from './components/AutoHideSidebar';
import {HomeLanding} from './components/HomeLanding';
import {SocialTranslator} from './components/SocialTranslator';
import {TaskUnblocker} from './components/TaskUnblocker';
import {BatteryTracker} from './components/BatteryTracker';
import {RegulationToolkit} from './components/RegulationToolkit';
import {CrisisModeOverlay} from './components/CrisisModeOverlay';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>(() => {
    if (typeof window === 'undefined') return 'inicio';
    const aba = new URLSearchParams(window.location.search).get('aba');
    if (aba === 'tarefas' || aba === 'bateria' || aba === 'regulacao' || aba === 'tradutor') {
      return aba;
    }
    return 'inicio';
  });

  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [crisisOpen, setCrisisOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('modo') === 'crise';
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
      metaTheme.setAttribute('content', theme === 'dark' ? '#161822' : '#FAF8F5');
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

  const latestBatteryLevel = batteryHistory[0]?.level ?? null;
  const activeFeature = activeTab !== 'inicio' ? getFeatureById(activeTab) : null;

  return (
    <div className="relative min-h-[100dvh] flex flex-col overflow-x-hidden bg-[#FAF8F5] text-[#3F414E] transition-colors duration-200 dark:bg-[#161822] dark:text-[#F1F2F7]">
      {/* Formas orgânicas suaves de fundo (inspiradas no visual Silent Moon) */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full"
        >
          <path
            d="M1040 -40C1140 120 1090 310 920 420C750 530 780 740 960 940H1480V-40H1040Z"
            className="fill-[#F3EEE7] dark:fill-[#1C2030]"
          />
          <path
            d="M-60 540C110 470 290 520 380 650C470 780 390 910 210 960H-60V540Z"
            className="fill-[#F5F0E9] dark:fill-[#1A1D2B]"
          />
        </svg>
      </div>

      {/* Barra lateral que se oculta automaticamente */}
      <AutoHideSidebar
        isOpen={sidebarOpen}
        onOpen={() => setSidebarOpen(true)}
        onClose={() => setSidebarOpen(false)}
        activeTab={activeTab}
        onSelectTab={handleTabSelect}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onOpenCrisisMode={() => setCrisisOpen(true)}
      />

      {/* Controles discretos no topo (sem barra de navegação no header) */}
      <div className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 pt-4 sm:px-6 sm:pt-5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            onMouseEnter={() => setSidebarOpen(true)}
            aria-label="Abrir barra lateral de navegação"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-[#EAE4DC] bg-[#FFFDFB]/90 px-3.5 py-2 text-xs sm:text-sm font-medium text-[#3F414E] shadow-[0_2px_10px_rgba(63,65,78,0.04)] backdrop-blur-xs transition-colors hover:border-[#7C86E8] hover:bg-[#FFFDFB] dark:border-[#2B2F42] dark:bg-[#1E2130]/90 dark:text-[#F1F2F7] dark:hover:border-[#7C86E8] whitespace-nowrap shrink-0"
          >
            <Menu className="h-4 w-4 text-[#7C86E8]" aria-hidden="true" />
            <span>Menu</span>
          </button>

          {activeTab !== 'inicio' && (
            <button
              type="button"
              onClick={() => handleTabSelect('inicio')}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl px-3 py-2 text-xs sm:text-sm font-medium text-[#75788A] transition-colors hover:bg-[#F2EEE8] hover:text-[#3F414E] dark:text-[#969CB5] dark:hover:bg-[#232738] dark:hover:text-[#F1F2F7] whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Início</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {audioState.preset !== 'none' && (
            <button
              type="button"
              onClick={() => audioEngine.stop()}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border border-[#6E947A]/40 bg-[#EAF3E8] px-3 py-2 text-xs font-medium text-[#3F414E] transition-colors hover:bg-[#DFECDC] dark:border-[#6E947A]/40 dark:bg-[#212D26] dark:text-[#E6EFE9] whitespace-nowrap"
            >
              <VolumeX className="h-3.5 w-3.5 text-[#4E7459] dark:text-[#8DC09C]" aria-hidden="true" />
              <span className="hidden sm:inline">
                Pausar {audioState.preset === 'brown' ? 'ruído marrom' : 'chuva'}
              </span>
              <span className="sm:hidden">Pausar som</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border border-[#EAE4DC] bg-[#FFFDFB]/90 px-3 py-2 text-xs font-medium text-[#3F414E] shadow-[0_2px_10px_rgba(63,65,78,0.04)] backdrop-blur-xs transition-colors hover:bg-[#F5F2EC] dark:border-[#2B2F42] dark:bg-[#1E2130]/90 dark:text-[#F1F2F7] dark:hover:bg-[#25293B] whitespace-nowrap shrink-0"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-4 w-4 text-[#E4A863]" aria-hidden="true" />
                <span>Claro</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-[#7C86E8]" aria-hidden="true" />
                <span>Escuro</span>
              </>
            )}
          </button>

          {activeTab !== 'inicio' && (
            <button
              type="button"
              onClick={() => setCrisisOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-[#F2DFD1] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#3F414E] transition-colors hover:bg-[#EBD2BF] dark:bg-[#312A36] dark:text-[#F5E7DC] dark:hover:bg-[#3D3444] whitespace-nowrap shrink-0"
            >
              <ShieldAlert
                className="h-4 w-4 text-[#C86D5B] dark:text-[#F09A89]"
                aria-hidden="true"
              />
              <span>Modo Crise</span>
            </button>
          )}
        </div>
      </div>

      {/* Conteúdo principal */}
      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 pt-4 pb-12 sm:px-6 md:pt-6">
        {/* Aviso discreto de modo offline */}
        {!isOnline && (
          <div
            role="status"
            className="mx-auto mb-5 flex max-w-4xl items-center gap-2.5 rounded-2xl border border-[#EAE4DC] bg-[#FFFDFB] px-4 py-3 text-xs text-[#5A5D6E] dark:border-[#2B2F42] dark:bg-[#1E2130] dark:text-[#A5AAC0]"
          >
            <WifiOff className="h-4 w-4 shrink-0 text-[#7C86E8]" aria-hidden="true" />
            <span>
              Modo offline ativo — Cartões, Respiração, Som Ambiente e Recarregar seguem disponíveis.
            </span>
          </div>
        )}

        {/* Menu inicial (Landing Page) */}
        {activeTab === 'inicio' && (
          <HomeLanding
            onSelectTab={(tab) => handleTabSelect(tab)}
            onOpenCrisisMode={() => setCrisisOpen(true)}
            latestBatteryLevel={latestBatteryLevel}
          />
        )}

        {/* Cabeçalho temático de cada funcionalidade (no mesmo esquema visual da landing) */}
        {activeFeature && (
          <section
            aria-label={`Seção ${activeFeature.title}`}
            className={`mb-7 overflow-hidden rounded-[26px] border border-[#EAE4DC]/80 ${activeFeature.bannerBg} dark:border-[#2B2F42]`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-5 sm:p-6">
              <div className="min-w-0">
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#3F414E] dark:text-[#F1F2F7]">
                  {activeFeature.title}
                </h1>
                <p className="mt-1.5 max-w-xl text-sm sm:text-base leading-relaxed text-[#5A5D6E] dark:text-[#A5AAC0]">
                  {activeFeature.description}
                </p>
              </div>

              <div
                className={`relative hidden h-20 w-36 shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br ${activeFeature.fallbackGradient} sm:block shadow-xs`}
              >
                <img
                  src={activeFeature.image}
                  alt={activeFeature.imageAlt}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </section>
        )}

        {/* Módulos */}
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
          <RegulationToolkit cards={cards} onSaveCards={handleSaveCards} />
        )}
      </main>

      {/* Modo Crise & Sobrecarga Sensorial em 1 Toque */}
      <CrisisModeOverlay
        isOpen={crisisOpen}
        onClose={() => setCrisisOpen(false)}
        cards={cards}
        onSaveCards={handleSaveCards}
      />
    </div>
  );
}
