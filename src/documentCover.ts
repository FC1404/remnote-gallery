import type { PluginRem, RichTextImageInterface, RNPlugin } from '@remnote/plugin-sdk';
import type { Cover } from './Gallery';
import { imageMode, ImageMode } from './imageMode';

export const sectionCode = 'galeriebild';
export const documentCode = 'bildergalerie-dokument';
const label = 'Titelbild';
const oldKey = (id: string) => 'cover-v1-' + id;
const prefsKey = (id: string) => 'gallery-view-v2-' + id;
const recoveryKey = (id: string) => 'gallery-recovery-v2-' + id;
type View = {
  mode?: ImageMode;
  fit?: boolean;
  sectionId?: string;
  migrated?: boolean;
  hiddenId?: string;
  recovery?: boolean;
  emptyRowId?: string;
};
type Source = { section?: PluginRem; row?: PluginRem; image?: RichTextImageInterface };

function firstImage(rows: PluginRem[]): Source {
  for (const row of rows) {
    for (const part of row.text || []) {
      if (typeof part !== 'string' && part.i === 'i' && part.url) return { row, image: part };
    }
  }
  return {};
}

async function source(doc: PluginRem, knownId?: string): Promise<Source> {
  const rows = await doc.getChildrenRem();
  const direct = firstImage(rows);
  if (direct.image) return direct;
  // Read old sections only as a fallback. New images go directly on the document.
  for (const section of rows) {
    if (section._id !== knownId && section.text?.[0] !== label) continue;
    if (await section.hasPowerup(sectionCode)) {
      const old = firstImage(await section.getChildrenRem());
      if (old.image) return { section, ...old };
    }
  }
  return {};
}

export async function readCover(api: RNPlugin, doc: PluginRem): Promise<Cover> {
  const prefs = (await api.storage.getLocal<View>(prefsKey(doc._id))) || {};
  const { section, row, image } = await source(doc, prefs.sectionId);
  if (row && image) {
    if (prefs.hiddenId === row._id) return { mode: imageMode(prefs), hiddenId: row._id };
    return {
      origin: section ? 'section' : 'direct',
      src: image.url,
      documentImage: image,
      mode: imageMode(prefs),
      sectionId: section?._id,
      imageId: row._id,
      previewOnly: !!section || !replaceable(row, image)
    };
  }
  if (prefs.recovery) {
    const saved = await api.storage.getLocal<Cover>(recoveryKey(doc._id));
    if (saved?.src) return { origin: 'fallback', src: saved.src, mode: imageMode(prefs) };
  }
  if (!prefs.migrated) {
    const old = await api.storage.getLocal<Cover>(oldKey(doc._id));
    if (old?.src) return { origin: 'legacy', src: old.src, mode: imageMode({mode: prefs.mode, fit: prefs.fit ?? old.fit}) };
  }
  return { mode: imageMode(prefs) };
}

async function newImageRow(api: RNPlugin, parent: string, view: View) {
  // Reuse a blank line left by a previous removal only if it is still empty and first.
  if (view.emptyRowId) {
    const doc = await api.rem.findOne(parent);
    const first = (await doc?.getChildrenRem())?.[0];
    if (first && first._id === view.emptyRowId && !first.children?.length &&
      !first.backText?.length && !first.text?.some(part => part !== '') &&
      !(await first.isDocument())) return first;
  }
  const row = await api.rem.createRem();
  if (!row) throw Error('Rem konnte nicht angelegt werden.');
  await row.setParent(parent, 0);
  view.emptyRowId = row._id;
  return row;
}

function replaceable(row: PluginRem, image: RichTextImageInterface) {
  return !(row.backText?.length || row.children?.length || image.blocks?.length ||
    image.title || image.label?.length || image.frontLabel?.length || image.clozeOrder?.length) &&
    !!row.text?.every(x => x === image || x === '');
}

export async function writeCover(api: RNPlugin, doc: PluginRem, before: Cover, next: Cover) {
  const id = doc._id;
  const view = (await api.storage.getLocal<View>(prefsKey(id))) || {};
  view.mode = imageMode(next);
  delete view.fit;
  // Picking the same file again can retry an earlier local-only save.
  const changed = next.src !== before.src ||
    (next.origin === 'direct' && (before.origin === 'legacy' || before.origin === 'fallback'));
  const persist = () => api.storage.setLocal(prefsKey(id), view);
  if (before.hiddenId && !next.src) {
    view.hiddenId = undefined;
    await persist();
    return;
  }
  if (!changed) { await persist(); return; }
  const current = await source(doc, before.sectionId || view.sectionId);
  const expectedId = before.imageId || before.hiddenId;
  if (current.row?._id !== expectedId ||
    (before.imageId && (current.image?.url !== before.src || current.section?._id !== before.sectionId))) {
    throw Error('Das Titelbild wurde inzwischen geändert. Öffne das Menü erneut.');
  }
  // Never overwrite mixed content, images in subdocuments, or an older nested section.
  const editable = current.row && current.image && !current.section && !before.hiddenId &&
    !before.previewOnly && replaceable(current.row, current.image) && !(await current.row.isDocument())
    ? current.row : undefined;
  if (!next.src) {
    if (editable) {
      await editable.setText([]);
      view.emptyRowId = editable._id;
    } else if (current.row) view.hiddenId = current.row._id;
    view.migrated = true;
    view.recovery = false;
    await persist();
    return;
  }
  if (!/^data:image\/(webp|jpeg|png);base64,/i.test(next.src))
    throw Error('Bitte wähle eine Bilddatei oder füge ein kopiertes Bild ein.');
  try {
    const row = editable || await newImageRow(api, id, view);
    await row.setText([{ i: 'i', url: next.src }]);
    const check = await api.rem.findOne(row._id);
    if (!check || check.parent !== id || firstImage([check]).image?.url !== next.src)
      throw Error('Bild konnte nicht aus dem Dokument gelesen werden.');
    view.migrated = true;
    view.recovery = false;
    view.hiddenId = undefined;
    view.emptyRowId = undefined;
  } catch {
    await api.storage.setLocal(recoveryKey(id), { src: next.src });
    view.recovery = true;
    await persist();
    return 'RemNote hat das Bild nicht bestätigt. Eine Kopie liegt lokal. Prüfe die erste Zeile im Dokument und füge dort bei Bedarf das Bild mit Strg+V ein.';
  }
  await persist();
  if (before.origin === 'fallback') {
    await api.storage.setLocal(recoveryKey(id), {}).catch(() => { });
  }
}
