export type ImageMode = 'contain' | 'cover' | 'fill';

// Up to 0.6.6 the locally saved preference was a boolean.
export function imageMode(value: { mode?: ImageMode; fit?: boolean }): ImageMode {
  return value.mode ?? (value.fit ? 'contain' : 'cover');
}
