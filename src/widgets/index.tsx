import { AppEvents, declareIndexPlugin, ReactRNPlugin, WidgetLocation } from '@remnote/plugin-sdk';
import { sectionCode, documentCode } from '../documentCover';
import { menuWidth, settingsWidth } from '../overflow';
import { defaultGalleryTitle, initializeGalleryTitle, initializeGalleryView, registerGallerySettings } from '../galleryPreferences';
import { insertGalleryDividers } from '../galleryDividers';

const code = 'bildergalerie';

// Only the index widget may register CSS. Limit the rule to the matching Rem
// and only while a plugin frame is mounted next to the editable row.
function rowStyle(id: string, show: boolean, documentIds: string[]) {
  if (show) return '/* Native Zeile sichtbar */';
  const row = `[data-node-id]:has(.rn-editor__rem[data-rem-id="${CSS.escape(id)}"]):has(+ [data-plugin-node-id] iframe)`;
  const targets = [row];
  // The desktop editor mounts each Rem in a separate container. Match the editor
  // containing this widget, regardless of the order in which rows were mounted.
  if (documentIds.length) {
    const gallery = `[data-rem-container-id="${CSS.escape(id)}"]`;
    const docs = documentIds.map(doc => `[data-rem-container-id="${CSS.escape(doc)}"]`).join(',');
    const editor = `:has(> ${gallery} > [data-plugin-node-id] iframe)`;
    targets.push(`${editor} > [data-container-node-id]:is(${docs})`);
  }
  return `
    ${targets.join(',\n')} {
      height: 0 !important;
      min-height: 0 !important;
      max-height: 0 !important;
      margin-block: 0 !important;
      padding-block: 0 !important;
      overflow: hidden !important;
      visibility: hidden !important;
      pointer-events: none !important;
    }`;
}

async function activate(plugin: ReactRNPlugin) {
  plugin.event.addListener(AppEvents.MessageBroadcast, undefined, async ({ message }) => {
    if (message?.type !== 'gallery-row') return;
    const { id, showRow, documentIds = [] } = message;
    if (typeof id !== 'string' || !id || typeof showRow !== 'boolean') return;
    if (!Array.isArray(documentIds) || !documentIds.every(doc => typeof doc === 'string' && doc)) return;
    try {
      await plugin.app.registerCSS('gallery-row-' + id, rowStyle(id, showRow, documentIds));
    } catch {
      await plugin.app.toast('Die Galerie konnte die Sichtbarkeit der Dokumentenzeile nicht ändern.');
    }
  });
  // RichText is mounted by RemNote outside the iframe. Scope all host rules to our previews.
  await plugin.app.registerCSS('bildergalerie-bildrahmen', `
    iframe[src*="widgetName=bildvorschau"][src*="remnote-bildergalerie-lokal"],
    div:has(> iframe:only-child[src*="widgetName=bildvorschau"][src*="remnote-bildergalerie-lokal"]) {
      pointer-events: none !important;
    }
    .rn-bildergalerie-preview,
    .rn-bildergalerie-preview :has(img),
    .rn-bildergalerie-preview img {
      display: block !important;
      box-sizing: border-box !important;
      position: relative !important;
      inset: auto !important;
      transform: none !important;
      width: 100% !important;
      height: 100% !important;
      max-width: 100% !important;
      max-height: 100% !important;
      min-width: 0 !important;
      min-height: 0 !important;
      margin: 0 !important;
      padding: 0 !important;
      overflow: hidden !important;
      pointer-events: none !important;
    }
    div:has(> .rn-bildergalerie-preview:only-child),
    div:has(> div:only-child > .rn-bildergalerie-preview:only-child) {
      pointer-events: none !important;
    }
    .rn-bildergalerie-preview {
      border-radius: 9px 9px 0 0 !important;
      contain: paint;
    }
    /* RemNote may round the image and its own nested wrappers independently. */
    .rn-bildergalerie-preview :has(img),
    .rn-bildergalerie-preview img {
      border-radius: inherit !important;
    }
    .rn-bildergalerie-preview.rn-bildergalerie-menu {
      /* Leave the iframe's three-dot button accessible above the native image. */
      clip-path: polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0,
        calc(100% - 29px) 6px, calc(100% - 12px) 6px, calc(100% - 8px) 8px,
        calc(100% - 6px) 12px, calc(100% - 6px) 26px, calc(100% - 8px) 30px,
        calc(100% - 12px) 32px, calc(100% - 29px) 32px, calc(100% - 33px) 30px,
        calc(100% - 35px) 26px, calc(100% - 35px) 12px, calc(100% - 33px) 8px,
        calc(100% - 29px) 6px);
    }
    .rn-bildergalerie-preview img { object-fit: cover !important; object-position: center !important; }
    .rn-bildergalerie-preview.rn-bildergalerie-rounded { border-radius: 9px !important; }
    .rn-bildergalerie-preview.rn-bildergalerie-contain img { object-fit: contain !important; }
    .rn-bildergalerie-preview.rn-bildergalerie-fill img { object-fit: fill !important; }
  `).catch(() => undefined);
  await plugin.app.registerPowerup({
    code,
    name: 'Bildergalerie',
    description: 'Zeigt direkte Unterdokumente als Kacheln an.',
    options: { properties: [] },
  });
  await plugin.app.registerPowerup({
    code: documentCode,
    name: 'Galeriedokument',
    description: 'Kennzeichnet das zum Löschen bestätigte Galeriedokument.',
    options: { properties: [] },
  });
  await plugin.app.registerPowerup({
    code: sectionCode,
    name: 'Galeriebild',
    description: 'Erkennt vorhandene Bildabschnitte aus älteren Galerie-Versionen.',
    options: { properties: [] },
  });
  await plugin.app.registerWidget('bildvorschau', WidgetLocation.FloatingWidget, {
    dimensions: { width: 'auto', height: 'auto' },
  });
  await plugin.app.registerWidget('kachelmenue', WidgetLocation.FloatingWidget, {
    dimensions: { width: menuWidth, height: 'auto' },
  });
  await plugin.app.registerWidget('galeriemenue', WidgetLocation.FloatingWidget, {
    dimensions: { width: settingsWidth, height: 'auto' },
  });
  await plugin.app.registerWidget('galerie', WidgetLocation.UnderRemEditor, {
    powerupFilter: code,
    dimensions: { height: 'auto', width: '100%' },
  });
  await registerGallerySettings(plugin);
  await plugin.app.registerCommand({
    id: 'galerie-einfuegen',
    name: 'Galerie einfügen',
    keywords: 'Galerie gallery bilder dokumente',
    quickCode: 'galerie',
    description: 'Zeigt eine Bildergalerie unter der aktuellen Zeile.',
    action: async () => {
      try {
        const rem = await plugin.focus.getFocusedRem();
        if (!rem) return plugin.app.toast('Setze den Cursor in eine Zeile und wähle /Galerie.');
        const exists = await rem.hasPowerup(code);
        const name = exists ? defaultGalleryTitle : await initializeGalleryTitle(plugin, rem._id);
        // Keep existing text, references and formatting intact.
        if (!rem.text?.some((part) => typeof part !== 'string' || part.trim().length > 0))
          await rem.setText([name]);
        if (!exists) {
          const view = await initializeGalleryView(plugin, rem._id);
          await rem.addPowerup(code);
          await insertGalleryDividers(plugin, rem._id, view);
        }
      } catch {
        await plugin.app.toast(
          'Die Galerie konnte nicht eingefügt werden. Bitte prüfe die Schreibrechte für diese Zeile.',
        );
      }
    },
  });
}
declareIndexPlugin(activate, async () => {});
