import type { ReactRNPlugin } from '@remnote/plugin-sdk';
import type { PreviewSize } from './HoverPreview';
import { isImageMode, ImageMode } from './imageMode';

export const viewKey = (id: string) => 'gallery-display-v1-' + id;
export const titleKey = (id: string) => 'gallery-title-v1-' + id;
export const defaultGalleryTitle = 'Galerie';
export const defaultSize: PreviewSize = { width: 600, height: 400 };
export const tileSizes = ['small', 'medium', 'large'] as const;
export type TileSize = typeof tileSizes[number];
export const tilePresets = {
  small: { label: 'Klein', width: 160, height: 128 },
  medium: { label: 'Mittel', width: 208, height: 154 },
  large: { label: 'Groß', width: 320, height: 218 },
};
export const isTileSize = (value: unknown): value is TileSize =>
  tileSizes.some(size => size === value);
const tileSetting = (size: TileSize, axis: 'width' | 'height') => 'gallery-tile-' + size + '-' + axis;
export type GalleryView = {
  tileSize: TileSize;
  showRow: boolean;
  showTitles: boolean;
  tilesHidden: boolean;
  locked: boolean;
  hoverPreview: boolean;
  dividerAbove: boolean;
  dividerBelow: boolean;
  hoverSize: PreviewSize;
  initialHoverSize?: PreviewSize;
  initialImageMode?: ImageMode;
  hoverOverrides?: Record<string, PreviewSize>;
};
export const defaultView: GalleryView = {
  tileSize: 'medium', showRow: false, showTitles: true, tilesHidden: false, locked: false, hoverPreview: true,
  dividerAbove: false, dividerBelow: false, hoverSize: defaultSize,
};

const widthId = 'gallery-preview-width';
const heightId = 'gallery-preview-height';
const defaultTileId = 'gallery-default-tile-size';
const defaultTitleId = 'gallery-default-title';
const defaultImageModeId = 'gallery-default-image-mode';
const defaultViewSettings = [
  { key: 'showRow', id: 'gallery-default-show-row', title: 'Dokumentenzeile für neue Galerien einblenden',
    description: 'Zeigt die ursprüngliche RemNote-Zeile an.' },
  { key: 'showTitles', id: 'gallery-default-show-titles', title: 'Dokumententitel für neue Galerien einblenden',
    description: 'Zeigt den Dokumententitel unter dem Bild an.' },
  { key: 'hoverPreview', id: 'gallery-default-hover-preview', title: 'Hover-Vorschau für neue Galerien aktivieren',
    description: 'Zeigt beim Überfahren einer Kachel die vergrößerte Bildvorschau.' },
  { key: 'tilesHidden', id: 'gallery-default-tiles-hidden', title: 'Neue Galerien ausgeblendet erstellen',
    description: 'Die Kacheln bleiben zunächst ausgeblendet.' },
  { key: 'locked', id: 'gallery-default-locked', title: 'Neue Galerien gesperrt erstellen',
    description: 'Sperrt zunächst Titel und Kachelsortierung.' },
  { key: 'dividerAbove', id: 'gallery-default-divider-above', title: 'Trennlinie oberhalb neuer Galerien',
    description: 'Fügt beim Erstellen eine RemNote-Trennlinie oberhalb der Galerie ein.' },
  { key: 'dividerBelow', id: 'gallery-default-divider-below', title: 'Trennlinie unterhalb neuer Galerien',
    description: 'Fügt beim Erstellen eine RemNote-Trennlinie unterhalb der Galerie ein.' },
] as const;

// RemNote uses each setting's title as its row's data-cy attribute. Scope the
// layout to these exact titles so other plugins and built-in controls stay intact.
function gallerySettingsCSS(titles: string[]) {
  const rows = titles.map(title => `[data-cy="${CSS.escape(title)}"]`).join(',');
  const row = `.rn-settings__setting:is(${rows}) > div:has(> .settings-page__text)`;
  return `
    ${row} {
      display: grid !important;
      grid-template-columns: minmax(0, 1fr) min(148px, 48%) !important;
      align-items: center !important;
      width: 100% !important;
      min-width: 0 !important;
      column-gap: 12px !important;
    }
    ${row} > .settings-page__text {
      min-width: 0 !important;
      overflow-wrap: anywhere;
    }
    ${row} > .settings-page__text + * {
      min-width: 0 !important;
      justify-self: end !important;
      max-width: 100% !important;
      margin-inline: 0 !important;
    }
    ${row} > .settings-page__text + span {
      justify-content: flex-end !important;
    }
    ${row} input[type="text"],
    ${row} > .rn-number-input,
    ${row} > .rn-number-input > :has(input[type="number"]) {
      box-sizing: border-box !important;
      width: 100% !important;
      min-width: 0 !important;
      max-width: 100% !important;
    }`;
}

export async function registerGallerySettings(plugin: ReactRNPlugin) {
  const galleryTitle = 'Standard-Galerietitel';
  const tileTitle = 'Kachelgröße für neue Galerien';
  const titles = [galleryTitle, tileTitle];
  await plugin.settings.registerStringSetting({
    id: defaultTitleId,
    title: galleryTitle,
    description: 'Titel für neu eingefügte Galerien. Bestehende Galerien behalten ihren Titel.',
    defaultValue: defaultGalleryTitle,
  });
  await plugin.settings.registerDropdownSetting({
    id: defaultTileId, title: tileTitle,
    description: 'Bestehende Galerien behalten ihre Auswahl.',
    defaultValue: defaultView.tileSize,
    options: tileSizes.map(size => ({ key: size, label: tilePresets[size].label, value: size })),
  });
  for (const { key, ...setting } of defaultViewSettings) {
    titles.push(setting.title);
    await plugin.settings.registerBooleanSetting({ ...setting, defaultValue: defaultView[key] });
  }
  const imageTitle = 'Bilddarstellung für neue Galerien';
  titles.push(imageTitle);
  await plugin.settings.registerDropdownSetting({
    id: defaultImageModeId,
    title: imageTitle,
    description: 'Startwert für die Bilddarstellung neuer Galerien.',
    defaultValue: 'cover',
    options: [
      { key: 'contain', label: 'Einpassen', value: 'contain' },
      { key: 'cover', label: 'Ausfüllen', value: 'cover' },
      { key: 'fill', label: 'Dehnen', value: 'fill' },
    ],
  });
  const numberSetting = (setting: { id: string; title: string; description: string; defaultValue: number }) => {
    titles.push(setting.title);
    return plugin.settings.registerNumberSetting(setting);
  };
  for (const size of tileSizes) {
    const preset = tilePresets[size];
    const title = 'Kacheln „' + preset.label + '“';
    await numberSetting({
      id: tileSetting(size, 'width'), title: title + ' – Breite (px)',
      defaultValue: preset.width,
      description: 'Feste Kachelbreite, mindestens 96 px.',
    });
    await numberSetting({
      id: tileSetting(size, 'height'), title: title + ' – Höhe (px)',
      defaultValue: preset.height,
      description: 'Mit Titelzeile, mindestens 80 px.',
    });
  }
  const description = 'Für neue Galerien, mindestens 1 px.';
  await numberSetting({
    id: widthId, title: 'Maximale Breite der Hover-Vorschau (px)',
    description, defaultValue: defaultSize.width,
  });
  await numberSetting({
    id: heightId, title: 'Maximale Höhe der Hover-Vorschau (px)',
    description, defaultValue: defaultSize.height,
  });
  await plugin.app.registerCSS('bildergalerie-einstellungen', gallerySettingsCSS(titles))
    .catch(() => undefined);
}

type SettingsReader = Pick<ReactRNPlugin, 'settings'>;
async function readPixels(plugin: SettingsReader, id: string, fallback: number, min = 1) {
  const value = await plugin.settings.getSetting<unknown>(id).catch(() => undefined);
  const pixels = typeof value === 'string' ? Number(value) : value;
  return typeof pixels === 'number' && Number.isSafeInteger(pixels) && pixels >= min ? pixels : fallback;
}

// Read the live settings inside the gallery tracker. Only the name of the preset
// is saved on a gallery, so edits to a preset apply to existing galleries too.
export async function readTileDimensions(plugin: SettingsReader, size: TileSize) {
  const preset = tilePresets[size];
  const [width, height] = await Promise.all([
    readPixels(plugin, tileSetting(size, 'width'), preset.width, 96),
    readPixels(plugin, tileSetting(size, 'height'), preset.height, 80),
  ]);
  return { width, height };
}

export async function initializeGalleryTitle(plugin: ReactRNPlugin, remId: string) {
  const key = titleKey(remId);
  const savedTitle = await plugin.storage.getSynced<unknown>(key);
  if (typeof savedTitle === 'string' && savedTitle.trim()) return savedTitle.trim();
  const setting = await plugin.settings.getSetting<unknown>(defaultTitleId).catch(() => undefined);
  const name = (typeof setting === 'string' && setting.trim()) || defaultGalleryTitle;
  await plugin.storage.setSynced(key, name);
  return name;
}

export async function initializeGalleryView(plugin: ReactRNPlugin, remId: string) {
  const key = viewKey(remId);
  const saved = await plugin.storage.getSynced<GalleryView>(key);
  if (saved) return { ...defaultView, ...saved };
  const [width, height, selectedSize, selectedImageMode, ...selectedViewSettings] = await Promise.all([
    readPixels(plugin, widthId, defaultSize.width), readPixels(plugin, heightId, defaultSize.height),
    plugin.settings.getSetting<unknown>(defaultTileId).catch(() => undefined),
    plugin.settings.getSetting<unknown>(defaultImageModeId).catch(() => undefined),
    ...defaultViewSettings.map(setting => plugin.settings.getSetting<unknown>(setting.id).catch(() => undefined)),
  ]);
  // Capture the defaults once before mounting the widget. Later plugin setting
  // changes must not change the gallery, including its preview reset size.
  const hoverSize = { width, height };
  const tileSize = isTileSize(selectedSize) ? selectedSize : defaultView.tileSize;
  const view: GalleryView = { ...defaultView, tileSize, hoverSize, initialHoverSize: hoverSize };
  for (const [index, setting] of defaultViewSettings.entries()) {
    const value = selectedViewSettings[index];
    if (typeof value === 'boolean') view[setting.key] = value;
  }
  view.initialImageMode = isImageMode(selectedImageMode) ? selectedImageMode : 'cover';
  await plugin.storage.setSynced(key, view);
  return view;
}
