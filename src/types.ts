export type AppTab = 'inicio' | 'tradutor' | 'tarefas' | 'bateria' | 'regulacao';

export type ThemeMode = 'dark' | 'light';

export type SocialContext = 'Trabalho' | 'Família' | 'Atendimento';

export interface TranslationResult {
  literalMeaning: string;
  emotionalTone: string;
  toneExplanation: string;
  directReply: string;
  diplomaticReply: string;
}

export interface SavedTranslation {
  id: string;
  createdAt: string;
  context: SocialContext;
  originalMessage: string;
  result: TranslationResult;
}

export type EnergyCategory = 'baixa' | 'moderada' | 'alta';

export interface MicroStep {
  id: string;
  title: string;
  instruction: string;
  estimatedMinutes: number;
  physicalCue: string;
  completed: boolean;
}

export interface ActiveTaskPlan {
  id: string;
  createdAt: string;
  taskTitle: string;
  groundingNote: string;
  steps: MicroStep[];
  currentIndex: number;
}

export interface CommunicationCard {
  id: string;
  text: string;
  category: string;
  isDefault?: boolean;
}

export interface BatteryCheckIn {
  id: string;
  timestamp: string;
  level: number; // 0 to 100
  triggers: string[];
  note: string;
}

export type SoundPreset = 'none' | 'brown' | 'rain';
