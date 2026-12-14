/**
 * Device pixel ratio the canvas renders at. Capped at 2: sharper than 1 on phones, without the
 * fill-rate cost of 3x screens. All fixed pixel sizes in render/scenes are multiplied by this.
 */
export const DPR: number =
  typeof window === 'undefined' ? 1 : Math.min(2, Math.max(1, window.devicePixelRatio || 1));
