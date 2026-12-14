import React, { useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';

export type HoverTarget = { size: PreviewSize; id: string; src: string; button: HTMLButtonElement; screenOffset: number };
export type OpenPreview = (target: HoverTarget, fallback: () => void) => () => void;
export type PreviewBox = { left: number; top: number; width: number; height: number };
export type PreviewSize = Pick<PreviewBox, 'width' | 'height'>;

export const defaultSize: PreviewSize = { width: 600, height: 400 };
export function validSize(size: unknown): size is PreviewSize {
  if (!size || typeof size !== 'object') return false;
  const { width, height } = size as PreviewSize;
  return Number.isSafeInteger(width) && width > 0 && Number.isSafeInteger(height) && height > 0;
}

// Prefer the roomier side. Above or below works better for a single narrow column.
export function previewBox(target: HoverTarget, frame?: DOMRect): PreviewBox {
  const limit = validSize(target.size) ? target.size : defaultSize;
  const tile = target.button.getBoundingClientRect();
  const img = target.button.querySelector('img');
  // Native RemNote images expose no intrinsic size in this frame. Use the
  // requested box as the frame and let the native renderer contain the image.
  const ratio = img?.naturalWidth && img.naturalHeight
    ? img.naturalWidth / img.naturalHeight : limit.width / limit.height;
  const left = (frame?.left ?? 0) + tile.left;
  const top = (frame?.top ?? 0) + tile.top;
  const right = left + tile.width;
  const bottom = top + tile.height;
  // The host frame bounds give a safe right edge even inside a split pane.
  const vw = frame ? frame.right : innerWidth;
  const vh = frame ? Math.max(top + 50, outerHeight - Math.max(0, target.screenOffset - frame.top)) : innerHeight;
  const gap = 12, margin = 10;
  const fit = (w: number, h: number) => {
    const width = Math.min(limit.width, Math.floor(w), ratio * Math.min(limit.height, Math.floor(h)));
    return { width: Math.max(1, Math.round(width)), height: Math.max(1, Math.round(width / ratio)) };
  };
  const horizontal = fit(Math.max(left, vw - right) - gap - margin, vh - 2 * margin);
  const vertical = fit(vw - 2 * margin, Math.max(top, vh - bottom) - gap - margin);
  const side = horizontal.width >= vertical.width * 0.8;
  const { width, height } = side ? horizontal : vertical;
  const x = side ? (vw - right >= left ? right + gap : left - gap - width)
    : left + (tile.width - width) / 2;
  const y = side ? top + (tile.height - height) / 2
    : (vh - bottom >= top ? bottom + gap : top - gap - height);
  const clamp = (n: number, limit: number) => Math.round(Math.max(margin, Math.min(n, limit - margin)));
  return { left: clamp(x, vw - width), top: clamp(y, vh - height), width, height };
}

export function PreviewImage({ size, children }: { size: PreviewSize; children: React.ReactNode }) {
  return <div className="hover-image" aria-hidden="true" style={{width:size.width, height:size.height}}>
    {children}
  </div>;
}

export function HoverPreview({ target, openPreview, dismiss }: {
  target: HoverTarget;
  openPreview?: OpenPreview;
  dismiss: (value: null) => void;
}) {
  const [box, setBox] = useState<PreviewBox>();
  useLayoutEffect(() => {
    setBox(undefined);
    let close: (() => void) | undefined;
    const hide = () => dismiss(null);
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') hide(); };
    const local = () => setBox(previewBox(target));
    const timer = window.setTimeout(() => {
      if (!target.button.isConnected || !target.button.matches(':hover')) return;
      if (openPreview) close = openPreview(target, local);
      else local();
    }, 500);
    window.addEventListener('keydown', key);
    // A RemNote floating widget can itself receive focus on opening.
    if (!openPreview) window.addEventListener('blur', hide);
    window.addEventListener('resize', hide);
    window.addEventListener('scroll', hide, true);
    document.addEventListener('visibilitychange', hide);
    return () => {
      window.clearTimeout(timer);
      close?.();
      window.removeEventListener('keydown', key);
      window.removeEventListener('blur', hide);
      window.removeEventListener('resize', hide);
      window.removeEventListener('scroll', hide, true);
      document.removeEventListener('visibilitychange', hide);
    };
  }, [target, openPreview, dismiss]);
  if (!box) return null;
  const src = target.button.querySelector('img')?.src;
  if (!src) return null;
  return createPortal(
    <div className="hover-local" style={{ left: box.left, top: box.top }}>
      <PreviewImage size={box}><img alt="" src={src} referrerPolicy="no-referrer" /></PreviewImage>
    </div>, document.body);
}
