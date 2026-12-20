const DISPLAY_SETTINGS_KEY = 'iar_display_settings';

export interface DisplaySettings {
  cameraMovement: boolean;
}

const DEFAULT_DISPLAY_SETTINGS: DisplaySettings = {
  cameraMovement: true,
};

const listeners = new Set<(next: DisplaySettings) => void>();
let current: DisplaySettings = readStoredDisplaySettings();

function syncDocumentMotionAttribute(next: DisplaySettings): void {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.cameraMotion = next.cameraMovement ? 'on' : 'off';
  }
}

syncDocumentMotionAttribute(current);

function readStoredDisplaySettings(): DisplaySettings {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(DISPLAY_SETTINGS_KEY) : null;
    if (!raw) return { ...DEFAULT_DISPLAY_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<DisplaySettings>;
    return {
      cameraMovement: typeof parsed.cameraMovement === 'boolean' ? parsed.cameraMovement : true,
    };
  } catch {
    return { ...DEFAULT_DISPLAY_SETTINGS };
  }
}

function persist(next: DisplaySettings): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(DISPLAY_SETTINGS_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage errors in restricted environments.
  }
}

export function getDisplaySettings(): DisplaySettings {
  return current;
}

export function subscribeDisplaySettings(listener: (next: DisplaySettings) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function updateDisplaySettings(patch: Partial<DisplaySettings>): void {
  current = { ...current, ...patch };
  syncDocumentMotionAttribute(current);
  persist(current);
  listeners.forEach((fn) => fn(current));
}
