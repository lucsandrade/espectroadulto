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
      className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#FAF8F5] text-[#3F414E] dark:bg-[#161822] dark:text-[#F1F2F7]"
    >
      <div className="sticky top-0 z-10 border-b border-[#EAE4DC] bg-[#FAF8F5]/95 px-4 py-3.5 backdrop-blur-md dark:border-[#292D3F] dark:bg-[#161822]/95 sm:px-6">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-base font-bold text-[#3F414E] dark:text-[#F1F2F7]">
              Modo Crise e Sobrecarga
            </h1>
            <p className="text-xs text-[#7B7F91] dark:text-[#8E94AC]">
              Ambiente reduzido · cartões, respiração e som offline
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-[#EAE4DC] bg-[#FFFDFB] px-4 py-2 text-sm font-medium text-[#3F414E] transition-colors hover:bg-[#F3EFE9] dark:border-[#2E3348] dark:bg-[#1E2130] dark:text-[#F1F2F7] dark:hover:bg-[#262A3E] whitespace-nowrap shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            <span>Sair</span>
          </button>
        </div>
      </div>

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
