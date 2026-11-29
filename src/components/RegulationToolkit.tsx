import React, {useEffect, useState} from 'react';
import {
  ExternalLink,
  Github,
  Linkedin,
  Maximize2,
  MessageSquarePlus,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sun,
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
  const [phaseElapsed, setPhaseElapsed] = useState(0);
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
        className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[#F3EFE9] p-1 dark:bg-[#1E2130]"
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
              className={`min-h-[44px] rounded-xl px-2 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap truncate ${
                active
                  ? 'bg-[#FFFDFB] text-[#3F414E] shadow-xs dark:bg-[#2A2E44] dark:text-[#F1F2F7]'
                  : 'text-[#75788A] hover:text-[#3F414E] dark:text-[#969CB5] dark:hover:text-[#F1F2F7]'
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
            <p className="text-sm text-[#75788A] dark:text-[#969CB5]">
              Toque em qualquer cartão para exibir em tela cheia com letras grandes.
            </p>
            <button
              type="button"
              onClick={() => setAddingCard((v) => !v)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-[#6E947A] bg-[#EAF3E8] px-4 py-2 text-xs sm:text-sm font-medium text-[#3F414E] transition-colors hover:bg-[#DFECDC] dark:border-[#6E947A]/60 dark:bg-[#212D26] dark:text-[#F1F2F7] whitespace-nowrap"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{addingCard ? 'Cancelar' : 'Novo cartão'}</span>
            </button>
          </div>

          {addingCard && (
            <form
              onSubmit={handleAddCard}
              className="rounded-[24px] border border-[#EAE4DC] bg-[#FFFDFB] p-5 space-y-4 shadow-[0_4px_20px_rgba(63,65,78,0.04)] dark:border-[#2B2F42] dark:bg-[#1E2130]"
            >
              <div>
                <label
                  htmlFor="new-card-text"
                  className="block text-sm font-semibold text-[#3F414E] dark:text-[#F1F2F7]"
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
                  className="mt-2 w-full rounded-2xl border border-[#E3DDD3] bg-[#FAF8F5] px-4 py-3 text-base text-[#3F414E] placeholder:text-[#9699AA] focus:border-[#6E947A] focus:outline-none dark:border-[#30354A] dark:bg-[#161822] dark:text-[#F1F2F7]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {CARD_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setNewCardCategory(cat)}
                      className={`min-h-[38px] rounded-xl border px-3 py-1 text-xs font-medium transition-colors ${
                        newCardCategory === cat
                          ? 'border-[#7C86E8] bg-[#ECEEFF] text-[#3F414E] dark:border-[#8E97FD] dark:bg-[#232740] dark:text-[#F1F2F7]'
                          : 'border-[#EAE4DC] text-[#75788A] dark:border-[#2B2F42] dark:text-[#969CB5]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={!newCardText.trim()}
                  className="min-h-[44px] rounded-2xl bg-[#6E947A] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#5E836A] disabled:opacity-50"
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
                className="group flex flex-col justify-between rounded-[24px] border border-[#EAE4DC] bg-[#FFFDFB] p-5 shadow-[0_4px_20px_rgba(63,65,78,0.04)] transition-colors hover:border-[#6E947A] dark:border-[#2B2F42] dark:bg-[#1E2130] dark:hover:border-[#6E947A]"
              >
                <button
                  type="button"
                  onClick={() => setFullscreenCard(card)}
                  className="text-left focus:outline-none"
                >
                  <span className="text-xs text-[#75788A] dark:text-[#969CB5]">
                    {card.category} {!card.isDefault && '· Personalizado'}
                  </span>
                  <p className="mt-2.5 text-lg font-medium leading-snug text-[#3F414E] dark:text-[#F1F2F7]">
                    {card.text}
                  </p>
                </button>

                <div className="mt-5 flex items-center justify-between border-t border-[#EFEAE2] pt-3.5 dark:border-[#2B2F42]">
                  <button
                    type="button"
                    onClick={() => setFullscreenCard(card)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-[#4E7459] hover:underline dark:text-[#8DC09C]"
                  >
                    <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Abrir em tela cheia</span>
                  </button>

                  {cards.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleDeleteCard(card.id)}
                      aria-label="Excluir cartão"
                      className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-[#8E92A4] transition-colors hover:bg-[#F3EFE9] hover:text-[#3F414E] dark:hover:bg-[#25293B] dark:hover:text-[#F1F2F7]"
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
                className="text-xs text-[#75788A] underline-offset-4 hover:underline dark:text-[#969CB5]"
              >
                Restaurar cartões padrão
              </button>
            </div>
          )}
        </div>
      )}

      {/* 2. Guia Visual de Respiração 4-4-4-4 */}
      {section === 'respiracao' && (
        <div className="mx-auto max-w-xl rounded-[24px] border border-[#EAE4DC] bg-[#FFFDFB] p-6 sm:p-10 text-center shadow-[0_4px_20px_rgba(63,65,78,0.04)] dark:border-[#2B2F42] dark:bg-[#1E2130]">
          <p className="text-xs text-[#75788A] dark:text-[#969CB5]">
            Respiração quadrada · 4s inspirar · 4s segurar · 4s expirar · 4s pausa
          </p>

          <div className="my-10 flex items-center justify-center">
            <div className="relative flex h-52 w-52 items-center justify-center">
              <div
                aria-hidden="true"
                className="absolute inset-4 rounded-full bg-[#6E947A]/20 transition-transform duration-[4000ms] ease-in-out"
                style={{
                  transform: `scale(${breathingActive ? currentPhase.scale : 1})`,
                }}
              />
              <div
                aria-hidden="true"
                className="absolute inset-9 rounded-full border-2 border-[#6E947A]/60 transition-transform duration-[4000ms] ease-in-out"
                style={{
                  transform: `scale(${breathingActive ? currentPhase.scale : 1})`,
                }}
              />
              <div className="relative z-10 flex flex-col items-center">
                <span className="font-display text-4xl font-bold tabular-nums text-[#3F414E] dark:text-[#F1F2F7]">
                  {breathingActive ? countdownNumber : '4'}
                </span>
                <span className="mt-1 text-base font-medium text-[#4E7459] dark:text-[#8DC09C]">
                  {breathingActive ? currentPhase.label : 'Pronto'}
                </span>
              </div>
            </div>
          </div>

          <p className="min-h-[24px] text-sm text-[#5A5D6E] dark:text-[#A5AAC0]">
            {breathingActive
              ? currentPhase.hint
              : 'Sem sons bruscos. Apenas acompanhe o ritmo visual no seu tempo.'}
          </p>

          <div className="mt-6 grid grid-cols-4 gap-2">
            {BREATH_PHASES.map((p, idx) => {
              const isCurrent = breathingActive && idx === phaseIndex;
              return (
                <div
                  key={p.label}
                  className={`rounded-xl border px-2 py-2 text-xs font-medium transition-colors ${
                    isCurrent
                      ? 'border-[#6E947A] bg-[#EAF3E8] text-[#3F414E] dark:bg-[#212D26] dark:text-[#F1F2F7]'
                      : 'border-[#EFEAE2] text-[#8E92A4] dark:border-[#2B2F42]'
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
              className="inline-flex min-h-[48px] min-w-[160px] items-center justify-center gap-2 rounded-2xl bg-[#6E947A] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#5E836A]"
            >
              {breathingActive ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              <span>{breathingActive ? 'Pausar guia' : 'Iniciar respiração'}</span>
            </button>

            {(breathingActive || cyclesCompleted > 0) && (
              <button
                type="button"
                onClick={resetBreathing}
                aria-label="Reiniciar ciclos de respiração"
                className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-2xl border border-[#EAE4DC] text-[#75788A] transition-colors hover:text-[#3F414E] dark:border-[#2B2F42] dark:text-[#969CB5]"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}
          </div>

          {cyclesCompleted > 0 && (
            <p className="mt-4 text-xs tabular-nums text-[#75788A] dark:text-[#969CB5]">
              Ciclos completos nesta sessão: {cyclesCompleted}
            </p>
          )}
        </div>
      )}

      {/* 3. Gerador de Ruído Marrom / Chuva Suave (Web Audio API) */}
      {section === 'som' && (
        <div className="mx-auto max-w-2xl rounded-[24px] border border-[#EAE4DC] bg-[#FFFDFB] p-6 sm:p-8 shadow-[0_4px_20px_rgba(63,65,78,0.04)] dark:border-[#2B2F42] dark:bg-[#1E2130]">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-display text-base font-bold text-[#3F414E] dark:text-[#F1F2F7]">
              Som ambiente gerado no aparelho
            </h3>
            <span className="text-xs text-[#75788A] dark:text-[#969CB5]">
              Funciona offline · entrada e saída suaves
            </span>
          </div>

          <p className="mt-1.5 text-sm text-[#75788A] dark:text-[#969CB5]">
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
                  ? 'border-[#6E947A] bg-[#EAF3E8] text-[#3F414E] dark:bg-[#212D26] dark:text-[#F1F2F7]'
                  : 'border-[#EAE4DC] bg-[#FAF8F5] text-[#3F414E] hover:border-[#6E947A] dark:border-[#2E3348] dark:bg-[#161822] dark:text-[#F1F2F7]'
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <span className="text-base font-semibold">Ruído marrom</span>
                {audioState.preset === 'brown' ? (
                  <Pause className="h-4 w-4 text-[#4E7459] dark:text-[#8DC09C]" />
                ) : (
                  <Play className="h-4 w-4 text-[#8E92A4]" />
                )}
              </div>
              <span className="mt-1 text-xs text-[#75788A] dark:text-[#969CB5]">
                Frequências graves e macias, menos agudo que o ruído branco.
              </span>
            </button>

            <button
              type="button"
              onClick={() => audioEngine.play('rain')}
              aria-pressed={audioState.preset === 'rain'}
              className={`flex min-h-[84px] flex-col items-start justify-center rounded-2xl border p-5 text-left transition-colors ${
                audioState.preset === 'rain'
                  ? 'border-[#7C86E8] bg-[#ECEEFF] text-[#3F414E] dark:bg-[#232740] dark:text-[#F1F2F7]'
                  : 'border-[#EAE4DC] bg-[#FAF8F5] text-[#3F414E] hover:border-[#7C86E8] dark:border-[#2E3348] dark:bg-[#161822] dark:text-[#F1F2F7]'
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <span className="text-base font-semibold">Chuva suave</span>
                {audioState.preset === 'rain' ? (
                  <Pause className="h-4 w-4 text-[#5A65D1] dark:text-[#9DA6FF]" />
                ) : (
                  <Play className="h-4 w-4 text-[#8E92A4]" />
                )}
              </div>
              <span className="mt-1 text-xs text-[#75788A] dark:text-[#969CB5]">
                Chuva contínua e filtrada com variação lenta e previsível.
              </span>
            </button>
          </div>

          {/* Controle de volume suave */}
          <div className="mt-6 space-y-2 border-t border-[#EFEAE2] pt-5 dark:border-[#2B2F42]">
            <div className="flex items-center justify-between text-sm">
              <label
                htmlFor="ambient-volume"
                className="flex items-center gap-2 font-semibold text-[#3F414E] dark:text-[#F1F2F7]"
              >
                {audioState.volume === 0 ? (
                  <VolumeX className="h-4 w-4 text-[#8E92A4]" />
                ) : (
                  <Volume2 className="h-4 w-4 text-[#4E7459] dark:text-[#8DC09C]" />
                )}
                <span>Volume</span>
              </label>
              <span className="text-xs font-medium tabular-nums text-[#75788A] dark:text-[#969CB5]">
                {Math.round(audioState.volume * 100)}%
              </span>
            </div>

            <div className="relative flex items-center">
              <div className="pointer-events-none absolute inset-x-0 h-2.5 overflow-hidden rounded-full bg-[#EFEAE2] dark:bg-[#161822]">
                <div
                  className="h-full rounded-full bg-[#5DA89A]"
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
              <span className="text-xs text-[#75788A] dark:text-[#969CB5]">Desligar em:</span>
              {([null, 10, 20, 40] as const).map((mins) => (
                <button
                  key={String(mins)}
                  type="button"
                  onClick={() => audioEngine.setTimer(mins)}
                  className={`min-h-[38px] rounded-xl border px-3 py-1 text-xs font-medium tabular-nums transition-colors ${
                    audioState.timerMinutes === mins
                      ? 'border-[#6E947A] bg-[#EAF3E8] text-[#3F414E] dark:bg-[#212D26] dark:text-[#F1F2F7]'
                      : 'border-[#EAE4DC] text-[#75788A] dark:border-[#2B2F42] dark:text-[#969CB5]'
                  }`}
                >
                  {mins === null ? 'Contínuo' : `${mins} min`}
                </button>
              ))}
            </div>

            {audioState.preset !== 'none' && (
              <div className="flex items-center gap-3">
                {audioState.remainingSeconds !== null && (
                  <span className="text-xs tabular-nums text-[#75788A] dark:text-[#969CB5]">
                    Restante: {formatRemaining(audioState.remainingSeconds)}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => audioEngine.stop()}
                  className="min-h-[40px] rounded-xl border border-[#EAE4DC] px-3.5 py-1.5 text-xs font-medium text-[#3F414E] transition-colors hover:bg-[#F3EFE9] dark:border-[#2B2F42] dark:text-[#F1F2F7] dark:hover:bg-[#25293B]"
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
              ? 'bg-[#FAF8F5] text-[#3F414E]'
              : 'bg-[#161822] text-[#F1F2F7]'
          }`}
        >
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs font-medium opacity-70">{fullscreenCard.category}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFullscreenLight((v) => !v)}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-2xl border px-3.5 py-2 text-xs font-medium transition-colors ${
                  fullscreenLight
                    ? 'border-[#DDD6CC] bg-[#F2EEE8] text-[#3F414E]'
                    : 'border-[#2E3348] bg-[#1E2130] text-[#F1F2F7]'
                }`}
              >
                {fullscreenLight ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                <span>{fullscreenLight ? 'Fundo escuro' : 'Fundo claro'}</span>
              </button>
              <button
                type="button"
                onClick={() => setFullscreenCard(null)}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border px-4 py-2 text-xs font-semibold transition-colors ${
                  fullscreenLight
                    ? 'border-[#3F414E] bg-[#3F414E] text-[#FAF8F5]'
                    : 'border-[#F1F2F7] bg-[#F1F2F7] text-[#161822]'
                }`}
              >
                <X className="h-4 w-4" />
                <span>Fechar</span>
              </button>
            </div>
          </div>

          <div className="mx-auto flex max-w-4xl flex-1 items-center justify-center py-8 text-center">
            <p className="font-display text-3xl sm:text-5xl md:text-6xl font-bold leading-tight tracking-tight">
              {fullscreenCard.text}
            </p>
          </div>

          <p className="text-center text-xs opacity-60">
            Mostre esta tela para comunicar sem precisar falar.
          </p>
        </div>
      )}

      {/* Nota discreta de transparência, privacidade, sugestões e contato */}
      {!compactHeader && (
        <aside
          aria-label="Privacidade, transparência e contato"
          className="space-y-4 border-t border-[#EAE4DC] pt-5 dark:border-[#292D3F]"
        >
          <p className="text-xs leading-relaxed text-[#75788A] dark:text-[#8E94AC]">
            Seus registros e cartões ficam salvos apenas neste dispositivo. Este app é uma
            ferramenta de apoio diário e não substitui acompanhamento profissional.
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={CREATOR_LINKS.feedbackUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#7C86E8]/40 bg-[#ECEEFF] px-3.5 py-2 text-xs font-medium text-[#3F414E] transition-colors hover:bg-[#E1E4FF] dark:border-[#7C86E8]/35 dark:bg-[#232740] dark:text-[#E6E8F7]"
            >
              <MessageSquarePlus
                className="h-3.5 w-3.5 text-[#5A65D1] dark:text-[#9DA6FF]"
                aria-hidden="true"
              />
              <span>{CREATOR_LINKS.feedbackLabel}</span>
              <ExternalLink className="h-3 w-3 opacity-60" aria-hidden="true" />
            </a>

            <a
              href={CREATOR_LINKS.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#EAE4DC] bg-[#FFFDFB] px-3.5 py-2 text-xs font-medium text-[#3F414E] transition-colors hover:border-[#7C86E8] hover:bg-[#F5F2EC] dark:border-[#2B2F42] dark:bg-[#1E2130] dark:text-[#F1F2F7] dark:hover:border-[#7C86E8]"
            >
              <Linkedin className="h-3.5 w-3.5 text-[#7C86E8]" aria-hidden="true" />
              <span>{CREATOR_LINKS.linkedinLabel}</span>
              <ExternalLink className="h-3 w-3 opacity-60" aria-hidden="true" />
            </a>

            <a
              href={CREATOR_LINKS.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#EAE4DC] bg-[#FFFDFB] px-3.5 py-2 text-xs font-medium text-[#3F414E] transition-colors hover:border-[#6E947A] hover:bg-[#F5F2EC] dark:border-[#2B2F42] dark:bg-[#1E2130] dark:text-[#F1F2F7] dark:hover:border-[#6E947A]"
            >
              <Github className="h-3.5 w-3.5 text-[#4E7459] dark:text-[#8DC09C]" aria-hidden="true" />
              <span>{CREATOR_LINKS.githubLabel}</span>
              <ExternalLink className="h-3 w-3 opacity-60" aria-hidden="true" />
            </a>
          </div>
        </aside>
      )}
    </div>
  );
};
