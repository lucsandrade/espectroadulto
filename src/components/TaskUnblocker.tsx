import React, {useEffect, useState} from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
} from 'lucide-react';
import type {ActiveTaskPlan, EnergyCategory, MicroStep} from '../types';

interface TaskUnblockerProps {
  activePlan: ActiveTaskPlan | null;
  onPlanChange: (plan: ActiveTaskPlan | null) => void;
  latestBatteryLevel: number | null;
  isOnline: boolean;
}

const TASK_EXAMPLES = [
  'Organizar a cozinha acumulada',
  'Responder mensagens e e-mails atrasados',
  'Separar documentos e pagar contas do mês',
  'Tomar banho e me preparar para sair',
];

function inferEnergyCategory(level: number | null): EnergyCategory {
  if (level === null) return 'moderada';
  if (level <= 35) return 'baixa';
  if (level >= 75) return 'alta';
  return 'moderada';
}

export const TaskUnblocker: React.FC<TaskUnblockerProps> = ({
  activePlan,
  onPlanChange,
  latestBatteryLevel,
  isOnline,
}) => {
  const [taskInput, setTaskInput] = useState('');
  const [energyLevel, setEnergyLevel] = useState<EnergyCategory>(() =>
    inferEnergyCategory(latestBatteryLevel)
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showOverview, setShowOverview] = useState(false);

  // Timer opcional e não-punitivo para o passo atual
  const [timerRunning, setTimerRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);

  const currentStep: MicroStep | undefined = activePlan?.steps[activePlan.currentIndex];
  const allCompleted =
    Boolean(activePlan) &&
    activePlan!.steps.length > 0 &&
    activePlan!.steps.every((s) => s.completed);

  // Reinicia timer suave quando o passo muda
  useEffect(() => {
    setTimerRunning(false);
    if (currentStep) {
      setSecondsLeft(Math.max(2, Math.min(5, currentStep.estimatedMinutes)) * 60);
    } else {
      setSecondsLeft(0);
    }
  }, [currentStep?.id]);

  useEffect(() => {
    if (!timerRunning || secondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, secondsLeft]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = taskInput.trim();
    if (!trimmed) {
      setError('Escreva qual tarefa está travando você agora.');
      return;
    }
    if (!isOnline) {
      setError(
        'Você está sem conexão. A função Destravar precisa de internet para gerar os micro-passos.'
      );
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/unblock-task', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({task: trimmed, energyLevel}),
      });
      let data: {
        taskTitle?: string;
        groundingNote?: string;
        steps?: Array<{
          title: string;
          instruction: string;
          estimatedMinutes: number;
          physicalCue: string;
        }>;
        error?: string;
      } | null = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }

      if (!res.ok || !data?.steps || data.steps.length === 0) {
        throw new Error(
          data?.error ||
            'Não foi possível conectar com a IA agora. Tente novamente em alguns segundos.'
        );
      }

      const plan: ActiveTaskPlan = {
        id: `${Date.now()}`,
        createdAt: new Date().toISOString(),
        taskTitle: data.taskTitle || trimmed,
        groundingNote:
          data.groundingNote || 'Um micro-passo por vez. Você pode parar a qualquer momento.',
        steps: data.steps.map((s, idx) => ({
          id: `${Date.now()}-${idx}`,
          title: s.title,
          instruction: s.instruction,
          estimatedMinutes: Math.max(2, Math.min(5, Math.round(s.estimatedMinutes || 3))),
          physicalCue: s.physicalCue,
          completed: false,
        })),
        currentIndex: 0,
      };

      onPlanChange(plan);
      setTaskInput('');
      setShowOverview(false);
    } catch (err) {
      const msg =
        err instanceof Error && err.message.startsWith('Não foi possível')
          ? err.message
          : 'Não foi possível conectar com a IA agora. Tente novamente em alguns segundos.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteCurrentStep = () => {
    if (!activePlan || !currentStep) return;
    const updatedSteps = activePlan.steps.map((s, idx) =>
      idx === activePlan.currentIndex ? {...s, completed: true} : s
    );

    let nextIdx = updatedSteps.findIndex((s, idx) => idx > activePlan.currentIndex && !s.completed);
    if (nextIdx === -1) {
      nextIdx = updatedSteps.findIndex((s) => !s.completed);
    }

    onPlanChange({
      ...activePlan,
      steps: updatedSteps,
      currentIndex: nextIdx === -1 ? activePlan.steps.length - 1 : nextIdx,
    });
  };

  const handleDeferStep = () => {
    if (!activePlan || activePlan.steps.length <= 1) return;
    const remainingIndices = activePlan.steps
      .map((s, idx) => ({s, idx}))
      .filter(({s}) => !s.completed);
    if (remainingIndices.length <= 1) return;

    const current = activePlan.steps[activePlan.currentIndex];
    const withoutCurrent = activePlan.steps.filter((_, idx) => idx !== activePlan.currentIndex);
    const reordered = [...withoutCurrent, current];
    const nextIdx = reordered.findIndex((s) => !s.completed);

    onPlanChange({
      ...activePlan,
      steps: reordered,
      currentIndex: nextIdx === -1 ? 0 : nextIdx,
    });
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Tela de conclusão calma
  if (activePlan && allCompleted) {
    return (
      <div className="mx-auto max-w-2xl rounded-[24px] border border-[#EAE4DC] bg-[#FFFDFB] p-6 sm:p-10 text-center shadow-[0_4px_20px_rgba(63,65,78,0.04)] dark:border-[#2B2F42] dark:bg-[#1E2130]">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#EAF3E8] text-[#4E7459] dark:bg-[#212D26] dark:text-[#8DC09C]">
          <Check className="h-6 w-6" />
        </div>
        <h2 className="mt-5 font-display text-2xl font-bold text-[#3F414E] dark:text-[#F1F2F7]">
          Tarefa concluída no seu ritmo
        </h2>
        <p className="mt-2 text-sm sm:text-base text-[#75788A] dark:text-[#969CB5]">
          Você completou os {activePlan.steps.length} micro-passos de “{activePlan.taskTitle}”.
          Considere fazer uma pausa curta antes de iniciar outra demanda.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => onPlanChange(null)}
            className="min-h-[48px] rounded-2xl bg-[#D98C3E] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#C47B30]"
          >
            Destravar nova tarefa
          </button>
        </div>
      </div>
    );
  }

  // Tela de foco em UM único passo por vez
  if (activePlan && currentStep) {
    const completedCount = activePlan.steps.filter((s) => s.completed).length;
    const totalCount = activePlan.steps.length;
    const progressPercent = Math.round((completedCount / totalCount) * 100);
    const remainingCount = totalCount - completedCount;

    return (
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs text-[#75788A] dark:text-[#969CB5]">
              Tarefa atual · <span className="tabular-nums">{completedCount}</span> de{' '}
              <span className="tabular-nums">{totalCount}</span> concluídos
            </p>
            <h2 className="mt-0.5 font-display text-lg font-bold text-[#3F414E] dark:text-[#F1F2F7]">
              {activePlan.taskTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onPlanChange(null)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#EAE4DC] bg-[#FFFDFB] px-3 py-1.5 text-xs font-medium text-[#75788A] transition-colors hover:text-[#3F414E] dark:border-[#2B2F42] dark:bg-[#1E2130] dark:text-[#969CB5] dark:hover:text-[#F1F2F7]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Trocar tarefa</span>
          </button>
        </div>

        {/* Barra de progresso calma */}
        <div
          className="h-2 w-full overflow-hidden rounded-full bg-[#EFEAE2] dark:bg-[#262A3E]"
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progresso dos micro-passos"
        >
          <div
            className="h-full rounded-full bg-[#D98C3E] transition-all duration-300"
            style={{width: `${Math.max(6, progressPercent)}%`}}
          />
        </div>

        {/* Cartão único do micro-passo atual */}
        <article className="rounded-[24px] border border-[#EAE4DC] bg-[#FFFDFB] p-6 sm:p-8 shadow-[0_4px_20px_rgba(63,65,78,0.04)] dark:border-[#2B2F42] dark:bg-[#1E2130]">
          <div className="flex items-center justify-between gap-4 text-xs text-[#75788A] dark:text-[#969CB5]">
            <span className="font-semibold text-[#B56925] dark:text-[#F0B46E] tabular-nums">
              Passo {completedCount + 1} de {totalCount}
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Cerca de {currentStep.estimatedMinutes} min
            </span>
          </div>

          <h3 className="mt-4 font-display text-2xl sm:text-3xl font-bold leading-snug text-[#3F414E] dark:text-[#F1F2F7]">
            {currentStep.title}
          </h3>

          <p className="mt-4 text-base leading-relaxed text-[#5A5D6E] dark:text-[#C4C8DC]">
            {currentStep.instruction}
          </p>

          <div className="mt-5 rounded-2xl bg-[#FBF0E0]/75 px-4 py-3.5 text-sm text-[#5C4938] dark:bg-[#2A2422] dark:text-[#E5D3C0]">
            <span className="font-semibold text-[#3F414E] dark:text-[#F5E6D3]">
              Primeiro movimento:{' '}
            </span>
            {currentStep.physicalCue}
          </div>

          {/* Cronômetro opcional e silencioso */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#EFEAE2] pt-5 dark:border-[#2B2F42]">
            <div className="flex items-center gap-3">
              <span className="text-lg font-semibold tabular-nums text-[#3F414E] dark:text-[#F1F2F7]">
                {formatTimer(secondsLeft)}
              </span>
              <span className="text-xs text-[#75788A] dark:text-[#969CB5]">
                {secondsLeft === 0
                  ? 'Tempo sugerido encerrado (sem pressa)'
                  : 'Cronômetro opcional sem alarme'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTimerRunning((r) => !r)}
                disabled={secondsLeft === 0}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] px-3 py-1.5 text-xs font-medium text-[#3F414E] transition-colors hover:border-[#D98C3E] disabled:opacity-40 dark:border-[#30354A] dark:bg-[#161822] dark:text-[#F1F2F7]"
              >
                {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{timerRunning ? 'Pausar' : 'Iniciar tempo'}</span>
              </button>
            </div>
          </div>

          {/* CTA principal de conclusão do passo */}
          <div className="mt-6 space-y-3">
            <button
              type="button"
              onClick={handleCompleteCurrentStep}
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#6E947A] px-5 py-3.5 text-base font-semibold text-white transition-colors hover:bg-[#5E836A] active:scale-[0.99]"
            >
              <span>
                {remainingCount === 1 ? 'Concluir último passo' : 'Concluído — próximo passo'}
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            {remainingCount > 1 && (
              <button
                type="button"
                onClick={handleDeferStep}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-[#EAE4DC] bg-transparent px-4 py-2.5 text-sm font-medium text-[#75788A] transition-colors hover:bg-[#F3EFE9] hover:text-[#3F414E] dark:border-[#2B2F42] dark:text-[#969CB5] dark:hover:bg-[#25293B] dark:hover:text-[#F1F2F7]"
              >
                <SkipForward className="h-4 w-4" aria-hidden="true" />
                <span>Deixar este passo por último</span>
              </button>
            )}
          </div>
        </article>

        {/* Previsibilidade opcional (recolhida por padrão) */}
        <div className="rounded-2xl border border-[#EAE4DC] bg-[#FFFDFB] dark:border-[#2B2F42] dark:bg-[#1E2130]">
          <button
            type="button"
            onClick={() => setShowOverview((v) => !v)}
            aria-expanded={showOverview}
            className="flex min-h-[48px] w-full items-center justify-between px-5 py-3 text-left text-sm font-medium text-[#5A5D6E] dark:text-[#A5AAC0]"
          >
            <span>Ver sequência completa ({totalCount} passos)</span>
            {showOverview ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>

          {showOverview && (
            <ol className="divide-y divide-[#EFEAE2] border-t border-[#EFEAE2] px-5 dark:divide-[#2B2F42] dark:border-[#2B2F42]">
              {activePlan.steps.map((step, idx) => {
                const isCurrent = idx === activePlan.currentIndex;
                return (
                  <li key={step.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <span
                      className={
                        step.completed
                          ? 'text-[#9699AA] line-through dark:text-[#686E87]'
                          : isCurrent
                            ? 'font-semibold text-[#3F414E] dark:text-[#F1F2F7]'
                            : 'text-[#5A5D6E] dark:text-[#A5AAC0]'
                      }
                    >
                      {idx + 1}. {step.title}
                    </span>
                    <span className="text-xs tabular-nums text-[#8E92A4] shrink-0">
                      {step.completed ? 'Feito' : `${step.estimatedMinutes} min`}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </div>
    );
  }

  // Tela inicial para informar a tarefa
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
      <section className="rounded-[24px] border border-[#EAE4DC] bg-[#FFFDFB] p-5 sm:p-7 shadow-[0_4px_20px_rgba(63,65,78,0.04)] dark:border-[#2B2F42] dark:bg-[#1E2130] lg:col-span-7">
        <h2 className="font-display text-xl font-bold text-[#3F414E] dark:text-[#F1F2F7]">
          Qual tarefa está difícil de começar agora?
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-[#75788A] dark:text-[#969CB5]">
          Escreva de forma simples ou vaga. A IA vai dividir em micro-passos concretos de 2 a 5
          minutos e mostrar apenas um passo por vez.
        </p>

        <form onSubmit={handleGenerate} className="mt-5 space-y-5">
          <div>
            <label
              htmlFor="task-input"
              className="block text-sm font-semibold text-[#3F414E] dark:text-[#F1F2F7]"
            >
              Tarefa
            </label>
            <input
              id="task-input"
              type="text"
              value={taskInput}
              onChange={(e) => setTaskInput(e.target.value)}
              placeholder="Ex.: organizar a cozinha, responder mensagens acumuladas..."
              className="mt-2 min-h-[48px] w-full rounded-2xl border border-[#E3DDD3] bg-[#FAF8F5] px-4 py-3 text-base text-[#3F414E] placeholder:text-[#9699AA] focus:border-[#D98C3E] focus:outline-none dark:border-[#30354A] dark:bg-[#161822] dark:text-[#F1F2F7] dark:placeholder:text-[#747A92]"
            />
          </div>

          <div>
            <span className="block text-sm font-semibold text-[#3F414E] dark:text-[#F1F2F7]">
              Seu nível de energia neste momento
            </span>
            <div className="mt-2 grid grid-cols-3 gap-1.5 rounded-2xl bg-[#F3EFE9] p-1 dark:bg-[#161822]">
              {(
                [
                  {id: 'baixa', label: 'Baixa'},
                  {id: 'moderada', label: 'Moderada'},
                  {id: 'alta', label: 'Boa'},
                ] as const
              ).map((opt) => {
                const active = energyLevel === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setEnergyLevel(opt.id)}
                    className={`min-h-[44px] rounded-xl px-3 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#FFFDFB] text-[#3F414E] shadow-xs dark:bg-[#2A2E44] dark:text-[#F1F2F7]'
                        : 'text-[#75788A] hover:text-[#3F414E] dark:text-[#969CB5] dark:hover:text-[#F1F2F7]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-xs text-[#75788A] dark:text-[#969CB5]">
              {energyLevel === 'baixa'
                ? 'O primeiro passo será bem pequeno para reduzir o atrito inicial.'
                : 'Passos curtos e objetivos entre 2 e 5 minutos.'}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-[#D98C3E]/40 bg-[#FBF0E0] px-4 py-3 text-sm text-[#7D4A1B] dark:border-[#E4A863]/35 dark:bg-[#2F2721] dark:text-[#F0C892]"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !taskInput.trim()}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#D98C3E] px-5 py-3 text-sm font-semibold text-white shadow-[0_6px_16px_rgba(217,140,62,0.24)] transition-colors hover:bg-[#C47B30] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Organizando micro-passos sem pressa...</span>
              </>
            ) : (
              <span>Destravar em micro-passos</span>
            )}
          </button>

          {loading && (
            <p
              aria-live="polite"
              className="rounded-2xl bg-[#FAF8F5] px-4 py-3 text-xs leading-relaxed text-[#75788A] dark:bg-[#161822] dark:text-[#969CB5]"
            >
              Preparando passos curtos de 2 a 5 minutos adaptados ao seu nível de energia atual.
            </p>
          )}
        </form>
      </section>

      <aside className="rounded-[24px] border border-[#EAE4DC] bg-[#FFFDFB] p-5 sm:p-6 shadow-[0_4px_20px_rgba(63,65,78,0.04)] dark:border-[#2B2F42] dark:bg-[#1E2130] lg:col-span-5">
        <h3 className="text-sm font-semibold text-[#3F414E] dark:text-[#F1F2F7]">
          Sugestões rápidas
        </h3>
        <p className="mt-1 text-xs text-[#75788A] dark:text-[#969CB5]">
          Toque em um exemplo se quiser preencher rapidamente.
        </p>
        <div className="mt-4 space-y-2">
          {TASK_EXAMPLES.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => {
                setTaskInput(example);
                setError(null);
              }}
              className="flex min-h-[46px] w-full items-center justify-between rounded-2xl border border-[#EAE4DC] bg-[#FAF8F5] px-4 py-2.5 text-left text-sm text-[#4C4F5E] transition-colors hover:border-[#D98C3E] dark:border-[#2E3348] dark:bg-[#161822] dark:text-[#D5D9EA] dark:hover:border-[#E4A863]"
            >
              <span>{example}</span>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#8E92A4]" aria-hidden="true" />
            </button>
          ))}
        </div>

        <div className="mt-6 border-t border-[#EFEAE2] pt-5 dark:border-[#2B2F42]">
          <p className="text-xs leading-relaxed text-[#75788A] dark:text-[#969CB5]">
            Sem metas punitivas, sem alertas de atraso e sem contadores de sequência. Se você fizer
            apenas um micro-passo hoje, já contou.
          </p>
        </div>
      </aside>
    </div>
  );
};
