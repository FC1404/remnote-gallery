import React, { useLayoutEffect, useRef, useState } from 'react';
import { MenuSelect, PreviewSizeForm } from './PreviewSizeForm';
import { Icon } from './icons';
import { CardActions, imageChoices } from './cardActions';
import { GalleryView, tilePresets, tileSizes } from './galleryPreferences';
import type { ImageMode } from './imageMode';

export type SettingsInfo = {
  view: Omit<GalleryView, 'hoverOverrides'>;
  commonMode?: ImageMode;
  name: string;
  rowName?: string;
  count: number;
};

export function SettingsPanel({ info, select }: { info: SettingsInfo; select: MenuSelect }) {
  const { view, commonMode } = info;
  const [section, setSection] = useState<'main' | 'tiles' | 'images' | 'preview'>('main');
  const [deleteOption, setDeleteOption] = useState<{ top: number; bottom: number } | null>(null);
  const [clearance, setClearance] = useState(0);
  const confirmButton = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (!deleteOption || !confirmButton.current) return;
    const button = confirmButton.current.getBoundingClientRect();
    // Only add spacing if the compact confirmation would overlap the previously
    // clicked delete option, preventing a rapid second click from deleting it.
    if (button.top < deleteOption.bottom && button.bottom > deleteOption.top)
      setClearance(Math.ceil(deleteOption.bottom - button.top) + 4);
  }, [deleteOption]);
  if (deleteOption) return (
    <div className="delete-panel" role="alertdialog"
      aria-labelledby="delete-title" aria-describedby="delete-description">
      <h3 id="delete-title">Galerie löschen?</h3>
      <div id="delete-description">
        <p className="delete-summary">
          <strong>{info.name}</strong> · {info.count === 1 ?
            '1 Dokument' : info.count + ' Dokumente'}
        </p>
        <p>
          {info.rowName === undefined ? 'Die lokale Beispielgalerie' :
            'Die gesamte RemNote-Zeile' + (info.rowName ? ' „' + info.rowName + '“' : '')}
          {' '}wird mit allen untergeordneten Dokumenten, Notizen und Bildern gelöscht.
        </p>
      </div>
      <div className="actions" style={clearance ? { marginTop: clearance } : undefined}>
        <button type="button" autoFocus onClick={() => select('cancel')}>Abbrechen</button>
        <button type="button" ref={confirmButton} className="confirm-delete" onClick={() => select('delete-gallery')}>Löschen</button>
      </div>
    </div>
  );
  return (
    <div className="menu settings-menu" role="group" aria-label="Galerieeinstellungen">
      {section === 'preview' ? <PreviewSizeForm options={{gallery: view.hoverSize, initial: view.initialHoverSize}} select={select} back={() => setSection('main')} />
      : section === 'tiles' ? <>
        <button type="button" className="tile-back" onClick={() => setSection('main')}>
          <Icon name="back" />Kachelgröße
        </button>
        <hr />
        {tileSizes.map((size, index) => (
          <button type="button" key={size} aria-pressed={view.tileSize === size} onClick={() => select(size)}>
            <span className="tile-glyph" aria-hidden="true"><i style={{width: 9 + index * 3}} /></span>
            {tilePresets[size].label}
            {view.tileSize === size && <span className="menu-mark"><Icon name="check" /></span>}
          </button>
        ))}
      </> : section === 'images' ? <>
        <div className="mode-heading">Bilddarstellung für alle Kacheln</div>
        <CardActions items={imageChoices(commonMode)} select={select} />
      </> : <>
      <button type="button" onClick={() => select('showRow')}>
        <Icon name="row" />
        {view.showRow ? 'Dokumentenzeile ausblenden' : 'Dokumentenzeile einblenden'}
      </button>
      <button type="button" onClick={() => select('showTitles')}>
        <Icon name="type" />
        {view.showTitles ? 'Dokumententitel ausblenden' : 'Dokumententitel einblenden'}
      </button>
      <button type="button" aria-label="Kachelgröße" onClick={() => setSection('tiles')}>
        <Icon name="tiles" />Kachelgröße
        <span className="menu-mark tile-current">{tilePresets[view.tileSize].label}<Icon name="chevron" size={15} /></span>
      </button>
      <button type="button" onClick={() => setSection('images')}>
        <Icon name="fit" />Bilddarstellung
        <span className="menu-mark"><Icon name="chevron" size={15} /></span>
      </button>
      <button type="button" onClick={() => select('hoverPreview')}>
        <Icon name="zoom" />
        {view.hoverPreview ? 'Bildvorschau bei Hover deaktivieren' : 'Bildvorschau bei Hover aktivieren'}
      </button>
      <button type="button" onClick={() => setSection('preview')}>
        <Icon name="size" />Vorschaugröße
        <span className="menu-mark"><Icon name="chevron" size={15} /></span>
      </button>
      <hr />
      <button type="button" onClick={() => select('tilesHidden')}>
        <Icon name={view.tilesHidden ? 'eye' : 'eyeOff'} />
        {view.tilesHidden ? 'Galerie einblenden' : 'Galerie ausblenden'}
      </button>
      <button type="button" onClick={() => select('locked')}>
        <Icon name={view.locked ? 'unlock' : 'lock'} />
        {view.locked ? 'Galerie entsperren' : 'Galerie sperren'}
      </button>
      <button type="button" className="delete-gallery" onClick={event => {
        const { top, bottom } = event.currentTarget.getBoundingClientRect();
        setDeleteOption({ top, bottom });
      }}>
        <Icon name="trash" />Galerie löschen
      </button>
      </>}
    </div>
  );
}
