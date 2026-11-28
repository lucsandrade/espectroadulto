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
        'Você está sem conexão. O Destravador de Tarefas precisa de internet para gerar os micro-passos.'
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

    // Encontra o próximo passo ainda não concluído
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

  // Tela de conclusão calma (sem gamificação exagerada)
  if (activePlan && allCompleted) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-[#DDD9CE] bg-[#FBFAF7] p-6 sm:p-10 text-center dark:border-[#2E333E] dark:bg-[#20232A]">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#6B9080]/20 text-[#527264] dark:text-[#86B09E]">
          <Check className="h-6 w-6" />
        </div>
        <h2 className="mt-5 text-2xl font-semibold text-[#1E2026] dark:text-[#E6E8EC]">
          Tarefa concluída no seu ritmo
        </h2>
        <p className="mt-2 text-sm sm:text-base text-[#575B66] dark:text-[#9CA3AF]">
          Você completou os {activePlan.steps.length} micro-passos de “{activePlan.taskTitle}”.
          Considere fazer uma pausa curta antes de iniciar outra demanda.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => onPlanChange(null)}
            className="min-h-[48px] rounded-xl bg-[#6B9080] px-6 py-3 text-sm font-semibold text-[#111417] transition-colors hover:bg-[#5D8070]"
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
        {/* Cabeçalho enxuto do progresso */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs text-[#575B66] dark:text-[#9CA3AF]">
              Tarefa atual · <span className="tabular-nums">{completedCount}</span> de{' '}
              <span className="tabular-nums">{totalCount}</span> concluídos
            </p>
            <h2 className="mt-0.5 text-lg font-semibold text-[#1E2026] dark:text-[#E6E8EC]">
              {activePlan.taskTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onPlanChange(null)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#DDD9CE] px-3 py-1.5 text-xs font-medium text-[#575B66] transition-colors hover:text-[#1E2026] dark:border-[#2E333E] dark:text-[#9CA3AF] dark:hover:text-[#E6E8EC]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Trocar tarefa</span>
          </button>
        </div>

        {/* Barra de progresso calma */}
        <div
          className="h-2 w-full overflow-hidden rounded-full bg-[#E5E2D9] dark:bg-[#262A33]"
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progresso dos micro-passos"
        >
          <div
            className="h-full rounded-full bg-[#6B9080] transition-all duration-300"
            style={{width: `${Math.max(6, progressPercent)}%`}}
          />
        </div>

        {/* Cartão único do micro-passo atual (Zero sobrecarga visual) */}
        <article className="rounded-2xl border border-[#DDD9CE] bg-[#FBFAF7] p-6 sm:p-8 dark:border-[#2E333E] dark:bg-[#20232A]">
          <div className="flex items-center justify-between gap-4 text-xs text-[#575B66] dark:text-[#9CA3AF]">
            <span className="font-medium text-[#527264] dark:text-[#86B09E] tabular-nums">
              Passo {completedCount + 1} de {totalCount}
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Cerca de {currentStep.estimatedMinutes} min
            </span>
          </div>

          <h3 className="mt-4 text-2xl sm:text-3xl font-semibold leading-snug text-[#1E2026] dark:text-[#F3F4F6]">
            {currentStep.title}
          </h3>

          <p className="mt-4 text-base leading-relaxed text-[#3B3F4A] dark:text-[#C5CBD6]">
            {currentStep.instruction}
          </p>

          <div className="mt-5 rounded-xl bg-[#F4F3EE] px-4 py-3.5 text-sm text-[#4B4F5A] dark:bg-[#181A1F] dark:text-[#B8BEC9]">
            <span className="font-medium text-[#1E2026] dark:text-[#E6E8EC]">
              Primeiro movimento:{' '}
            </span>
            {currentStep.physicalCue}
          </div>

          {/* Cronômetro opcional e silencioso */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E2D9] pt-5 dark:border-[#2E333E]">
            <div className="flex items-center gap-3">
              <span className="text-lg font-medium tabular-nums text-[#1E2026] dark:text-[#E6E8EC]">
                {formatTimer(secondsLeft)}
              </span>
              <span className="text-xs text-[#575B66] dark:text-[#9CA3AF]">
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
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#DDD9CE] bg-[#F4F3EE] px-3 py-1.5 text-xs font-medium text-[#1E2026] transition-colors hover:border-[#6B9080] disabled:opacity-40 dark:border-[#323846] dark:bg-[#181A1F] dark:text-[#E6E8EC]"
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
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#6B9080] px-5 py-3.5 text-base font-semibold text-[#111417] transition-colors hover:bg-[#5E8272] active:scale-[0.99]"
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
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#DDD9CE] bg-transparent px-4 py-2.5 text-sm font-medium text-[#575B66] transition-colors hover:bg-[#ECEAE2] hover:text-[#1E2026] dark:border-[#2E333E] dark:text-[#9CA3AF] dark:hover:bg-[#262A33] dark:hover:text-[#E6E8EC]"
              >
                <SkipForward className="h-4 w-4" aria-hidden="true" />
                <span>Deixar este passo por último</span>
              </button>
            )}
          </div>
        </article>

        {/* Previsibilidade opcional (recolhida por padrão) */}
        <div className="rounded-xl border border-[#DDD9CE] bg-[#FBFAF7] dark:border-[#2E333E] dark:bg-[#20232A]">
          <button
            type="button"
            onClick={() => setShowOverview((v) => !v)}
            aria-expanded={showOverview}
            className="flex min-h-[48px] w-full items-center justify-between px-5 py-3 text-left text-sm font-medium text-[#4B4F5A] dark:text-[#B8BEC9]"
          >
            <span>Ver sequência completa ({totalCount} passos)</span>
            {showOverview ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>

          {showOverview && (
            <ol className="divide-y divide-[#E5E2D9] border-t border-[#E5E2D9] px-5 dark:divide-[#2E333E] dark:border-[#2E333E]">
              {activePlan.steps.map((step, idx) => {
                const isCurrent = idx === activePlan.currentIndex;
                return (
                  <li key={step.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <span
                      className={
                        step.completed
                          ? 'text-[#787D8A] line-through dark:text-[#6E7685]'
                          : isCurrent
                            ? 'font-semibold text-[#1E2026] dark:text-[#E6E8EC]'
                            : 'text-[#4B4F5A] dark:text-[#B8BEC9]'
                      }
                    >
                      {idx + 1}. {step.title}
                    </span>
                    <span className="text-xs tabular-nums text-[#787D8A] shrink-0">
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

  // Tela inicial para informar a tarefa que está gerando paralisia executiva
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
      <section className="rounded-2xl border border-[#DDD9CE] bg-[#FBFAF7] p-5 sm:p-7 dark:border-[#2E333E] dark:bg-[#20232A] lg:col-span-7">
        <h2 className="text-xl font-semibold text-[#1E2026] dark:text-[#E6E8EC]">
          Qual tarefa está difícil de começar agora?
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-[#575B66] dark:text-[#9CA3AF]">
          Escreva de forma simples ou vaga. A IA vai dividir em micro-passos concretos de 2 a 5
          minutos e mostrar apenas um passo por vez.
        </p>

        <form onSubmit={handleGenerate} className="mt-5 space-y-5">
          <div>
            <label
              htmlFor="task-input"
              className="block text-sm font-medium text-[#1E2026] dark:text-[#E6E8EC]"
            >
              Tarefa
            </label>
            <input
              id="task-input"
              type="text"
              value={taskInput}
              onChange={(e) => setTaskInput(e.target.value)}
              placeholder="Ex.: organizar a cozinha, responder mensagens acumuladas..."
              className="mt-2 min-h-[48px] w-full rounded-xl border border-[#D4CFC2] bg-[#F4F3EE] px-4 py-3 text-base text-[#1E2026] placeholder:text-[#787D8A] focus:border-[#6B9080] focus:outline-none dark:border-[#323846] dark:bg-[#181A1F] dark:text-[#E6E8EC] dark:placeholder:text-[#6E7685]"
            />
          </div>

          <div>
            <span className="block text-sm font-medium text-[#1E2026] dark:text-[#E6E8EC]">
              Seu nível de energia neste momento
            </span>
            <div className="mt-2 grid grid-cols-3 gap-1.5 rounded-xl bg-[#ECEAE2] p-1 dark:bg-[#181A1F]">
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
                    className={`min-h-[44px] rounded-lg px-3 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#FBFAF7] text-[#1E2026] shadow-xs dark:bg-[#2B303B] dark:text-[#F3F4F6]'
                        : 'text-[#575B66] hover:text-[#1E2026] dark:text-[#9CA3AF] dark:hover:text-[#E6E8EC]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-xs text-[#575B66] dark:text-[#9CA3AF]">
              {energyLevel === 'baixa'
                ? 'O primeiro passo será bem pequeno para reduzir o atrito inicial.'
                : 'Passos curtos e objetivos entre 2 e 5 minutos.'}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[#C9A26B]/50 bg-[#C9A26B]/12 px-4 py-3 text-sm text-[#6E4F22] dark:border-[#D4A96A]/40 dark:bg-[#D4A96A]/10 dark:text-[#E8CFA6]"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !taskInput.trim()}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#6B9080] px-5 py-3 text-sm font-semibold text-[#111417] transition-colors hover:bg-[#5E8272] disabled:cursor-not-allowed disabled:opacity-50"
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
              className="rounded-xl bg-[#F4F3EE] px-4 py-3 text-xs leading-relaxed text-[#575B66] dark:bg-[#181A1F] dark:text-[#9CA3AF]"
            >
              Preparando passos curtos de 2 a 5 minutos adaptados ao seu nível de energia atual.
            </p>
          )}
        </form>
      </section>

      <aside className="rounded-2xl border border-[#DDD9CE] bg-[#FBFAF7] p-5 sm:p-6 dark:border-[#2E333E] dark:bg-[#20232A] lg:col-span-5">
        <h3 className="text-sm font-semibold text-[#1E2026] dark:text-[#E6E8EC]">
          Sugestões rápidas
        </h3>
        <p className="mt-1 text-xs text-[#575B66] dark:text-[#9CA3AF]">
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
              className="flex min-h-[46px] w-full items-center justify-between rounded-xl border border-[#DDD9CE] bg-[#F4F3EE] px-4 py-2.5 text-left text-sm text-[#2C3038] transition-colors hover:border-[#6B9080] dark:border-[#2E333E] dark:bg-[#181A1F] dark:text-[#D7DCE4] dark:hover:border-[#6B9080]"
            >
              <span>{example}</span>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#787D8A]" aria-hidden="true" />
            </button>
          ))}
        </div>

        <div className="mt-6 border-t border-[#E5E2D9] pt-5 dark:border-[#2E333E]">
          <p className="text-xs leading-relaxed text-[#575B66] dark:text-[#9CA3AF]">
            Sem metas punitivas, sem alertas de atraso e sem contadores de sequência. Se você fizer
            apenas um micro-passo hoje, já contou.
          </p>
        </div>
      </aside>
    </div>
  );
};
