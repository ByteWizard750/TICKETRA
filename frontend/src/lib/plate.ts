export interface PlateParams {
  pitch: number;
  angle: number;
  cx: number;
  cy: number;
}

export function plateParams(code: string): PlateParams {
  const normalized = code.trim().toUpperCase();
  let h = 0x811c9dc5;
  for (let i = 0; i < normalized.length; i += 1) {
    h ^= normalized.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }

  return {
    pitch: 10 + (h % 9),
    angle: 30 + ((h >>> 8) % 31),
    cx: 20 + ((h >>> 16) % 61),
    cy: 20 + ((h >>> 24) % 61),
  };
}
