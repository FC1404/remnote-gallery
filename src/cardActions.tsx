import React, { useState } from 'react';
import { Icon } from './icons';
import type { SettingsInfo } from './SettingsPanel';
import { MenuSelect, PreviewSizeForm, SizeOptions } from './PreviewSizeForm';
import type { PreviewSize } from './HoverPreview';
import type { Card } from './Gallery';
import { imageMode, ImageMode } from './imageMode';

export type MenuItem = {
  id: string;
  icon: React.ComponentProps<typeof Icon>['name'];
  label: string;
  choices?: MenuItem[];
  size?: SizeOptions;
  checked?: boolean;
  disabled?: boolean;
  danger?: boolean;
};
export type OpenOverflow = (panel: HTMLElement, items: MenuItem[], done: (id?: string, size?: PreviewSize | null) => void, settings?: SettingsInfo) => () => void;

// Only action labels and icons cross widget boundaries. The document and
// the actual operations stay with the gallery that owns the card.
export function imageChoices(mode?: ImageMode): MenuItem[] {
  return [
    { id: 'contain', icon: 'fit', label: 'Bild einpassen', checked: mode === 'contain' },
    { id: 'cover', icon: 'crop', label: 'Bild ausfüllen', checked: mode === 'cover' },
    { id: 'fill', icon: 'stretch', label: 'Bild dehnen', checked: mode === 'fill' },
  ];
}

export function menuItems({ cover }: Card, gallery: PreviewSize, override?: PreviewSize): MenuItem[] {
  return [
    { id: 'rename', icon: 'edit', label: 'Umbenennen' },
    { id: 'image', icon: 'image', label: 'Titelbild ändern' },
    { id: 'display', icon: 'fit', label: 'Bilddarstellung', disabled: !cover.src, choices: imageChoices(imageMode(cover)) },
    { id: 'hover-size', icon: 'size', label: 'Vorschaugröße', size: { gallery, override, tile: true } },
    { id: 'ask-delete', icon: 'trash', label: 'Dokument löschen', danger: true },
  ];
}

export function CardActions({ items, select }: { items: MenuItem[]; select: MenuSelect }) {
  const [showChoices, setShowChoices] = useState(false);
  const [size, setSize] = useState<SizeOptions>();
  if (size) return <PreviewSizeForm options={size} select={select} back={() => setSize(undefined)} />;
  const entries = showChoices ? items.find(item => item.choices)?.choices ?? items : items;
  return <>{entries.map(item => (
    <React.Fragment key={item.id}>
    {item.danger && <hr />}
    <button type="button" className={item.danger ? 'delete-document' : undefined}
      disabled={item.disabled} aria-pressed={item.checked}
      autoFocus={showChoices && item.checked}
      onClick={() => item.size ? setSize(item.size) : item.choices ? setShowChoices(true) : select(item.id)}>
      <Icon name={item.icon} />{item.label}
      {(item.choices || item.size || item.checked) && <span className="menu-mark">
        <Icon name={item.choices || item.size ? 'chevron' : 'check'} size={15} />
      </span>}
    </button>
    </React.Fragment>
  ))}</>;
}
