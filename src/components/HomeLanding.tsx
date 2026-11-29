import React from 'react';
import {
  ExternalLink,
  Github,
  Linkedin,
  MessageSquarePlus,
  Play,
} from 'lucide-react';
import {FEATURE_ITEMS, type FeatureNavItem, type FeatureTab} from '../config/navigation';
import {CREATOR_LINKS} from '../config/creator';
import {BrandMark} from './BrandMark';
import {PWAInstallButton} from './PWAInstallButton';

interface HomeLandingProps {
  onSelectTab: (tab: FeatureTab) => void;
  onOpenCrisisMode: () => void;
  latestBatteryLevel: number | null;
}

const FeatureArtworkCard: React.FC<{
  item: FeatureNavItem;
  heightClass: string;
  onSelect: () => void;
}> = ({item, heightClass, onSelect}) => {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`group relative flex w-full flex-col justify-end overflow-hidden rounded-[22px] bg-gradient-to-br ${item.fallbackGradient} text-left shadow-[0_8px_24px_rgba(63,65,78,0.08)] transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 active:scale-[0.99] dark:shadow-[0_10px_28px_rgba(0,0,0,0.35)] ${heightClass}`}
    >
      <img
        src={item.image}
        alt={item.imageAlt}
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
      />
      {/* Gradiente medido para garantir contraste WCAG AA sobre a ilustração */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-[#1D2030]/88 via-[#1D2030]/46 to-transparent"
      />

      <div className="relative z-10 p-4 sm:p-5 md:p-6">
        <h2 className="font-display text-lg sm:text-xl md:text-2xl font-bold tracking-tight text-white">
          {item.title}
        </h2>
        <p className="mt-1 text-xs sm:text-sm leading-snug text-white/90">
          {item.description}
        </p>
      </div>
    </button>
  );
};

export const HomeLanding: React.FC<HomeLandingProps> = ({
  onSelectTab,
  onOpenCrisisMode,
  latestBatteryLevel,
}) => {
  const traduzir = FEATURE_ITEMS[0];
  const destravar = FEATURE_ITEMS[1];
  const recarregar = FEATURE_ITEMS[2];
  const regular = FEATURE_ITEMS[3];

  const todayFormatted = new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
  })
    .format(new Date())
    .replace('.', '');

  return (
    <div className="mx-auto w-full max-w-4xl space-y-7 sm:space-y-9 pb-6">
      {/* Cabeçalho centralizado inspirado no layout sereno de referência */}
      <section className="pt-1 sm:pt-3 text-center">
        <div className="flex justify-center">
          <BrandMark />
        </div>

        <h1 className="mt-5 font-display text-3xl sm:text-4xl md:text-[2.65rem] font-bold tracking-tight text-[#3F414E] dark:text-[#F1F2F7]">
          Seu Espaço de Calma
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[#85889A] dark:text-[#969CB5]">
          Autonomia diária, regulação e suporte no seu ritmo
        </p>
      </section>

      {/* Banner horizontal de destaque (equivalente ao Daily Calm) → Modo Crise em 1 toque */}
      <section aria-label="Pausa rápida e Modo Crise">
        <button
          type="button"
          onClick={onOpenCrisisMode}
          className="group relative flex w-full items-center justify-between gap-4 overflow-hidden rounded-[22px] bg-[#F2DFD1] px-5 py-5 sm:px-7 sm:py-6 text-left shadow-[0_6px_20px_rgba(63,65,78,0.06)] transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 active:scale-[0.99] dark:bg-[#292434] dark:shadow-[0_10px_28px_rgba(0,0,0,0.3)]"
        >
          {/* Formas orgânicas suaves ao fundo do banner */}
          <svg
            aria-hidden="true"
            viewBox="0 0 380 140"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-y-0 right-0 h-full w-[62%] sm:w-[54%]"
          >
            <path
              d="M72 0C92 48 140 72 204 54C268 36 298 112 380 78V0H72Z"
              className="fill-[#F6C472] dark:fill-[#5E4734]"
            />
            <path
              d="M54 140C68 106 106 102 142 114C178 126 196 108 214 140H54Z"
              className="fill-[#ED7A6C] dark:fill-[#7A4447]"
            />
          </svg>

          <div className="relative z-10 min-w-0">
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#3F414E] dark:text-[#F6ECE4]">
              Pausa Rápida · Modo Crise
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#5C5858] dark:text-[#C5BAC2]">
              {todayFormatted} ·{' '}
              {latestBatteryLevel !== null
                ? `Bateria em ${latestBatteryLevel}% · Cartões e som offline`
                : 'Cartões em tela cheia, respiração 4-4-4-4 e som offline'}
            </p>
          </div>

          <span
            aria-hidden="true"
            className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#3F414E] text-white transition-transform duration-200 group-hover:scale-105 dark:bg-[#F1F2F7] dark:text-[#1B1E2C]"
          >
            <Play className="ml-0.5 h-4 w-4 fill-current" />
          </span>
        </button>
      </section>

      {/* Grade assimétrica em 2 colunas (ritmo visual fiel à imagem de referência) */}
      <section aria-label="Funcionalidades principais">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
          {/* Coluna Esquerda: Card alto (Traduzir) + Card compacto (Recarregar) */}
          <div className="flex flex-col gap-4 sm:gap-5">
            <FeatureArtworkCard
              item={traduzir}
              heightClass="h-[250px] sm:h-[310px] md:h-[340px]"
              onSelect={() => onSelectTab(traduzir.id)}
            />
            <FeatureArtworkCard
              item={recarregar}
              heightClass="h-[220px] sm:h-[235px] md:h-[255px]"
              onSelect={() => onSelectTab(recarregar.id)}
            />
          </div>

          {/* Coluna Direita: Card compacto (Destravar) + Card alto (Regular) */}
          <div className="flex flex-col gap-4 sm:gap-5">
            <FeatureArtworkCard
              item={destravar}
              heightClass="h-[220px] sm:h-[235px] md:h-[255px]"
              onSelect={() => onSelectTab(destravar.id)}
            />
            <FeatureArtworkCard
              item={regular}
              heightClass="h-[250px] sm:h-[310px] md:h-[340px]"
              onSelect={() => onSelectTab(regular.id)}
            />
          </div>
        </div>
      </section>

      {/* Rodapé calmo da landing com privacidade, sugestão e contatos */}
      <footer className="border-t border-[#EAE4DC] pt-6 dark:border-[#292D3F]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-relaxed text-[#7B7F91] dark:text-[#8E94AC]">
            Privacidade local no dispositivo · Ferramenta de apoio diário, não substitui
            acompanhamento profissional.
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <PWAInstallButton />

            <a
              href={CREATOR_LINKS.feedbackUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#7C86E8]/40 bg-[#ECEEFF] px-3 py-2 text-xs font-medium text-[#3F414E] transition-colors hover:bg-[#E1E4FF] dark:border-[#7C86E8]/35 dark:bg-[#242842] dark:text-[#E6E8F7] dark:hover:bg-[#2C3152]"
            >
              <MessageSquarePlus className="h-3.5 w-3.5 text-[#5A65D1] dark:text-[#9DA6FF]" aria-hidden="true" />
              <span>{CREATOR_LINKS.feedbackLabel}</span>
              <ExternalLink className="h-3 w-3 opacity-60" aria-hidden="true" />
            </a>

            <a
              href={CREATOR_LINKS.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#EAE4DC] bg-[#FFFDFB] px-3 py-2 text-xs font-medium text-[#5A5D6E] transition-colors hover:border-[#7C86E8] hover:text-[#3F414E] dark:border-[#2C3044] dark:bg-[#1E2130] dark:text-[#A5AAC0] dark:hover:text-[#F1F2F7]"
            >
              <Linkedin className="h-3.5 w-3.5 text-[#7C86E8]" aria-hidden="true" />
              <span>{CREATOR_LINKS.linkedinLabel}</span>
            </a>

            <a
              href={CREATOR_LINKS.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#EAE4DC] bg-[#FFFDFB] px-3 py-2 text-xs font-medium text-[#5A5D6E] transition-colors hover:border-[#6E947A] hover:text-[#3F414E] dark:border-[#2C3044] dark:bg-[#1E2130] dark:text-[#A5AAC0] dark:hover:text-[#F1F2F7]"
            >
              <Github className="h-3.5 w-3.5 text-[#6E947A]" aria-hidden="true" />
              <span>{CREATOR_LINKS.githubLabel}</span>
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
