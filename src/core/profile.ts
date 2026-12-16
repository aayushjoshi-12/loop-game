/** Player settings kept apart from progress: age answer and cosmetic choices. */
export const PROFILE_VERSION = 1;

/** Below this age the game runs in child-safe mode (no analytics, and later no ad IDs). */
export const CHILD_SAFE_UNDER = 16;

export interface Profile {
  readonly version: typeof PROFILE_VERSION;
  /** Answer to the neutral first-launch age question. Undefined until answered. */
  readonly birthYear?: number;
  readonly palette: string;
  readonly trail: boolean;
  /** Sound effects on. */
  readonly sound: boolean;
  /** Soundtrack on. */
  readonly music: boolean;
  /** Story screens and element cards already shown (ids like 'intro', 'card:box'). */
  readonly seen: readonly string[];
}

export const defaultProfile = (): Profile => ({
  version: PROFILE_VERSION,
  palette: 'classic',
  trail: false,
  sound: true,
  music: true,
  seen: [],
});

/**
 * Child-safe unless the player is certainly at least CHILD_SAFE_UNDER years old. With only a
 * birth year we assume the birthday has not happened yet this year (the conservative choice).
 */
export function isChildSafe(birthYear: number | undefined, currentYear: number): boolean {
  if (birthYear === undefined) return true;
  return currentYear - birthYear - 1 < CHILD_SAFE_UNDER;
}

export function parseProfile(raw: string | null): Profile {
  const base = defaultProfile();
  if (!raw) return base;
  try {
    const d = JSON.parse(raw) as Record<string, unknown>;
    if (d['version'] !== PROFILE_VERSION) return base;
    const by = d['birthYear'];
    return {
      version: PROFILE_VERSION,
      ...(Number.isInteger(by) && (by as number) > 1900 ? { birthYear: by as number } : {}),
      palette: typeof d['palette'] === 'string' ? d['palette'] : base.palette,
      trail: d['trail'] === true,
      sound: d['sound'] !== false,
      music: d['music'] !== false,
      seen: Array.isArray(d['seen'])
        ? (d['seen'] as unknown[]).filter((x): x is string => typeof x === 'string')
        : [],
    };
  } catch {
    return base;
  }
}

/** Mark a story screen or card as seen (idempotent). */
export function withSeen(p: Profile, id: string): Profile {
  return p.seen.includes(id) ? p : { ...p, seen: [...p.seen, id] };
}
