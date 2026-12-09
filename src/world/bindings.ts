export interface Bindings {
  forward: string;
  back: string;
  strafeLeft: string;
  strafeRight: string;
  strafeLeftAlt: string;
  strafeRightAlt: string;
  jump: string;
  sprint: string;
  dodge: string;
  interact: string;
  talk: string;
  target: string;
  chat: string;
  map: string;
  sheet: string;
  talents: string;
  talentsAlt: string;
  log: string;
  bags: string;
  menu: string;
  action: string[];
}

export interface ControlSettings {
  bindings: Bindings;
  sensitivity: number;
  invertY: boolean;
  distance: number;
  strafeDefault: boolean;
  mouseLook: boolean;
}

export const DEFAULT_BINDINGS: Bindings = {
  forward: "KeyW",
  back: "KeyS",
  strafeLeft: "KeyA",
  strafeRight: "KeyD",
  strafeLeftAlt: "KeyQ",
  strafeRightAlt: "KeyE",
  jump: "Space",
  sprint: "ShiftLeft",
  dodge: "KeyV",
  interact: "KeyF",
  talk: "KeyF",
  target: "Tab",
  chat: "Enter",
  map: "KeyM",
  sheet: "KeyC",
  talents: "KeyN",
  talentsAlt: "KeyT",
  log: "KeyL",
  bags: "KeyB",
  menu: "Escape",
  action: ["Digit1", "Digit2", "Digit3", "Digit4", "Digit5", "Digit6", "Digit7", "Digit8", "Digit9"],
};

export const DEFAULT_SETTINGS: ControlSettings = {
  bindings: DEFAULT_BINDINGS,
  sensitivity: 0.0022,
  invertY: false,
  distance: 8,
  strafeDefault: false,
  mouseLook: false,
};

const KEY = "scholars-realm-controls-v2";

export function loadSettings(username?: string | null): ControlSettings {
  try {
    const raw = localStorage.getItem(username ? `${KEY}:${username}` : KEY);
    if (!raw) return structuredClone(DEFAULT_SETTINGS);
    const parsed = JSON.parse(raw) as Partial<ControlSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      bindings: { ...DEFAULT_BINDINGS, ...parsed.bindings, action: parsed.bindings?.action?.length === 9 ? parsed.bindings.action : DEFAULT_BINDINGS.action },
    };
  } catch {
    return structuredClone(DEFAULT_SETTINGS);
  }
}

export function saveSettings(settings: ControlSettings, username?: string | null, token?: string | null) {
  localStorage.setItem(username ? `${KEY}:${username}` : KEY, JSON.stringify(settings));
  if (token) {
    void fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ settings }),
      keepalive: true,
    });
  }
}

export function labelFor(code: string): string {
  if (code === "Space") return "Space";
  if (code === "ShiftLeft" || code === "ShiftRight") return "Shift";
  if (code === "Escape") return "Esc";
  if (code === "Enter") return "Enter";
  if (code === "Tab") return "Tab";
  if (code.startsWith("Key")) return code.slice(3);
  if (code.startsWith("Digit")) return code.slice(5);
  if (code === "Slash") return "/";
  if (code === "NumLock") return "Num Lock";
  return code;
}
