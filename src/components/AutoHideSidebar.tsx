import React, {useEffect, useRef} from 'react';
import {
  ExternalLink,
  Github,
  Home,
  Linkedin,
  MessageSquarePlus,
  Moon,
  ShieldAlert,
  Sun,
  X,
} from 'lucide-react';
import type {AppTab, ThemeMode} from '../types';
import {FEATURE_ITEMS} from '../config/navigation';
import {CREATOR_LINKS} from '../config/creator';
import {BrandMark} from './BrandMark';
import {PWAInstallButton} from './PWAInstallButton';

interface AutoHideSidebarProps {
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenCrisisMode: () => void;
}

export const AutoHideSidebar: React.FC<AutoHideSidebarProps> = ({
  isOpen,
  onOpen,
  onClose,
  activeTab,
  onSelectTab,
  theme,
  onToggleTheme,
  onOpenCrisisMode,
}) => {
  const hideTimerRef = useRef<number | null>(null);

  const cancelScheduledHide = () => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  };

  const scheduleAutoHide = () => {
    cancelScheduledHide();
    hideTimerRef.current = window.setTimeout(() => {
      onClose();
    }, 260);
  };

  useEffect(() => {
    return () => cancelScheduledHide();
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const handleNavigate = (tab: AppTab) => {
    cancelScheduledHide();
    onSelectTab(tab);
    onClose();
  };

  return (
    <>
      {/* Zona discreta na borda esquerda (desktop) que abre a barra lateral ao aproximar o ponteiro */}
      <div
        aria-hidden="true"
        onMouseEnter={() => {
          cancelScheduledHide();
          onOpen();
        }}
        className="fixed inset-y-0 left-0 z-40 hidden w-4 items-center md:flex"
      >
        <div
          className={`h-16 w-1.5 rounded-r-full bg-[#CFC9BF] transition-opacity duration-200 dark:bg-[#3A3F57] ${
            isOpen ? 'opacity-0' : 'opacity-75 hover:opacity-100'
          }`}
        />
      </div>

      {/* Fundo suave quando a barra lateral está aberta */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-[#232533]/25 backdrop-blur-[2px] transition-opacity duration-200 dark:bg-black/45 ${
          isOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      {/* Barra lateral que desliza e se oculta automaticamente */}
      <aside
        aria-label="Navegação lateral"
        aria-hidden={!isOpen}
        onMouseEnter={cancelScheduledHide}
        onMouseLeave={scheduleAutoHide}
        className={`fixed inset-y-0 left-0 z-50 flex w-[290px] max-w-[85vw] flex-col border-r border-[#EAE4DC] bg-[#FFFDFB]/96 shadow-[8px_0_32px_rgba(63,65,78,0.10)] backdrop-blur-md transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] dark:border-[#2B2F42] dark:bg-[#1B1E2C]/96 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Topo da sidebar */}
        <div className="flex items-center justify-between border-b border-[#EFEAE2] px-5 py-4 dark:border-[#292D3F]">
          <BrandMark compact onClick={() => handleNavigate('inicio')} />
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar barra lateral"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-[#75788A] transition-colors hover:bg-[#F3EFE9] hover:text-[#3F414E] dark:text-[#969CB5] dark:hover:bg-[#25293B] dark:hover:text-[#F1F2F7]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Lista de navegação */}
        <nav aria-label="Menu de funcionalidades" className="flex-1 overflow-y-auto px-3 py-4">
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => handleNavigate('inicio')}
              aria-current={activeTab === 'inicio' ? 'page' : undefined}
              className={`flex min-h-[48px] w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-colors ${
                activeTab === 'inicio'
                  ? 'bg-[#ECEEFF] text-[#3F414E] dark:bg-[#272B44] dark:text-[#F1F2F7]'
                  : 'text-[#5A5D6E] hover:bg-[#F5F2EC] hover:text-[#3F414E] dark:text-[#A5AAC0] dark:hover:bg-[#232738] dark:hover:text-[#F1F2F7]'
              }`}
            >
              <Home
                className={`h-4 w-4 shrink-0 ${
                  activeTab === 'inicio'
                    ? 'text-[#6B75DC] dark:text-[#9DA6FF]'
                    : 'text-[#8E92A4] dark:text-[#7E849C]'
                }`}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <span className="block text-sm font-semibold">Início</span>
                <span className="block truncate text-xs text-[#85889A] dark:text-[#8A90A8]">
                  Menu principal
                </span>
              </div>
            </button>

            <div className="my-3 border-t border-[#EFEAE2] dark:border-[#292D3F]" />

            {FEATURE_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-[54px] w-full items-start gap-3 rounded-2xl px-3.5 py-3 text-left transition-colors ${
                    active
                      ? `${item.bannerBg} text-[#3F414E] dark:text-[#F1F2F7]`
                      : 'text-[#5A5D6E] hover:bg-[#F5F2EC] hover:text-[#3F414E] dark:text-[#A5AAC0] dark:hover:bg-[#232738] dark:hover:text-[#F1F2F7]'
                  }`}
                >
                  <Icon
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      active ? item.accentText : 'text-[#8E92A4] dark:text-[#7E849C]'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold leading-tight">{item.title}</span>
                    <span className="mt-0.5 block line-clamp-2 text-xs leading-snug text-[#7B7F91] dark:text-[#8E94AC]">
                      {item.description}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Ações rápidas */}
          <div className="mt-5 space-y-2 border-t border-[#EFEAE2] pt-4 dark:border-[#292D3F]">
            <button
              type="button"
              onClick={() => {
                cancelScheduledHide();
                onClose();
                onOpenCrisisMode();
              }}
              className="flex min-h-[44px] w-full items-center gap-2.5 rounded-2xl bg-[#F2DFD1] px-4 py-2.5 text-sm font-semibold text-[#3F414E] transition-colors hover:bg-[#EBD2BF] dark:bg-[#312A36] dark:text-[#F5E7DC] dark:hover:bg-[#3C3342]"
            >
              <ShieldAlert className="h-4 w-4 shrink-0 text-[#C86D5B] dark:text-[#F09A89]" aria-hidden="true" />
              <span>Modo Crise (1 toque)</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              className="flex min-h-[44px] w-full items-center justify-between rounded-2xl border border-[#EAE4DC] bg-[#FAF8F5] px-4 py-2.5 text-xs font-medium text-[#3F414E] transition-colors hover:bg-[#F2EEE8] dark:border-[#2E3348] dark:bg-[#161822] dark:text-[#E6E8F0] dark:hover:bg-[#232738]"
            >
              <span className="inline-flex items-center gap-2">
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4 text-[#E4A863]" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4 text-[#7C86E8]" aria-hidden="true" />
                )}
                <span>{theme === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro'}</span>
              </span>
            </button>

            <div className="pt-0.5">
              <PWAInstallButton fullWidth />
            </div>
          </div>
        </nav>

        {/* Rodapé discreto da sidebar */}
        <div className="border-t border-[#EFEAE2] px-4 py-3.5 text-xs text-[#75788A] dark:border-[#292D3F] dark:text-[#8E94AC]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <a
              href={CREATOR_LINKS.feedbackUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-medium text-[#5A65D1] transition-colors hover:underline dark:text-[#9DA6FF]"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{CREATOR_LINKS.feedbackLabel}</span>
              <ExternalLink className="h-3 w-3 opacity-60" aria-hidden="true" />
            </a>
            <a
              href={CREATOR_LINKS.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 transition-colors hover:text-[#3F414E] dark:hover:text-[#F1F2F7]"
            >
              <Linkedin className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{CREATOR_LINKS.linkedinLabel}</span>
            </a>
            <a
              href={CREATOR_LINKS.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 transition-colors hover:text-[#3F414E] dark:hover:text-[#F1F2F7]"
            >
              <Github className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{CREATOR_LINKS.githubLabel}</span>
            </a>
          </div>
        </div>
      </aside>
    </>
  );
};
