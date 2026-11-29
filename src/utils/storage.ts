import type {
  ActiveTaskPlan,
  BatteryCheckIn,
  CommunicationCard,
  SavedTranslation,
  ThemeMode,
} from '../types';

const KEYS = {
  THEME: 'espectro_adulto_theme_v2',
  CARDS: 'espectro_adulto_cards_v1',
  BATTERY: 'espectro_adulto_battery_v1',
  ACTIVE_TASK: 'espectro_adulto_active_task_v1',
  TRANSLATIONS: 'espectro_adulto_translations_v1',
} as const;

export const DEFAULT_COMMUNICATION_CARDS: CommunicationCard[] = [
  {
    id: 'default-1',
    text: 'Estou em sobrecarga sensorial. Preciso de silêncio por alguns minutos.',
    category: 'Sobrecarga',
    isDefault: true,
  },
  {
    id: 'default-2',
    text: 'Não consigo falar agora. Por favor, me escreva.',
    category: 'Comunicação',
    isDefault: true,
  },
  {
    id: 'default-3',
    text: 'Preciso sair deste ambiente para me regular. Volto assim que possível.',
    category: 'Pausa',
    isDefault: true,
  },
  {
    id: 'default-4',
    text: 'Estou ouvindo você, mas preciso de alguns segundos extras para processar e responder.',
    category: 'Processamento',
    isDefault: true,
  },
  {
    id: 'default-5',
    text: 'A iluminação ou o volume aqui está muito intenso para mim neste momento.',
    category: 'Ambiente',
    isDefault: true,
  },
];

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  const stored = window.localStorage.getItem(KEYS.THEME);
  if (stored === 'light' || stored === 'dark') {
    return stored;
  }
  return 'light';
}

export function saveTheme(theme: ThemeMode): void {
  try {
    window.localStorage.setItem(KEYS.THEME, theme);
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export function loadCommunicationCards(): CommunicationCard[] {
  if (typeof window === 'undefined') return DEFAULT_COMMUNICATION_CARDS;
  const parsed = safeParse<CommunicationCard[] | null>(
    window.localStorage.getItem(KEYS.CARDS),
    null
  );
  if (!parsed || !Array.isArray(parsed) || parsed.length === 0) {
    return DEFAULT_COMMUNICATION_CARDS;
  }
  return parsed;
}

export function saveCommunicationCards(cards: CommunicationCard[]): void {
  try {
    window.localStorage.setItem(KEYS.CARDS, JSON.stringify(cards));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadBatteryHistory(): BatteryCheckIn[] {
  if (typeof window === 'undefined') return [];
  const parsed = safeParse<BatteryCheckIn[]>(window.localStorage.getItem(KEYS.BATTERY), []);
  return Array.isArray(parsed) ? parsed : [];
}

export function saveBatteryHistory(entries: BatteryCheckIn[]): void {
  try {
    window.localStorage.setItem(KEYS.BATTERY, JSON.stringify(entries.slice(0, 60)));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadActiveTask(): ActiveTaskPlan | null {
  if (typeof window === 'undefined') return null;
  return safeParse<ActiveTaskPlan | null>(window.localStorage.getItem(KEYS.ACTIVE_TASK), null);
}

export function saveActiveTask(plan: ActiveTaskPlan | null): void {
  try {
    if (!plan) {
      window.localStorage.removeItem(KEYS.ACTIVE_TASK);
    } else {
      window.localStorage.setItem(KEYS.ACTIVE_TASK, JSON.stringify(plan));
    }
  } catch {
    // Ignore storage quota issues
  }
}

export function loadTranslations(): SavedTranslation[] {
  if (typeof window === 'undefined') return [];
  const parsed = safeParse<SavedTranslation[]>(
    window.localStorage.getItem(KEYS.TRANSLATIONS),
    []
  );
  return Array.isArray(parsed) ? parsed : [];
}

export function saveTranslations(items: SavedTranslation[]): void {
  try {
    window.localStorage.setItem(KEYS.TRANSLATIONS, JSON.stringify(items.slice(0, 8)));
  } catch {
    // Ignore storage quota issues
  }
}
