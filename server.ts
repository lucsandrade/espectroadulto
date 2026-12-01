import 'dotenv/config';
import express from 'express';
import type {Request, Response} from 'express';
import http from 'http';
import path from 'path';
import {fileURLToPath} from 'url';
import {GoogleGenAI, ThinkingLevel, Type} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.1-flash-lite';

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isTransientError(error: unknown): boolean {
  const errObj = error as {status?: number; message?: string};
  const status = typeof errObj?.status === 'number' ? errObj.status : undefined;
  const raw = error instanceof Error ? error.message : String(error);
  return (
    status === 503 ||
    status === 500 ||
    status === 504 ||
    status === 429 ||
    raw.includes('UNAVAILABLE') ||
    raw.includes('high demand') ||
    raw.includes('overloaded') ||
    raw.includes('RESOURCE_EXHAUSTED') ||
    raw.includes('503') ||
    raw.includes('fetch failed') ||
    raw.includes('ECONNRESET') ||
    raw.includes('ETIMEDOUT')
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseJsonResponse<T>(rawText: string): T {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned) as T;
}

let primaryCooldownUntil = 0;

async function generateStructuredJson<T>(params: {
  contents: string;
  systemInstruction: string;
  responseSchema: Record<string, unknown>;
}): Promise<T> {
  const ai = createGeminiClient();
  const now = Date.now();
  const usePrimaryFirst = now >= primaryCooldownUntil;

  const attempts: Array<{model: string; delayMs: number}> = usePrimaryFirst
    ? [
        {model: PRIMARY_MODEL, delayMs: 0},
        {model: FALLBACK_MODEL, delayMs: 0},
        {model: FALLBACK_MODEL, delayMs: 600},
      ]
    : [
        {model: FALLBACK_MODEL, delayMs: 0},
        {model: PRIMARY_MODEL, delayMs: 300},
      ];

  let lastError: unknown;

  for (const attempt of attempts) {
    if (attempt.delayMs > 0) {
      await sleep(attempt.delayMs);
    }
    try {
      const config: Record<string, unknown> = {
        systemInstruction: params.systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: params.responseSchema,
      };

      if (attempt.model === PRIMARY_MODEL) {
        config.thinkingConfig = {thinkingLevel: ThinkingLevel.LOW};
      }

      const response = await ai.models.generateContent({
        model: attempt.model,
        contents: params.contents,
        config,
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new Error('EMPTY_MODEL_RESPONSE');
      }

      return parseJsonResponse<T>(rawText);
    } catch (error) {
      lastError = error;
      if (attempt.model === PRIMARY_MODEL && isTransientError(error)) {
        primaryCooldownUntil = Date.now() + 60_000;
      }
      if (!isTransientError(error) && !(error instanceof SyntaxError)) {
        throw error;
      }
      console.warn(
        `[Gemini] Attempt with ${attempt.model} failed transiently, switching/retrying...`,
        error instanceof Error ? error.message.slice(0, 180) : String(error)
      );
    }
  }

  throw lastError;
}

function getFriendlyError(error: unknown): {status: number; message: string} {
  const errObj = error as {status?: number; message?: string};
  const raw = error instanceof Error ? error.message : String(error);
  const httpStatus = typeof errObj?.status === 'number' ? errObj.status : undefined;

  if (raw === 'GEMINI_API_KEY_MISSING') {
    return {
      status: 503,
      message:
        'A IA está temporariamente indisponível neste servidor. Tente novamente em alguns instantes.',
    };
  }
  if (
    httpStatus === 403 ||
    raw.includes('API_KEY_INVALID') ||
    raw.includes('PERMISSION_DENIED') ||
    raw.includes('403')
  ) {
    return {
      status: 502,
      message:
        'Não foi possível autenticar com o serviço de IA agora. Verifique a chave em Settings > Secrets.',
    };
  }
  if (httpStatus === 429 || raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message:
        'Muitas pessoas estão usando a IA ao mesmo tempo agora. Aguarde alguns segundos e tente novamente.',
    };
  }
  if (
    httpStatus === 503 ||
    raw.includes('UNAVAILABLE') ||
    raw.includes('high demand') ||
    raw.includes('overloaded')
  ) {
    return {
      status: 503,
      message:
        'O serviço de IA está com alta demanda neste instante. Aguarde alguns segundos e tente novamente.',
    };
  }
  return {
    status: 500,
    message: 'Não foi possível conectar com a IA agora. Tente novamente em alguns segundos.',
  };
}

const VALID_CONTEXTS = new Set(['Trabalho', 'Família', 'Família/Amigos', 'Atendimento']);

async function startServer() {
  const app = express();
  app.use(express.json({limit: '1mb'}));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ok: true});
  });

  // Módulo 1: Tradutor Social & Corporativo
  app.post('/api/translate', async (req: Request, res: Response) => {
    try {
      const {message, context} = req.body as {message?: unknown; context?: unknown};

      if (typeof message !== 'string' || message.trim().length < 2) {
        res.status(400).json({
          error: 'Cole ou escreva uma mensagem com pelo menos 2 caracteres para traduzir.',
        });
        return;
      }

      if (message.trim().length > 4000) {
        res.status(400).json({
          error: 'A mensagem é longa demais. Reduza para até 4.000 caracteres.',
        });
        return;
      }

      const safeContext =
        typeof context === 'string' && VALID_CONTEXTS.has(context) ? context : 'Trabalho';

      const parsed = await generateStructuredJson({
        contents: `Contexto da interação: ${safeContext}\n\nMensagem ou situação recebida:\n"""\n${message.trim()}\n"""`,
        systemInstruction:
          'Você é um especialista em comunicação pragmática, comunicação corporativa e acessibilidade cognitiva para adultos autistas (TEA nível 1/2) no Brasil. ' +
          'Sua função é decodificar subtextos sociais, ironias, cobranças indiretas ou ambiguidades em português do Brasil claro, adulto, respeitoso, objetivo e sem paternalismo. ' +
          'Nunca infantilize o usuário, nunca use jargão motivacional vazio, nunca faça julgamentos morais. ' +
          'Responda estritamente no esquema JSON solicitado: ' +
          '1) literalMeaning: tradução direta e objetiva do que a pessoa provavelmente quis comunicar na prática (o pedido real, a intenção ou a informação concreta sem subtexto). ' +
          '2) emotionalTone: rótulo curto e objetivo do tom emocional detectado (ex.: "Formal e apressado", "Cobrança indireta", "Neutro e prático", "Frustração contida"). ' +
          '3) toneExplanation: 1 a 2 frases curtas explicando quais pistas do texto indicam esse tom (sem especular em excesso). ' +
          '4) directReply: uma resposta pronta, natural, educada, clara e objetiva (sem rodeios) que o adulto pode copiar e enviar. ' +
          '5) diplomaticReply: uma resposta pronta mais diplomática, polida ou corporativa adequada ao contexto informado.',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            literalMeaning: {
              type: Type.STRING,
              description:
                'O que a pessoa provavelmente quis dizer, em tradução literal e sem subtexto.',
            },
            emotionalTone: {
              type: Type.STRING,
              description: 'Rótulo curto do tom emocional detectado.',
            },
            toneExplanation: {
              type: Type.STRING,
              description:
                'Explicação breve e objetiva das pistas textuais que sustentam o tom detectado.',
            },
            directReply: {
              type: Type.STRING,
              description: 'Opção de resposta pronta mais direta, clara e objetiva.',
            },
            diplomaticReply: {
              type: Type.STRING,
              description: 'Opção de resposta pronta mais diplomática ou corporativa.',
            },
          },
          required: [
            'literalMeaning',
            'emotionalTone',
            'toneExplanation',
            'directReply',
            'diplomaticReply',
          ],
        },
      });

      res.json(parsed);
    } catch (error) {
      console.error('[POST /api/translate] Error:', error);
      const friendly = getFriendlyError(error);
      res.status(friendly.status).json({error: friendly.message});
    }
  });

  // Módulo 2: Destravador de Tarefas (Função Executiva)
  app.post('/api/unblock-task', async (req: Request, res: Response) => {
    try {
      const {task, energyLevel} = req.body as {task?: unknown; energyLevel?: unknown};

      if (typeof task !== 'string' || task.trim().length < 2) {
        res.status(400).json({
          error: 'Descreva a tarefa que você quer destravar.',
        });
        return;
      }

      if (task.trim().length > 600) {
        res.status(400).json({
          error: 'Descreva a tarefa de forma mais resumida (até 600 caracteres).',
        });
        return;
      }

      const safeEnergy =
        energyLevel === 'baixa' || energyLevel === 'alta' ? energyLevel : 'moderada';

      const parsed = await generateStructuredJson({
        contents: `Tarefa informada pelo usuário: "${task.trim()}"\nNível de energia atual: ${safeEnergy}.`,
        systemInstruction:
          'Você é um especialista em função executiva e suporte prático para adultos autistas (TEA nível 1/2) no Brasil. ' +
          'Quando o usuário relata uma tarefa grande ou vaga que está gerando paralisia executiva, você a divide em 5 a 7 micro-passos concretos, físicos e imediatamente acionáveis, cada um levando entre 2 e 5 minutos. ' +
          'Se a energia for "baixa", faça o passo 1 extremamente simples para vencer a inércia inicial (ex.: apenas abrir o aplicativo, pegar um saco ou levar um único copo para a pia). ' +
          'Use linguagem adulta, calma, direta e sem infantilização ou cobrança. Nada de exclamações exageradas ou frases de coach. ' +
          'Cada passo deve ter: title (curto, imperativo claro), instruction (1 a 2 frases extremamente específicas descrevendo a ação concreta), estimatedMinutes (inteiro entre 2 e 5) e physicalCue (um gatilho físico bem simples de 1 linha para iniciar o movimento).',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            taskTitle: {
              type: Type.STRING,
              description: 'Título curto e organizado para a tarefa.',
            },
            groundingNote: {
              type: Type.STRING,
              description: 'Nota breve, neutra e acolhedora de 1 frase para iniciar sem pressão.',
            },
            steps: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: {
                    type: Type.STRING,
                    description: 'Ação principal do micro-passo.',
                  },
                  instruction: {
                    type: Type.STRING,
                    description: 'Instrução concreta e específica para executar agora.',
                  },
                  estimatedMinutes: {
                    type: Type.INTEGER,
                    description: 'Tempo estimado em minutos (entre 2 e 5).',
                  },
                  physicalCue: {
                    type: Type.STRING,
                    description: 'Primeiro micro-movimento físico para vencer a inércia.',
                  },
                },
                required: ['title', 'instruction', 'estimatedMinutes', 'physicalCue'],
              },
            },
          },
          required: ['taskTitle', 'groundingNote', 'steps'],
        },
      });

      res.json(parsed);
    } catch (error) {
      console.error('[POST /api/unblock-task] Error:', error);
      const friendly = getFriendlyError(error);
      res.status(friendly.status).json({error: friendly.message});
    }
  });

  app.use((req: Request, res: Response, next) => {
    if (req.path === '/sw.js') {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Service-Worker-Allowed', '/');
    } else if (req.path === '/manifest.json') {
      res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
    }
    next();
  });

  const httpServer = http.createServer(app);
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: {
          server: httpServer,
        },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get(/^\/(?!api\/).*/, (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Espectro Adulto server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
