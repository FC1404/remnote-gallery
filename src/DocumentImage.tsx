import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { RichText, usePlugin } from '@remnote/plugin-sdk';
import type { RichTextImageInterface } from '@remnote/plugin-sdk';
import type { Cover } from './Gallery';
import { Icon } from './icons';
import { imageMode } from './imageMode';

type Props = { cover: Cover; overlayOpen: boolean; rounded: boolean };
type Resolution = { kind: 'resolve' | 'native' } | { kind: 'image'; url: string };

function usableURL(url: string) {
  return /^(https?:\/\/|blob:|data:image\/)/i.test(url);
}

// Keep the identity of the media. Document dimensions and zoom belong to the editor.
function token(cover: Cover): RichTextImageInterface {
  return { i: 'i', url: cover.src!, imgId: cover.documentImage?.imgId };
}

export function DocumentImage({ cover, overlayOpen, rounded }: Props) {
  const plugin = usePlugin();
  const [resolution, setResolution] = useState<Resolution>(() =>
    usableURL(cover.src!) ? { kind: 'image', url: cover.src! } : { kind: 'resolve' }
  );
  useEffect(() => {
    if (resolution.kind !== 'resolve') return;
    let active = true;
    async function resolve() {
      try {
        // RemNote may turn a private media reference into a browser-readable URL.
        // Parse in an inert template. Never insert the returned HTML in the page.
        const html = await plugin.richText.toHTML([token(cover)]);
        if (!active) return;
        const template = document.createElement('template');
        template.innerHTML = html || '';
        const url = template.content.querySelector('img')?.getAttribute('src')?.trim();
        if (url && url !== cover.src && usableURL(url)) {
          setResolution({ kind: 'image', url });
          return;
        }
      } catch {
        // Some local images can only be rendered inside RemNote.
      }
      if (active) setResolution({ kind: 'native' });
    }
    void resolve();
    return () => { active = false; };
  }, [resolution.kind, cover.src, cover.documentImage?.imgId, plugin]);

  if (resolution.kind === 'image') {
    return <img key={resolution.url} src={resolution.url} alt="" draggable={false}
      referrerPolicy="no-referrer" style={{ objectFit: imageMode(cover) }}
      onError={() => setResolution({ kind: resolution.url === cover.src ? 'resolve' : 'native' })} />;
  }
  if (resolution.kind === 'resolve' || overlayOpen) return <Icon name="image" size={32} />;
  return <NativePreview cover={cover} rounded={rounded} />;
}

function NativePreview({ cover, rounded }: { cover: Cover; rounded: boolean }) {
  const frame = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [cutout, setCutout] = useState(false);
  useLayoutEffect(() => {
    // Native previews render over the iframe. Only cut out the part of the
    // image behind the menu button when that button is actually visible.
    const tile = frame.current?.closest('.tile');
    const button = tile?.querySelector('.more');
    if (!tile || !button) return;
    const pointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const sync = () => setCutout(getComputedStyle(button).opacity !== '0');
    sync();
    tile.addEventListener('mouseenter', sync);
    tile.addEventListener('mouseleave', sync);
    button.addEventListener('focus', sync);
    button.addEventListener('blur', sync);
    pointer.addEventListener('change', sync);
    return () => {
      tile.removeEventListener('mouseenter', sync);
      tile.removeEventListener('mouseleave', sync);
      button.removeEventListener('focus', sync);
      button.removeEventListener('blur', sync);
      pointer.removeEventListener('change', sync);
    };
  }, []);
  useLayoutEffect(() => {
    const box = frame.current!;
    const update = () => {
      const { width, height } = box.getBoundingClientRect();
      const w = Math.floor(width), h = Math.floor(height);
      setSize(old => old.width === w && old.height === h ? old : { width: w, height: h });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);
  const { width, height } = size;
  return (
    <span ref={frame} className="gallery-native">
      {width > 0 && height > 0 && (
        <RichText
          className={'rn-bildergalerie-preview rn-bildergalerie-' + imageMode(cover) +
            (cutout ? ' rn-bildergalerie-menu' : '') +
            (rounded ? ' rn-bildergalerie-rounded' : '')}
          text={[{ ...token(cover), width, height, percent: 100 as const }]}
          width={width} height={height} maxWidth={width} maxHeight={height}
        />
      )}
    </span>
  );
}
