import React, {useEffect, useState} from 'react';
import {
  BarChart3,
  ExternalLink,
  Github,
  Linkedin,
  Maximize2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sun,
  Moon,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {CommunicationCard} from '../types';
import {CREATOR_LINKS} from '../config/creator';
import {audioEngine, type AudioEngineState} from '../utils/audioEngine';
import {DEFAULT_COMMUNICATION_CARDS} from '../utils/storage';

type RegulationSection = 'cartoes' | 'respiracao' | 'som';

interface RegulationToolkitProps {
  cards: CommunicationCard[];
  onSaveCards: (cards: CommunicationCard[]) => void;
  initialSection?: RegulationSection;
  compactHeader?: boolean;
  onOpenAccessStats?: () => void;
}

const BREATH_PHASES = [
  {label: 'Inspire', hint: 'Puxe o ar devagar pelo nariz', scale: 1.24, durationSec: 4},
  {label: 'Segure', hint: 'Mantenha o ar confortavelmente', scale: 1.24, durationSec: 4},
  {label: 'Expire', hint: 'Solte o ar lentamente pela boca', scale: 0.86, durationSec: 4},
  {label: 'Pausa', hint: 'Descanse os ombros antes de recomeçar', scale: 0.86, durationSec: 4},
] as const;

const CARD_CATEGORIES = ['Sobrecarga', 'Comunicação', 'Pausa', 'Ambiente', 'Trabalho'];

export const RegulationToolkit: React.FC<RegulationToolkitProps> = ({
  cards,
  onSaveCards,
  initialSection = 'cartoes',
  compactHeader = false,
  onOpenAccessStats,
}) => {
  const [section, setSection] = useState<RegulationSection>(initialSection);

  // Estado dos Cartões Não-Verbais
  const [fullscreenCard, setFullscreenCard] = useState<CommunicationCard | null>(null);
  const [fullscreenLight, setFullscreenLight] = useState(false);
  const [addingCard, setAddingCard] = useState(false);
  const [newCardText, setNewCardText] = useState('');
  const [newCardCategory, setNewCardCategory] = useState('Comunicação');

  // Estado da Respiração 4-4-4-4
  const [breathingActive, setBreathingActive] = useState(false);
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [phaseElapsed, setPhaseElapsed] = useState(0); // 0..3 segundos
  const [cyclesCompleted, setCyclesCompleted] = useState(0);

  // Estado do Gerador de Som (Web Audio API)
  const [audioState, setAudioState] = useState<AudioEngineState>(() => audioEngine.getState());

  useEffect(() => {
    return audioEngine.subscribe(setAudioState);
  }, []);

  // Cronômetro calmo da respiração 4-4-4-4
  useEffect(() => {
    if (!breathingActive) return;
    const interval = window.setInterval(() => {
      setPhaseElapsed((prev) => {
        if (prev >= 3) {
          setPhaseIndex((currPhase) => {
            const next = (currPhase + 1) % 4;
            if (next === 0) {
              setCyclesCompleted((c) => c + 1);
            }
            return next;
          });
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [breathingActive]);

  // Fechar cartão tela cheia com Escape
  useEffect(() => {
    if (!fullscreenCard) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreenCard(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fullscreenCard]);

  const handleAddCard = (e: React.FormEvent) => {
    e.preventDefault();
    const text = newCardText.trim();
    if (!text) return;
    const created: CommunicationCard = {
      id: `custom-${Date.now()}`,
      text,
      category: newCardCategory,
      isDefault: false,
    };
    onSaveCards([created, ...cards]);
    setNewCardText('');
    setAddingCard(false);
  };

  const handleDeleteCard = (id: string) => {
    const remaining = cards.filter((c) => c.id !== id);
    onSaveCards(remaining.length > 0 ? remaining : DEFAULT_COMMUNICATION_CARDS);
  };

  const handleRestoreDefaults = () => {
    const customOnly = cards.filter((c) => !c.isDefault);
    onSaveCards([...customOnly, ...DEFAULT_COMMUNICATION_CARDS]);
  };

  const resetBreathing = () => {
    setBreathingActive(false);
    setPhaseIndex(0);
    setPhaseElapsed(0);
    setCyclesCompleted(0);
  };

  const formatRemaining = (sec: number | null) => {
    if (sec === null) return null;
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const currentPhase = BREATH_PHASES[phaseIndex];
  const countdownNumber = 4 - phaseElapsed;

  return (
    <div className="space-y-6">
      {/* Navegação interna previsível em 3 abas */}
      <div
        role="tablist"
        aria-label="Ferramentas de regulação sensorial"
        className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#ECEAE2] p-1 dark:bg-[#20232A]"
      >
        {(
          [
            {id: 'cartoes', label: 'Cartões'},
            {id: 'respiracao', label: 'Respiração 4-4-4-4'},
            {id: 'som', label: 'Som Ambiente'},
          ] as const
        ).map((tab) => {
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSection(tab.id)}
              className={`min-h-[44px] rounded-lg px-2 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap truncate ${
                active
                  ? 'bg-[#FBFAF7] text-[#1E2026] shadow-xs dark:bg-[#2B303B] dark:text-[#F3F4F6]'
                  : 'text-[#575B66] hover:text-[#1E2026] dark:text-[#9CA3AF] dark:hover:text-[#E6E8EC]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 1. Cartões de Comunicação Não-Verbal */}
      {section === 'cartoes' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[#575B66] dark:text-[#9CA3AF]">
              Toque em qualquer cartão para exibir em tela cheia com letras grandes.
            </p>
            <button
              type="button"
              onClick={() => setAddingCard((v) => !v)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#6B9080] bg-[#6B9080]/15 px-4 py-2 text-xs sm:text-sm font-medium text-[#1E2026] transition-colors hover:bg-[#6B9080]/25 dark:text-[#E6E8EC] whitespace-nowrap"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{addingCard ? 'Cancelar' : 'Novo cartão'}</span>
            </button>
          </div>

          {addingCard && (
            <form
              onSubmit={handleAddCard}
              className="rounded-2xl border border-[#DDD9CE] bg-[#FBFAF7] p-5 space-y-4 dark:border-[#2E333E] dark:bg-[#20232A]"
            >
              <div>
                <label
                  htmlFor="new-card-text"
                  className="block text-sm font-medium text-[#1E2026] dark:text-[#E6E8EC]"
                >
                  Texto do cartão personalizado
                </label>
                <textarea
                  id="new-card-text"
                  rows={3}
                  maxLength={220}
                  value={newCardText}
                  onChange={(e) => setNewCardText(e.target.value)}
                  placeholder="Ex.: Preciso de 10 minutos sem estímulos sonoros antes de continuar a conversa."
                  className="mt-2 w-full rounded-xl border border-[#D4CFC2] bg-[#F4F3EE] px-4 py-3 text-base text-[#1E2026] placeholder:text-[#787D8A] focus:border-[#6B9080] focus:outline-none dark:border-[#323846] dark:bg-[#181A1F] dark:text-[#E6E8EC]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {CARD_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setNewCardCategory(cat)}
                      className={`min-h-[38px] rounded-lg border px-3 py-1 text-xs font-medium transition-colors ${
                        newCardCategory === cat
                          ? 'border-[#5C7AEA] bg-[#5C7AEA]/15 text-[#1E2026] dark:text-[#E6E8EC]'
                          : 'border-[#DDD9CE] text-[#575B66] dark:border-[#2E333E] dark:text-[#9CA3AF]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={!newCardText.trim()}
                  className="min-h-[44px] rounded-xl bg-[#6B9080] px-5 py-2.5 text-sm font-semibold text-[#111417] transition-colors hover:bg-[#5E8272] disabled:opacity-50"
                >
                  Salvar cartão
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {cards.map((card) => (
              <div
                key={card.id}
                className="group flex flex-col justify-between rounded-2xl border border-[#DDD9CE] bg-[#FBFAF7] p-5 transition-colors hover:border-[#6B9080] dark:border-[#2E333E] dark:bg-[#20232A] dark:hover:border-[#6B9080]"
              >
                <button
                  type="button"
                  onClick={() => setFullscreenCard(card)}
                  className="text-left focus:outline-none"
                >
                  <span className="text-xs text-[#575B66] dark:text-[#9CA3AF]">
                    {card.category} {!card.isDefault && '· Personalizado'}
                  </span>
                  <p className="mt-2.5 text-lg font-medium leading-snug text-[#1E2026] dark:text-[#F3F4F6]">
                    {card.text}
                  </p>
                </button>

                <div className="mt-5 flex items-center justify-between border-t border-[#E5E2D9] pt-3.5 dark:border-[#2E333E]">
                  <button
                    type="button"
                    onClick={() => setFullscreenCard(card)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-medium text-[#527264] hover:underline dark:text-[#86B09E]"
                  >
                    <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Abrir em tela cheia</span>
                  </button>

                  {cards.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleDeleteCard(card.id)}
                      aria-label="Excluir cartão"
                      className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[#787D8A] transition-colors hover:bg-[#ECEAE2] hover:text-[#1E2026] dark:hover:bg-[#262A33] dark:hover:text-[#E6E8EC]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {cards.filter((c) => c.isDefault).length < DEFAULT_COMMUNICATION_CARDS.length && (
            <div className="pt-1">
              <button
                type="button"
                onClick={handleRestoreDefaults}
                className="text-xs text-[#575B66] underline-offset-4 hover:underline dark:text-[#9CA3AF]"
              >
                Restaurar cartões padrão
              </button>
            </div>
          )}
        </div>
      )}

      {/* 2. Guia Visual de Respiração 4-4-4-4 */}
      {section === 'respiracao' && (
        <div className="mx-auto max-w-xl rounded-2xl border border-[#DDD9CE] bg-[#FBFAF7] p-6 sm:p-10 text-center dark:border-[#2E333E] dark:bg-[#20232A]">
          <p className="text-xs text-[#575B66] dark:text-[#9CA3AF]">
            Respiração quadrada · 4s inspirar · 4s segurar · 4s expirar · 4s pausa
          </p>

          {/* Círculo visual lento e suave (sem piscar) */}
          <div className="my-10 flex items-center justify-center">
            <div className="relative flex h-52 w-52 items-center justify-center">
              <div
                aria-hidden="true"
                className="absolute inset-4 rounded-full bg-[#6B9080]/18 transition-transform duration-[4000ms] ease-in-out"
                style={{
                  transform: `scale(${breathingActive ? currentPhase.scale : 1})`,
                }}
              />
              <div
                aria-hidden="true"
                className="absolute inset-9 rounded-full border-2 border-[#6B9080]/60 transition-transform duration-[4000ms] ease-in-out"
                style={{
                  transform: `scale(${breathingActive ? currentPhase.scale : 1})`,
                }}
              />
              <div className="relative z-10 flex flex-col items-center">
                <span className="text-4xl font-semibold tabular-nums text-[#1E2026] dark:text-[#F3F4F6]">
                  {breathingActive ? countdownNumber : '4'}
                </span>
                <span className="mt-1 text-base font-medium text-[#527264] dark:text-[#86B09E]">
                  {breathingActive ? currentPhase.label : 'Pronto'}
                </span>
              </div>
            </div>
          </div>

          <p className="min-h-[24px] text-sm text-[#4B4F5A] dark:text-[#B8BEC9]">
            {breathingActive
              ? currentPhase.hint
              : 'Sem sons bruscos. Apenas acompanhe o ritmo visual no seu tempo.'}
          </p>

          {/* Indicador das 4 fases (também serve de fallback acessível para reduced-motion) */}
          <div className="mt-6 grid grid-cols-4 gap-2">
            {BREATH_PHASES.map((p, idx) => {
              const isCurrent = breathingActive && idx === phaseIndex;
              return (
                <div
                  key={p.label}
                  className={`rounded-lg border px-2 py-2 text-xs font-medium transition-colors ${
                    isCurrent
                      ? 'border-[#6B9080] bg-[#6B9080]/15 text-[#1E2026] dark:text-[#E6E8EC]'
                      : 'border-[#E5E2D9] text-[#787D8A] dark:border-[#2E333E]'
                  }`}
                >
                  {p.label}
                </div>
              );
            })}
          </div>

          <div className="mt-7 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setBreathingActive((a) => !a)}
              className="inline-flex min-h-[48px] min-w-[160px] items-center justify-center gap-2 rounded-xl bg-[#6B9080] px-6 py-3 text-sm font-semibold text-[#111417] transition-colors hover:bg-[#5E8272]"
            >
              {breathingActive ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              <span>{breathingActive ? 'Pausar guia' : 'Iniciar respiração'}</span>
            </button>

            {(breathingActive || cyclesCompleted > 0) && (
              <button
                type="button"
                onClick={resetBreathing}
                aria-label="Reiniciar ciclos de respiração"
                className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-[#DDD9CE] text-[#575B66] transition-colors hover:text-[#1E2026] dark:border-[#2E333E] dark:text-[#9CA3AF]"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}
          </div>

          {cyclesCompleted > 0 && (
            <p className="mt-4 text-xs tabular-nums text-[#575B66] dark:text-[#9CA3AF]">
              Ciclos completos nesta sessão: {cyclesCompleted}
            </p>
          )}
        </div>
      )}

      {/* 3. Gerador de Ruído Marrom / Chuva Suave (Web Audio API) */}
      {section === 'som' && (
        <div className="mx-auto max-w-2xl rounded-2xl border border-[#DDD9CE] bg-[#FBFAF7] p-6 sm:p-8 dark:border-[#2E333E] dark:bg-[#20232A]">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-base font-semibold text-[#1E2026] dark:text-[#E6E8EC]">
              Som ambiente gerado no aparelho
            </h3>
            <span className="text-xs text-[#575B66] dark:text-[#9CA3AF]">
              Funciona offline · entrada e saída suaves
            </span>
          </div>

          <p className="mt-1.5 text-sm text-[#575B66] dark:text-[#9CA3AF]">
            Áudio contínuo sintetizado via Web Audio API sem cortes bruscos, para mascarar ruídos
            externos imprevisíveis.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-3.5 md:grid-cols-2">
            <button
              type="button"
              onClick={() => audioEngine.play('brown')}
              aria-pressed={audioState.preset === 'brown'}
              className={`flex min-h-[84px] flex-col items-start justify-center rounded-2xl border p-5 text-left transition-colors ${
                audioState.preset === 'brown'
                  ? 'border-[#6B9080] bg-[#6B9080]/15 text-[#1E2026] dark:text-[#F3F4F6]'
                  : 'border-[#DDD9CE] bg-[#F4F3EE] text-[#1E2026] hover:border-[#6B9080] dark:border-[#2E333E] dark:bg-[#181A1F] dark:text-[#E6E8EC]'
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <span className="text-base font-semibold">Ruído marrom</span>
                {audioState.preset === 'brown' ? (
                  <Pause className="h-4 w-4 text-[#527264] dark:text-[#86B09E]" />
                ) : (
                  <Play className="h-4 w-4 text-[#787D8A]" />
                )}
              </div>
              <span className="mt-1 text-xs text-[#575B66] dark:text-[#9CA3AF]">
                Frequências graves e macias, menos agudo que o ruído branco.
              </span>
            </button>

            <button
              type="button"
              onClick={() => audioEngine.play('rain')}
              aria-pressed={audioState.preset === 'rain'}
              className={`flex min-h-[84px] flex-col items-start justify-center rounded-2xl border p-5 text-left transition-colors ${
                audioState.preset === 'rain'
                  ? 'border-[#5C7AEA] bg-[#5C7AEA]/15 text-[#1E2026] dark:text-[#F3F4F6]'
                  : 'border-[#DDD9CE] bg-[#F4F3EE] text-[#1E2026] hover:border-[#5C7AEA] dark:border-[#2E333E] dark:bg-[#181A1F] dark:text-[#E6E8EC]'
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <span className="text-base font-semibold">Chuva suave</span>
                {audioState.preset === 'rain' ? (
                  <Pause className="h-4 w-4 text-[#4A66D1] dark:text-[#8BA3F8]" />
                ) : (
                  <Play className="h-4 w-4 text-[#787D8A]" />
                )}
              </div>
              <span className="mt-1 text-xs text-[#575B66] dark:text-[#9CA3AF]">
                Chuva contínua e filtrada com variação lenta e previsível.
              </span>
            </button>
          </div>

          {/* Controle de volume suave */}
          <div className="mt-6 space-y-2 border-t border-[#E5E2D9] pt-5 dark:border-[#2E333E]">
            <div className="flex items-center justify-between text-sm">
              <label
                htmlFor="ambient-volume"
                className="flex items-center gap-2 font-medium text-[#1E2026] dark:text-[#E6E8EC]"
              >
                {audioState.volume === 0 ? (
                  <VolumeX className="h-4 w-4 text-[#787D8A]" />
                ) : (
                  <Volume2 className="h-4 w-4 text-[#527264] dark:text-[#86B09E]" />
                )}
                <span>Volume</span>
              </label>
              <span className="text-xs font-medium tabular-nums text-[#575B66] dark:text-[#9CA3AF]">
                {Math.round(audioState.volume * 100)}%
              </span>
            </div>

            <div className="relative flex items-center">
              <div className="pointer-events-none absolute inset-x-0 h-2.5 overflow-hidden rounded-full bg-[#E5E2D9] dark:bg-[#181A1F]">
                <div
                  className="h-full rounded-full bg-[#6B9080]"
                  style={{width: `${Math.round(audioState.volume * 100)}%`}}
                />
              </div>
              <input
                id="ambient-volume"
                type="range"
                min={0}
                max={100}
                step={5}
                value={Math.round(audioState.volume * 100)}
                onChange={(e) => audioEngine.setVolume(Number(e.target.value) / 100)}
                className="calm-slider relative z-10 h-9 w-full"
              />
            </div>
          </div>

          {/* Temporizador opcional de desligamento suave */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#575B66] dark:text-[#9CA3AF]">Desligar em:</span>
              {([null, 10, 20, 40] as const).map((mins) => (
                <button
                  key={String(mins)}
                  type="button"
                  onClick={() => audioEngine.setTimer(mins)}
                  className={`min-h-[38px] rounded-lg border px-3 py-1 text-xs font-medium tabular-nums transition-colors ${
                    audioState.timerMinutes === mins
                      ? 'border-[#6B9080] bg-[#6B9080]/15 text-[#1E2026] dark:text-[#E6E8EC]'
                      : 'border-[#DDD9CE] text-[#575B66] dark:border-[#2E333E] dark:text-[#9CA3AF]'
                  }`}
                >
                  {mins === null ? 'Contínuo' : `${mins} min`}
                </button>
              ))}
            </div>

            {audioState.preset !== 'none' && (
              <div className="flex items-center gap-3">
                {audioState.remainingSeconds !== null && (
                  <span className="text-xs tabular-nums text-[#575B66] dark:text-[#9CA3AF]">
                    Restante: {formatRemaining(audioState.remainingSeconds)}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => audioEngine.stop()}
                  className="min-h-[40px] rounded-lg border border-[#DDD9CE] px-3.5 py-1.5 text-xs font-medium text-[#1E2026] transition-colors hover:bg-[#ECEAE2] dark:border-[#2E333E] dark:text-[#E6E8EC] dark:hover:bg-[#262A33]"
                >
                  Silenciar agora
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal de Exibição em Tela Cheia para Cartão Não-Verbal */}
      {fullscreenCard && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Cartão de comunicação não-verbal em tela cheia"
          className={`fixed inset-0 z-[70] flex flex-col justify-between p-6 sm:p-10 transition-colors ${
            fullscreenLight
              ? 'bg-[#F4F3EE] text-[#181A1F]'
              : 'bg-[#14161A] text-[#F3F4F6]'
          }`}
        >
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs font-medium opacity-70">{fullscreenCard.category}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFullscreenLight((v) => !v)}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors ${
                  fullscreenLight
                    ? 'border-[#CFCAC0] bg-[#ECEAE2] text-[#181A1F]'
                    : 'border-[#2E333E] bg-[#20232A] text-[#E6E8EC]'
                }`}
              >
                {fullscreenLight ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                <span>{fullscreenLight ? 'Fundo escuro' : 'Fundo claro'}</span>
              </button>
              <button
                type="button"
                onClick={() => setFullscreenCard(null)}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors ${
                  fullscreenLight
                    ? 'border-[#CFCAC0] bg-[#181A1F] text-[#F4F3EE]'
                    : 'border-[#3B4252] bg-[#E6E8EC] text-[#181A1F]'
                }`}
              >
                <X className="h-4 w-4" />
                <span>Fechar</span>
              </button>
            </div>
          </div>

          <div className="mx-auto flex max-w-4xl flex-1 items-center justify-center py-8 text-center">
            <p className="font-display text-3xl sm:text-5xl md:text-6xl font-semibold leading-tight tracking-tight">
              {fullscreenCard.text}
            </p>
          </div>

          <p className="text-center text-xs opacity-60">
            Mostre esta tela para comunicar sem precisar falar.
          </p>
        </div>
      )}
      {/* Nota discreta de transparência, privacidade e contato no rodapé da aba Regulação */}
      {!compactHeader && (
        <aside
          aria-label="Privacidade, transparência e contato"
          className="space-y-4 border-t border-[#DDD9CE] pt-5 dark:border-[#262A33]"
        >
          <p className="text-xs leading-relaxed text-[#575B66] dark:text-[#8E96A4]">
            Seus registros e cartões ficam salvos apenas neste dispositivo. Este app é uma
            ferramenta de apoio diário e não substitui acompanhamento profissional.
          </p>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={CREATOR_LINKS.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#DDD9CE] bg-[#FBFAF7] px-3.5 py-2 text-xs font-medium text-[#1E2026] transition-colors hover:border-[#5C7AEA] hover:bg-[#ECEAE2] dark:border-[#2E333E] dark:bg-[#20232A] dark:text-[#E6E8EC] dark:hover:border-[#5C7AEA] dark:hover:bg-[#262A33]"
              >
                <Linkedin className="h-3.5 w-3.5 text-[#5C7AEA]" aria-hidden="true" />
                <span>{CREATOR_LINKS.linkedinLabel}</span>
                <ExternalLink className="h-3 w-3 opacity-60" aria-hidden="true" />
              </a>

              <a
                href={CREATOR_LINKS.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#DDD9CE] bg-[#FBFAF7] px-3.5 py-2 text-xs font-medium text-[#1E2026] transition-colors hover:border-[#6B9080] hover:bg-[#ECEAE2] dark:border-[#2E333E] dark:bg-[#20232A] dark:text-[#E6E8EC] dark:hover:border-[#6B9080] dark:hover:bg-[#262A33]"
              >
                <Github className="h-3.5 w-3.5 text-[#527264] dark:text-[#86B09E]" aria-hidden="true" />
                <span>{CREATOR_LINKS.githubLabel}</span>
                <ExternalLink className="h-3 w-3 opacity-60" aria-hidden="true" />
              </a>
            </div>

            {onOpenAccessStats && (
              <button
                type="button"
                onClick={onOpenAccessStats}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-transparent px-2.5 py-2 text-xs font-medium text-[#575B66] transition-colors hover:border-[#DDD9CE] hover:text-[#1E2026] dark:text-[#8E96A4] dark:hover:border-[#2E333E] dark:hover:text-[#E6E8EC]"
              >
                <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Painel de acessos</span>
              </button>
            )}
          </div>
        </aside>
      )}
    </div>
  );
};
