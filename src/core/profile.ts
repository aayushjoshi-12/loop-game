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
}

export const defaultProfile = (): Profile => ({
  version: PROFILE_VERSION,
  palette: 'classic',
  trail: false,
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
    };
  } catch {
    return base;
  }
}
