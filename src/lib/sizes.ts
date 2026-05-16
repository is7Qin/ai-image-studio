export type AspectId = '1:1' | '3:2' | '2:3' | '16:9' | '9:16' | '2:1';
export type ResolutionId = '1k' | '2k' | '4k';

export const ASPECTS: { id: AspectId; w: number; h: number }[] = [
  { id: '1:1', w: 1, h: 1 },
  { id: '3:2', w: 3, h: 2 },
  { id: '2:3', w: 2, h: 3 },
  { id: '16:9', w: 16, h: 9 },
  { id: '9:16', w: 9, h: 16 },
  { id: '2:1', w: 2, h: 1 },
];

export const RESOLUTIONS: { id: ResolutionId; long: number }[] = [
  { id: '1k', long: 1024 },
  { id: '2k', long: 2048 },
  { id: '4k', long: 3840 },
];

// Round to multiple of 16 — OpenAI gpt-image requirement
function roundTo(n: number, multiple = 16): number {
  return Math.max(multiple, Math.round(n / multiple) * multiple);
}

// gpt-image pixel budget: ~3840x2160 = 8,294,400 px
const MAX_PIXELS = 3840 * 2160;
const MAX_EDGE = 3840;

export function computeSize(aspect: AspectId, res: ResolutionId): string {
  const a = ASPECTS.find((x) => x.id === aspect)!;
  const r = RESOLUTIONS.find((x) => x.id === res)!;
  const ratio = a.w / a.h;

  let w: number;
  let h: number;
  if (ratio >= 1) {
    w = r.long;
    h = r.long / ratio;
  } else {
    h = r.long;
    w = r.long * ratio;
  }

  // Pixel budget — scale down keeping ratio if over
  if (w * h > MAX_PIXELS) {
    const scale = Math.sqrt(MAX_PIXELS / (w * h));
    w *= scale;
    h *= scale;
  }
  // Edge cap
  if (w > MAX_EDGE) {
    h = (h * MAX_EDGE) / w;
    w = MAX_EDGE;
  }
  if (h > MAX_EDGE) {
    w = (w * MAX_EDGE) / h;
    h = MAX_EDGE;
  }

  return `${roundTo(w)}x${roundTo(h)}`;
}

export function parseSize(size: string): { w: number; h: number } | null {
  const m = /^(\d+)x(\d+)$/.exec(size.trim());
  if (!m) return null;
  return { w: Number(m[1]), h: Number(m[2]) };
}
