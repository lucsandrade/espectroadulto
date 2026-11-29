import React, {useState} from 'react';
import {Check, Copy, Loader2, Trash2} from 'lucide-react';
import type {SavedTranslation, SocialContext, TranslationResult} from '../types';

interface SocialTranslatorProps {
  history: SavedTranslation[];
  onSaveTranslation: (item: SavedTranslation) => void;
  onClearHistory: () => void;
  isOnline: boolean;
}

const CONTEXTS: SocialContext[] = ['Trabalho', 'Família', 'Atendimento'];

const EXAMPLES: Array<{label: string; context: SocialContext; text: string}> = [
  {
    label: 'E-mail de trabalho',
    context: 'Trabalho',
    text: 'Oi, só passando para alinhar como ficou aquela demanda de sexta. Quando puder me dá um retorno, sem pressa, mas o cliente já perguntou hoje cedo.',
  },
  {
    label: 'Convite ambíguo',
    context: 'Família',
    text: 'A gente vai se reunir no sábado à noite lá em casa. Se você quiser aparecer seria legal, mas fica totalmente à vontade, sei que você anda corrido.',
  },
  {
    label: 'Resposta curta',
    context: 'Atendimento',
    text: 'Conforme informado anteriormente, o prazo segue em análise pelo setor responsável. Qualquer atualização será comunicada por e-mail.',
  },
];

export const SocialTranslator: React.FC<SocialTranslatorProps> = ({
  history,
  onSaveTranslation,
  onClearHistory,
  isOnline,
}) => {
  const [message, setMessage] = useState('');
  const [context, setContext] = useState<SocialContext>('Trabalho');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TranslationResult | null>(null);
  const [activeContextLabel, setActiveContextLabel] = useState<SocialContext>('Trabalho');
  const [copiedKey, setCopiedKey] = useState<'direct' | 'diplomatic' | null>(null);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = message.trim();
    if (!trimmed) {
      setError('Cole ou digite uma mensagem antes de traduzir.');
      return;
    }
    if (!isOnline) {
      setError('Você está sem conexão. A função Traduzir precisa de internet para consultar a IA.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({message: trimmed, context}),
      });
      let data: (TranslationResult & {error?: string}) | null = null;
      try {
        data = (await res.json()) as TranslationResult & {error?: string};
      } catch {
        data = null;
      }
      if (!res.ok || !data || !data.literalMeaning) {
        throw new Error(
          data?.error ||
            'Não foi possível conectar com a IA agora. Tente novamente em alguns segundos.'
        );
      }

      setResult(data);
      setActiveContextLabel(context);
      onSaveTranslation({
        id: `${Date.now()}`,
        createdAt: new Date().toISOString(),
        context,
        originalMessage: trimmed,
        result: data,
      });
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

  const handleCopy = async (text: string, key: 'direct' | 'diplomatic') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 2200);
    } catch {
      setError('Não foi possível copiar automaticamente. Selecione o texto manualmente.');
    }
  };

  const loadHistoryItem = (item: SavedTranslation) => {
    const normalizedContext: SocialContext =
      (item.context as string) === 'Família/Amigos' ? 'Família' : item.context;
    setMessage(item.originalMessage);
    setContext(normalizedContext);
    setResult(item.result);
    setActiveContextLabel(normalizedContext);
    setError(null);
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Coluna de entrada */}
        <section
          aria-label="Entrada de mensagem"
          className="rounded-[24px] border border-[#EAE4DC] bg-[#FFFDFB] p-5 sm:p-6 shadow-[0_4px_20px_rgba(63,65,78,0.04)] dark:border-[#2B2F42] dark:bg-[#1E2130] lg:col-span-5"
        >
          <form onSubmit={handleAnalyze} className="space-y-5">
            <div>
              <label
                htmlFor="social-context-group"
                className="block text-sm font-semibold text-[#3F414E] dark:text-[#F1F2F7]"
              >
                Contexto da conversa
              </label>
              <div
                id="social-context-group"
                role="radiogroup"
                aria-label="Contexto da conversa"
                className="mt-2.5 grid grid-cols-3 gap-1 rounded-2xl bg-[#F3EFE9] p-1 dark:bg-[#161822]"
              >
                {CONTEXTS.map((ctx) => {
                  const active = context === ctx;
                  return (
                    <button
                      key={ctx}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setContext(ctx)}
                      className={`min-h-[44px] rounded-xl px-1.5 sm:px-3 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#FFFDFB] text-[#3F414E] shadow-xs dark:bg-[#2A2E44] dark:text-[#F1F2F7]'
                          : 'text-[#75788A] hover:text-[#3F414E] dark:text-[#969CB5] dark:hover:text-[#F1F2F7]'
                      }`}
                    >
                      {ctx}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-2">
                <label
                  htmlFor="translator-input"
                  className="text-sm font-semibold text-[#3F414E] dark:text-[#F1F2F7]"
                >
                  Mensagem ou situação recebida
                </label>
                {message.trim().length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setMessage('');
                      setError(null);
                    }}
                    className="text-xs text-[#75788A] underline-offset-4 hover:underline dark:text-[#969CB5]"
                  >
                    Limpar
                  </button>
                )}
              </div>
              <textarea
                id="translator-input"
                rows={6}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Cole aqui o e-mail, mensagem de WhatsApp ou descreva a situação ambígua..."
                className="mt-2.5 w-full resize-y rounded-2xl border border-[#E3DDD3] bg-[#FAF8F5] px-4 py-3 text-base leading-relaxed text-[#3F414E] placeholder:text-[#9699AA] focus:border-[#7C86E8] focus:outline-none dark:border-[#30354A] dark:bg-[#161822] dark:text-[#F1F2F7] dark:placeholder:text-[#747A92]"
              />
            </div>

            <div className="space-y-2">
              <p className="text-xs text-[#75788A] dark:text-[#969CB5]">
                Exemplos rápidos para testar
              </p>
              <div className="flex flex-wrap gap-2">
                {EXAMPLES.map((ex) => (
                  <button
                    key={ex.label}
                    type="button"
                    onClick={() => {
                      setMessage(ex.text);
                      setContext(ex.context);
                      setError(null);
                    }}
                    className="min-h-[40px] rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] px-3 py-1.5 text-xs font-medium text-[#5A5D6E] transition-colors hover:border-[#7C86E8] hover:text-[#3F414E] dark:border-[#2E3348] dark:bg-[#161822] dark:text-[#A5AAC0] dark:hover:border-[#7C86E8] dark:hover:text-[#F1F2F7] whitespace-nowrap"
                  >
                    {ex.label}
                  </button>
                ))}
              </div>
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
              disabled={loading || !message.trim()}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#7C86E8] px-5 py-3 text-sm font-semibold text-white shadow-[0_6px_16px_rgba(124,134,232,0.28)] transition-colors hover:bg-[#6B75DC] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Analisando mensagem sem pressa...</span>
                </>
              ) : (
                <span>Traduzir mensagem</span>
              )}
            </button>
          </form>
        </section>

        {/* Coluna de resultado */}
        <section aria-label="Resultado da tradução social" className="lg:col-span-7">
          {!result && !loading && (
            <div className="flex min-h-[340px] flex-col justify-center rounded-[24px] border border-[#EAE4DC] bg-[#FFFDFB] p-6 sm:p-8 shadow-[0_4px_20px_rgba(63,65,78,0.04)] dark:border-[#2B2F42] dark:bg-[#1E2130]">
              <h2 className="font-display text-lg font-bold text-[#3F414E] dark:text-[#F1F2F7]">
                Tradução objetiva em 3 blocos
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#75788A] dark:text-[#969CB5]">
                Quando uma mensagem parece vaga, fria ou carregada de subtexto, cole o texto ao
                lado. O retorno é sempre previsível e dividido em três partes fixas:
              </p>
              <dl className="mt-6 space-y-4 border-t border-[#EFEAE2] pt-5 dark:border-[#2B2F42]">
                <div>
                  <dt className="text-sm font-semibold text-[#3F414E] dark:text-[#F1F2F7]">
                    1. Significado literal
                  </dt>
                  <dd className="mt-0.5 text-sm text-[#75788A] dark:text-[#969CB5]">
                    O que está sendo pedido ou comunicado na prática, sem entrelinhas.
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-semibold text-[#3F414E] dark:text-[#F1F2F7]">
                    2. Tom emocional detectado
                  </dt>
                  <dd className="mt-0.5 text-sm text-[#75788A] dark:text-[#969CB5]">
                    Sinais objetivos no texto que indicam pressa, formalidade, cobrança ou
                    neutralidade.
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-semibold text-[#3F414E] dark:text-[#F1F2F7]">
                    3. Duas respostas prontas
                  </dt>
                  <dd className="mt-0.5 text-sm text-[#75788A] dark:text-[#969CB5]">
                    Uma opção mais direta e outra mais diplomática, prontas para copiar.
                  </dd>
                </div>
              </dl>
            </div>
          )}

          {loading && (
            <div
              aria-live="polite"
              className="flex min-h-[260px] flex-col items-start justify-center rounded-[24px] border border-[#EAE4DC] bg-[#FFFDFB] p-6 sm:p-8 shadow-[0_4px_20px_rgba(63,65,78,0.04)] dark:border-[#2B2F42] dark:bg-[#1E2130]"
            >
              <div className="flex items-center gap-3 text-sm font-semibold text-[#3F414E] dark:text-[#F1F2F7]">
                <Loader2 className="h-4 w-4 animate-spin text-[#7C86E8]" aria-hidden="true" />
                <span>Analisando mensagem sem pressa...</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#75788A] dark:text-[#969CB5]">
                Contexto selecionado: {context}. Separando o sentido literal, o tom emocional e duas
                opções claras de resposta.
              </p>
            </div>
          )}

          {result && !loading && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-[#75788A] dark:text-[#969CB5]">
                <span>Contexto: {activeContextLabel}</span>
                <span>Análise estruturada</span>
              </div>

              {/* Bloco 1: Tradução Literal */}
              <article className="rounded-[24px] border border-[#EAE4DC] bg-[#FFFDFB] p-5 sm:p-6 shadow-[0_4px_20px_rgba(63,65,78,0.04)] dark:border-[#2B2F42] dark:bg-[#1E2130]">
                <h2 className="text-xs font-semibold tracking-wide text-[#4E7459] dark:text-[#8DC09C]">
                  1. O que a pessoa provavelmente quis dizer
                </h2>
                <p className="mt-2.5 text-base leading-relaxed text-[#3F414E] dark:text-[#F1F2F7]">
                  {result.literalMeaning}
                </p>
              </article>

              {/* Bloco 2: Tom Emocional */}
              <article className="rounded-[24px] border border-[#EAE4DC] bg-[#FFFDFB] p-5 sm:p-6 shadow-[0_4px_20px_rgba(63,65,78,0.04)] dark:border-[#2B2F42] dark:bg-[#1E2130]">
                <h2 className="text-xs font-semibold tracking-wide text-[#5A65D1] dark:text-[#9DA6FF]">
                  2. Tom emocional detectado
                </h2>
                <p className="mt-2 text-base font-semibold text-[#3F414E] dark:text-[#F1F2F7]">
                  {result.emotionalTone}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#5A5D6E] dark:text-[#A5AAC0]">
                  {result.toneExplanation}
                </p>
              </article>

              {/* Bloco 3: 2 Opções de Resposta */}
              <article className="rounded-[24px] border border-[#EAE4DC] bg-[#FFFDFB] p-5 sm:p-6 shadow-[0_4px_20px_rgba(63,65,78,0.04)] dark:border-[#2B2F42] dark:bg-[#1E2130]">
                <h2 className="text-xs font-semibold tracking-wide text-[#75788A] dark:text-[#969CB5]">
                  3. Opções de resposta prontas
                </h2>

                <div className="mt-4 divide-y divide-[#EFEAE2] dark:divide-[#2B2F42]">
                  {/* Resposta Direta */}
                  <div className="pb-5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold text-[#3F414E] dark:text-[#F1F2F7]">
                        Opção A — Mais direta
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleCopy(result.directReply, 'direct')}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] px-3 py-1.5 text-xs font-medium text-[#3F414E] transition-colors hover:border-[#7C86E8] dark:border-[#30354A] dark:bg-[#161822] dark:text-[#F1F2F7] dark:hover:border-[#7C86E8] whitespace-nowrap shrink-0"
                      >
                        {copiedKey === 'direct' ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[#4E7459] dark:text-[#8DC09C]" />
                            <span>Copiado</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>Copiar</span>
                          </>
                        )}
                      </button>
                    </div>
                    <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-[#4C4F5E] dark:text-[#D5D9EA]">
                      {result.directReply}
                    </p>
                  </div>

                  {/* Resposta Diplomática */}
                  <div className="pt-5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold text-[#3F414E] dark:text-[#F1F2F7]">
                        Opção B — Mais diplomática / corporativa
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleCopy(result.diplomaticReply, 'diplomatic')}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] px-3 py-1.5 text-xs font-medium text-[#3F414E] transition-colors hover:border-[#7C86E8] dark:border-[#30354A] dark:bg-[#161822] dark:text-[#F1F2F7] dark:hover:border-[#7C86E8] whitespace-nowrap shrink-0"
                      >
                        {copiedKey === 'diplomatic' ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[#4E7459] dark:text-[#8DC09C]" />
                            <span>Copiado</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>Copiar</span>
                          </>
                        )}
                      </button>
                    </div>
                    <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-[#4C4F5E] dark:text-[#D5D9EA]">
                      {result.diplomaticReply}
                    </p>
                  </div>
                </div>
              </article>
            </div>
          )}
        </section>
      </div>

      {/* Histórico recente local (discreto) */}
      {history.length > 0 && (
        <section
          aria-label="Análises recentes salvas no aparelho"
          className="border-t border-[#EAE4DC] pt-6 dark:border-[#292D3F]"
        >
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-sm font-semibold text-[#3F414E] dark:text-[#F1F2F7]">
              Consultas recentes (salvas apenas neste dispositivo)
            </h3>
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex min-h-[40px] items-center gap-1.5 text-xs text-[#75788A] transition-colors hover:text-[#3F414E] dark:text-[#969CB5] dark:hover:text-[#F1F2F7]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Limpar histórico</span>
            </button>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
            {history.slice(0, 6).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => loadHistoryItem(item)}
                className="flex flex-col items-start rounded-2xl border border-[#EAE4DC] bg-[#FFFDFB] p-4 text-left transition-colors hover:border-[#7C86E8] dark:border-[#2B2F42] dark:bg-[#1E2130] dark:hover:border-[#7C86E8]"
              >
                <span className="text-xs text-[#75788A] dark:text-[#969CB5]">
                  {item.context} · {item.result.emotionalTone}
                </span>
                <span className="mt-1.5 line-clamp-2 text-sm text-[#3F414E] dark:text-[#F1F2F7]">
                  {item.originalMessage}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
