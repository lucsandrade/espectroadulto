import React, {useEffect} from 'react';
import {X} from 'lucide-react';
import type {CommunicationCard} from '../types';
import {RegulationToolkit} from './RegulationToolkit';

interface CrisisModeOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  cards: CommunicationCard[];
  onSaveCards: (cards: CommunicationCard[]) => void;
}

export const CrisisModeOverlay: React.FC<CrisisModeOverlayProps> = ({
  isOpen,
  onClose,
  cards,
  onSaveCards,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Modo Crise e Sobrecarga Sensorial"
      className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#F4F3EE] text-[#1E2026] dark:bg-[#14161A] dark:text-[#E6E8EC]"
    >
      <header className="sticky top-0 z-10 border-b border-[#DDD9CE] bg-[#F4F3EE]/95 px-4 py-3 backdrop-blur-sm dark:border-[#262A33] dark:bg-[#14161A]/95 sm:px-6">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4">
          <div>
            <h1 className="text-base font-semibold text-[#1E2026] dark:text-[#F3F4F6]">
              Modo Crise e Sobrecarga
            </h1>
            <p className="text-xs text-[#575B66] dark:text-[#9CA3AF]">
              Ambiente reduzido · sem notificações
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#DDD9CE] bg-[#FBFAF7] px-4 py-2 text-sm font-medium text-[#1E2026] transition-colors hover:bg-[#ECEAE2] dark:border-[#2E333E] dark:bg-[#20232A] dark:text-[#E6E8EC] dark:hover:bg-[#262A33] whitespace-nowrap shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            <span>Sair</span>
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <RegulationToolkit
          cards={cards}
          onSaveCards={onSaveCards}
          initialSection="cartoes"
          compactHeader
        />
      </main>
    </div>
  );
};
