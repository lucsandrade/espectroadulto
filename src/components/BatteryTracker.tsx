import React, {useMemo, useState} from 'react';
import {Check, Trash2} from 'lucide-react';
import type {BatteryCheckIn} from '../types';

interface BatteryTrackerProps {
  history: BatteryCheckIn[];
  onAddCheckIn: (entry: BatteryCheckIn) => void;
  onDeleteCheckIn: (id: string) => void;
  onOpenCrisisMode: () => void;
}

const TRIGGER_OPTIONS = [
  'Barulho / som alto',
  'Reuniões',
  'Imprevistos',
  'Interação social',
  'Luz intensa',
  'Multidões / trânsito',
  'Mascaramento',
  'Muitas tarefas',
];

const ENERGY_PRESETS = [20, 40, 65, 85];

function describeEnergyState(level: number): {label: string; guidance: string; accent: string} {
  if (level <= 25) {
    return {
      label: 'Reserva crítica',
      guidance:
        'Priorize silêncio, redução de estímulos e adie demandas não essenciais. Se precisar, use o Modo Crise ou ruído marrom.',
      accent: 'text-[#B5835A] dark:text-[#D8A878]',
    };
  }
  if (level <= 50) {
    return {
      label: 'Energia baixa',
      guidance:
        'Evite assumir novas interações hoje. Faça pausas de descompressão entre compromissos e divida tarefas em passos mínimos.',
      accent: 'text-[#4A66D1] dark:text-[#8BA3F8]',
    };
  }
  if (level <= 75) {
    return {
      label: 'Energia estável',
      guidance:
        'Margem equilibrada para a rotina planejada. Preserve pequenas pausas sensoriais para evitar queda brusca no fim do dia.',
      accent: 'text-[#527264] dark:text-[#86B09E]',
    };
  }
  return {
    label: 'Energia confortável',
    guidance:
      'Boa reserva atual. Aproveite com ritmo constante sem gastar toda a bateria de uma vez.',
    accent: 'text-[#527264] dark:text-[#86B09E]',
  };
}

function formatDateTime(iso: string): string {
  try {
    const date = new Date(iso);
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return '';
  }
}

function formatShortLabel(iso: string): string {
  try {
    const date = new Date(iso);
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
    }).format(date);
  } catch {
    return '';
  }
}

export const BatteryTracker: React.FC<BatteryTrackerProps> = ({
  history,
  onAddCheckIn,
  onDeleteCheckIn,
  onOpenCrisisMode,
}) => {
  const [level, setLevel] = useState<number>(history[0]?.level ?? 60);
  const [selectedTriggers, setSelectedTriggers] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const toggleTrigger = (trigger: string) => {
    setSelectedTriggers((prev) =>
      prev.includes(trigger) ? prev.filter((t) => t !== trigger) : [...prev, trigger]
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const entry: BatteryCheckIn = {
      id: `${Date.now()}`,
      timestamp: new Date().toISOString(),
      level,
      triggers: selectedTriggers,
      note: note.trim(),
    };
    onAddCheckIn(entry);
    setSelectedTriggers([]);
    setNote('');
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2600);
  };

  const currentMeta = describeEnergyState(level);
  const latestEntry = history[0] ?? null;

  const recentChartData = useMemo(() => {
    return [...history.slice(0, 7)].reverse();
  }, [history]);

  const topTriggers = useMemo(() => {
    const counts = new Map<string, number>();
    history.slice(0, 14).forEach((entry) => {
      entry.triggers.forEach((t) => {
        counts.set(t, (counts.get(t) ?? 0) + 1);
      });
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
  }, [history]);

  const averageLevel = useMemo(() => {
    const subset = history.slice(0, 7);
    if (subset.length === 0) return null;
    const sum = subset.reduce((acc, item) => acc + item.level, 0);
    return Math.round(sum / subset.length);
  }, [history]);

  // Geometria do gráfico SVG simples e legível
  const chartWidth = 420;
  const chartHeight = 148;
  const padX = 24;
  const padY = 18;
  const usableW = chartWidth - padX * 2;
  const usableH = chartHeight - padY * 2;

  const chartPoints = recentChartData.map((item, idx) => {
    const x =
      recentChartData.length === 1
        ? chartWidth / 2
        : padX + (idx / (recentChartData.length - 1)) * usableW;
    const y = padY + ((100 - item.level) / 100) * usableH;
    return {x, y, item};
  });

  const polylinePoints = chartPoints.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
      {/* Coluna 1: Check-in rápido de 10 segundos */}
      <section className="rounded-2xl border border-[#DDD9CE] bg-[#FBFAF7] p-5 sm:p-6 dark:border-[#2E333E] dark:bg-[#20232A] lg:col-span-5">
        <form onSubmit={handleSave} className="space-y-6">
          <div>
            <div className="flex items-baseline justify-between gap-4">
              <label
                htmlFor="battery-slider"
                className="text-sm font-medium text-[#1E2026] dark:text-[#E6E8EC]"
              >
                Como está sua bateria agora?
              </label>
              <span className="text-3xl font-semibold tabular-nums text-[#1E2026] dark:text-[#F3F4F6]">
                {level}%
              </span>
            </div>

            <p className={`mt-1 text-sm font-medium ${currentMeta.accent}`}>{currentMeta.label}</p>

            {/* Barra visual da bateria */}
            <div className="mt-4">
              <div className="relative flex items-center">
                <div className="pointer-events-none absolute inset-x-0 h-2.5 overflow-hidden rounded-full bg-[#E5E2D9] dark:bg-[#181A1F]">
                  <div
                    className="h-full rounded-full bg-[#6B9080] transition-all duration-150"
                    style={{width: `${level}%`}}
                  />
                </div>
                <input
                  id="battery-slider"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={level}
                  onChange={(e) => setLevel(Number(e.target.value))}
                  aria-label="Nível de energia atual em porcentagem"
                  className="calm-slider relative z-10 h-9 w-full"
                />
              </div>

              <div className="mt-2.5 grid grid-cols-4 gap-2">
                {ENERGY_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setLevel(preset)}
                    className={`min-h-[40px] rounded-lg border text-xs font-medium tabular-nums transition-colors ${
                      level === preset
                        ? 'border-[#6B9080] bg-[#6B9080]/15 text-[#1E2026] dark:text-[#E6E8EC]'
                        : 'border-[#DDD9CE] bg-[#F4F3EE] text-[#575B66] hover:text-[#1E2026] dark:border-[#2E333E] dark:bg-[#181A1F] dark:text-[#9CA3AF]'
                    }`}
                  >
                    {preset}%
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Seleção rápida de gatilhos */}
          <div>
            <span className="block text-sm font-medium text-[#1E2026] dark:text-[#E6E8EC]">
              O que consumiu energia hoje? (opcional)
            </span>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {TRIGGER_OPTIONS.map((trigger) => {
                const selected = selectedTriggers.includes(trigger);
                return (
                  <button
                    key={trigger}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleTrigger(trigger)}
                    className={`min-h-[40px] rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      selected
                        ? 'border-[#5C7AEA] bg-[#5C7AEA]/15 text-[#1E2026] dark:text-[#E6E8EC]'
                        : 'border-[#DDD9CE] bg-[#F4F3EE] text-[#4B4F5A] hover:border-[#6B9080] dark:border-[#2E333E] dark:bg-[#181A1F] dark:text-[#B8BEC9]'
                    }`}
                  >
                    {trigger}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Nota opcional curta */}
          <div>
            <label
              htmlFor="battery-note"
              className="block text-sm font-medium text-[#1E2026] dark:text-[#E6E8EC]"
            >
              Observação curta (opcional)
            </label>
            <input
              id="battery-note"
              type="text"
              maxLength={140}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ex.: reunião longa sem pausa pela manhã"
              className="mt-2 min-h-[44px] w-full rounded-xl border border-[#D4CFC2] bg-[#F4F3EE] px-3.5 py-2.5 text-sm text-[#1E2026] placeholder:text-[#787D8A] focus:border-[#6B9080] focus:outline-none dark:border-[#323846] dark:bg-[#181A1F] dark:text-[#E6E8EC] dark:placeholder:text-[#6E7685]"
            />
          </div>

          <button
            type="submit"
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#6B9080] px-5 py-3 text-sm font-semibold text-[#111417] transition-colors hover:bg-[#5E8272]"
          >
            {savedNotice ? (
              <>
                <Check className="h-4 w-4" />
                <span>Check-in salvo localmente</span>
              </>
            ) : (
              <span>Registrar check-in</span>
            )}
          </button>
        </form>
      </section>

      {/* Coluna 2: Resumo Visual & Prevenção de Burnout */}
      <section className="space-y-5 lg:col-span-7">
        {/* Leitura de orientação calma */}
        <article className="rounded-2xl border border-[#DDD9CE] bg-[#FBFAF7] p-5 sm:p-6 dark:border-[#2E333E] dark:bg-[#20232A]">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-base font-semibold text-[#1E2026] dark:text-[#E6E8EC]">
              Leitura do seu ritmo
            </h2>
            {averageLevel !== null && (
              <span className="text-xs text-[#575B66] dark:text-[#9CA3AF] tabular-nums">
                Média recente: {averageLevel}% · {history.length}{' '}
                {history.length === 1 ? 'registro' : 'registros'}
              </span>
            )}
          </div>

          <p className="mt-2.5 text-sm leading-relaxed text-[#3B3F4A] dark:text-[#C5CBD6]">
            {latestEntry
              ? describeEnergyState(latestEntry.level).guidance
              : currentMeta.guidance}
          </p>

          {(latestEntry ? latestEntry.level <= 35 : level <= 35) && (
            <div className="mt-4">
              <button
                type="button"
                onClick={onOpenCrisisMode}
                className="min-h-[42px] rounded-lg border border-[#6B9080] bg-[#6B9080]/15 px-4 py-2 text-xs font-semibold text-[#1E2026] transition-colors hover:bg-[#6B9080]/25 dark:text-[#E6E8EC]"
              >
                Abrir Modo Crise e Som Ambiente
              </button>
            </div>
          )}
        </article>

        {/* Gráfico limpo dos últimos 7 registros */}
        <article className="rounded-2xl border border-[#DDD9CE] bg-[#FBFAF7] p-5 sm:p-6 dark:border-[#2E333E] dark:bg-[#20232A]">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#1E2026] dark:text-[#E6E8EC]">
              Evolução recente da bateria
            </h3>
            <span className="text-xs text-[#575B66] dark:text-[#9CA3AF]">
              Últimos {Math.min(7, history.length)} registros
            </span>
          </div>

          {recentChartData.length === 0 ? (
            <div className="mt-4 rounded-xl bg-[#F4F3EE] p-5 text-sm text-[#575B66] dark:bg-[#181A1F] dark:text-[#9CA3AF]">
              Faça seu primeiro check-in de 10 segundos ao lado. Os registros ficam guardados apenas
              no seu navegador para ajudar você a notar sinais de esgotamento antes do burnout.
            </div>
          ) : (
            <div className="mt-4">
              <svg
                viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                className="h-40 w-full overflow-visible"
                role="img"
                aria-label="Gráfico dos últimos registros da bateria social e sensorial"
              >
                {/* Linhas horizontais de referência (25%, 50%, 75%) */}
                {[25, 50, 75].map((mark) => {
                  const y = padY + ((100 - mark) / 100) * usableH;
                  return (
                    <g key={mark}>
                      <line
                        x1={padX}
                        y1={y}
                        x2={chartWidth - padX}
                        y2={y}
                        stroke="currentColor"
                        className="text-[#DDD9CE] dark:text-[#2E333E]"
                        strokeDasharray="3 4"
                        strokeWidth={1}
                      />
                      <text
                        x={0}
                        y={y + 3}
                        className="fill-[#787D8A] text-[10px] tabular-nums"
                      >
                        {mark}
                      </text>
                    </g>
                  );
                })}

                {chartPoints.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#6B9080"
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={polylinePoints}
                  />
                )}

                {chartPoints.map(({x, y, item}) => (
                  <g key={item.id}>
                    <circle cx={x} cy={y} r={5} fill="#5C7AEA" />
                    <text
                      x={x}
                      y={y - 10}
                      textAnchor="middle"
                      className="fill-[#1E2026] text-[10px] font-medium tabular-nums dark:fill-[#E6E8EC]"
                    >
                      {item.level}%
                    </text>
                    <text
                      x={x}
                      y={chartHeight - 1}
                      textAnchor="middle"
                      className="fill-[#787D8A] text-[10px] tabular-nums"
                    >
                      {formatShortLabel(item.timestamp)}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          )}
        </article>

        {/* Gatilhos recorrentes */}
        {topTriggers.length > 0 && (
          <article className="rounded-2xl border border-[#DDD9CE] bg-[#FBFAF7] p-5 sm:p-6 dark:border-[#2E333E] dark:bg-[#20232A]">
            <h3 className="text-sm font-semibold text-[#1E2026] dark:text-[#E6E8EC]">
              Gatilhos mais frequentes recentemente
            </h3>
            <div className="mt-4 space-y-3">
              {topTriggers.map(([label, count]) => {
                const maxCount = topTriggers[0][1];
                const widthPct = Math.round((count / maxCount) * 100);
                return (
                  <div key={label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs text-[#3B3F4A] dark:text-[#C5CBD6]">
                      <span>{label}</span>
                      <span className="tabular-nums text-[#575B66] dark:text-[#9CA3AF]">
                        {count} {count === 1 ? 'vez' : 'vezes'}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#E5E2D9] dark:bg-[#181A1F]">
                      <div
                        className="h-full rounded-full bg-[#5C7AEA]/80"
                        style={{width: `${widthPct}%`}}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </article>
        )}

        {/* Histórico em lista limpa */}
        {history.length > 0 && (
          <article className="rounded-2xl border border-[#DDD9CE] bg-[#FBFAF7] p-5 sm:p-6 dark:border-[#2E333E] dark:bg-[#20232A]">
            <h3 className="text-sm font-semibold text-[#1E2026] dark:text-[#E6E8EC]">
              Registros anteriores
            </h3>
            <ul className="mt-3 divide-y divide-[#E5E2D9] dark:divide-[#2E333E]">
              {history.slice(0, 8).map((entry) => (
                <li key={entry.id} className="flex items-start justify-between gap-4 py-3.5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
                      <span className="font-semibold tabular-nums text-[#1E2026] dark:text-[#E6E8EC]">
                        {entry.level}%
                      </span>
                      <span className="text-xs text-[#575B66] dark:text-[#9CA3AF]">
                        · {describeEnergyState(entry.level).label} ·{' '}
                        {formatDateTime(entry.timestamp)}
                      </span>
                    </div>
                    {entry.triggers.length > 0 && (
                      <p className="mt-1 text-xs text-[#575B66] dark:text-[#9CA3AF]">
                        Gatilhos: {entry.triggers.join(' · ')}
                      </p>
                    )}
                    {entry.note && (
                      <p className="mt-1 text-sm text-[#3B3F4A] dark:text-[#C5CBD6]">
                        {entry.note}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteCheckIn(entry.id)}
                    aria-label="Remover registro"
                    className="inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-lg text-[#787D8A] transition-colors hover:bg-[#ECEAE2] hover:text-[#1E2026] dark:hover:bg-[#262A33] dark:hover:text-[#E6E8EC]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          </article>
        )}
      </section>
    </div>
  );
};
