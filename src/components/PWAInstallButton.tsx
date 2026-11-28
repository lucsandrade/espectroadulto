import React, {useState} from 'react';
import {Download, X} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#DDD9CE] bg-[#FBFAF7] px-3.5 py-2 text-xs font-medium text-[#1E2026] transition-colors hover:bg-[#ECEAE2] dark:border-[#2E333E] dark:bg-[#20232A] dark:text-[#E6E8EC] dark:hover:bg-[#262A33] whitespace-nowrap shrink-0"
      >
        <Download className="h-3.5 w-3.5 text-[#527264] dark:text-[#7FA695]" aria-hidden="true" />
        <span>Instalar app</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#DDD9CE] bg-[#FBFAF7] px-3.5 py-2 text-xs font-medium text-[#1E2026] transition-colors hover:bg-[#ECEAE2] dark:border-[#2E333E] dark:bg-[#20232A] dark:text-[#E6E8EC] dark:hover:bg-[#262A33] whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5 text-[#527264] dark:text-[#7FA695]" aria-hidden="true" />
          <span>Instalar no iOS</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
          >
            <div className="w-full max-w-sm rounded-2xl border border-[#DDD9CE] bg-[#FBFAF7] p-6 text-[#1E2026] shadow-xl dark:border-[#2E333E] dark:bg-[#20232A] dark:text-[#E6E8EC]">
              <div className="flex items-start justify-between gap-4">
                <h3 id="ios-install-title" className="text-base font-semibold">
                  Instalar no iPhone ou iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Fechar instruções"
                  className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[#575B66] hover:bg-[#ECEAE2] dark:text-[#9CA3AF] dark:hover:bg-[#262A33]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#4B4F5A] dark:text-[#B8BEC9]">
                <li>1. Toque no botão Compartilhar na barra do Safari.</li>
                <li>2. Role a lista para baixo e toque em Adicionar à Tela de Início.</li>
                <li>3. Confirme tocando em Adicionar no canto superior direito.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 min-h-[44px] w-full rounded-xl bg-[#6B9080] px-4 py-2.5 text-sm font-medium text-[#111417] transition-colors hover:bg-[#5E8272]"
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
