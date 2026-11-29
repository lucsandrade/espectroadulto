import React, {useState} from 'react';
import {Download, X} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  fullWidth?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({fullWidth = false}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const baseClass = `inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl border border-[#EAE4DC] bg-[#FFFDFB] px-3.5 py-2 text-xs font-medium text-[#3F414E] transition-colors hover:border-[#7C86E8] hover:bg-[#F5F2EC] dark:border-[#2E3348] dark:bg-[#1E2130] dark:text-[#E6E8F0] dark:hover:bg-[#262A3E] whitespace-nowrap shrink-0 ${
    fullWidth ? 'w-full' : ''
  }`;

  if (isInstallable) {
    return (
      <button type="button" onClick={() => void install()} className={baseClass}>
        <Download className="h-3.5 w-3.5 text-[#5DA89A] dark:text-[#7AC4B6]" aria-hidden="true" />
        <span>Instalar app</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button type="button" onClick={() => setShowIOSGuide(true)} className={baseClass}>
          <Download className="h-3.5 w-3.5 text-[#5DA89A] dark:text-[#7AC4B6]" aria-hidden="true" />
          <span>Instalar no iOS</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A1C28]/60 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
          >
            <div className="w-full max-w-sm rounded-3xl border border-[#EAE4DC] bg-[#FFFDFB] p-6 text-[#3F414E] shadow-xl dark:border-[#2E3348] dark:bg-[#1E2130] dark:text-[#F1F2F7]">
              <div className="flex items-start justify-between gap-4">
                <h3 id="ios-install-title" className="text-base font-semibold">
                  Instalar no iPhone ou iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Fechar instruções"
                  className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-[#75788A] hover:bg-[#F3EFE9] dark:text-[#969CB5] dark:hover:bg-[#262A3E]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#5A5D6E] dark:text-[#A5AAC0]">
                <li>1. Toque no botão Compartilhar na barra do Safari.</li>
                <li>2. Role a lista para baixo e toque em Adicionar à Tela de Início.</li>
                <li>3. Confirme tocando em Adicionar no canto superior direito.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 min-h-[44px] w-full rounded-2xl bg-[#7C86E8] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#6B75DC]"
              >
                Entendi
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
