# Espectro Adulto

Aplicativo web progressivo (PWA) em português do Brasil voltado à autonomia diária, regulação sensorial e suporte à função executiva para adultos autistas (TEA nível 1/2).

## Módulos principais

- **Tradutor Social e Corporativo (IA):** analisa mensagens ambíguas, e-mails de trabalho ou situações sociais nos contextos *Trabalho*, *Família* e *Atendimento*, retornando tradução literal, tom emocional detectado e duas opções de resposta prontas para copiar.
- **Destravador de Tarefas (IA):** transforma tarefas grandes ou vagas em micro-passos concretos de 2 a 5 minutos, exibindo apenas um passo por vez na tela para evitar sobrecarga visual.
- **Modo Crise e Regulação Sensorial (1 toque):** cartões de comunicação não-verbal em tela cheia (com criação e edição personalizadas), guia visual de respiração quadrada `4-4-4-4` e gerador offline de ruído marrom e chuva suave via Web Audio API.
- **Bateria Social e Sensorial:** check-in rápido de energia (`0%` a `100%`) e gatilhos do dia com gráfico visual dos últimos registros para ajudar a perceber sinais de sobrecarga antes do burnout.

## Privacidade

Os cartões personalizados, o progresso da tarefa ativa, o histórico da bateria social e as consultas recentes ficam salvos localmente no `localStorage` do navegador, sem necessidade de login.

## Como rodar localmente

### Pré-requisitos
- Node.js 20+
- Uma chave da API do Gemini (`GEMINI_API_KEY`)

### Instalação e execução

```bash
# 1. Instale as dependências
npm install

# 2. Crie o arquivo de variáveis de ambiente a partir do exemplo
cp .env.example .env
# Edite o arquivo .env e preencha GEMINI_API_KEY

# 3. Inicie o servidor de desenvolvimento (Express + Vite na porta 3000)
npm run dev
```

Acesse `http://localhost:3000`.

### Build de produção

```bash
npm run build
NODE_ENV=production npm start
```

## Suporte PWA e Android (TWA / PWABuilder)

O projeto inclui `public/manifest.json`, `public/sw.js` e ícones PNG/SVG (incluindo versões `maskable`), permitindo instalação direta pelo navegador ou empacotamento Android via PWABuilder / Bubblewrap.

---

> Este aplicativo é uma ferramenta de apoio diário e não substitui acompanhamento profissional.
