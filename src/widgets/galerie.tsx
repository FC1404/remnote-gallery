import React, { useEffect, useMemo, useState } from 'react';
import { floatingPreview } from '../floatingPreview';
import { floatingMenu } from '../overflow';
import { renderWidget, usePlugin, useTrackerPlugin, WidgetLocation } from '@remnote/plugin-sdk';
import { DocumentImage } from '../DocumentImage';
import { Gallery, Card } from '../Gallery';
import { defaultGalleryTitle, defaultView, GalleryView, isTileSize, readTileDimensions, titleKey, viewKey } from '../galleryPreferences';
import { documentCode, readCover, writeCover } from '../documentCover';
import { imageMode, ImageMode, isImageMode } from '../imageMode';
import { moveCard, orderCards } from '../cardOrder';

const orderKey = (id: string) => 'gallery-card-order-v1-' + id;
const modesKey = (id: string) => 'gallery-image-modes-v1-' + id;
type Modes = { defaultMode: ImageMode; overrides: Record<string, ImageMode> };

function Widget() {
  const plugin = usePlugin();
  const openPreview = useMemo(() => floatingPreview(plugin), [plugin]);
  const openOverflow = useMemo(() => floatingMenu(plugin), [plugin]);
  const [revision, update] = useState(0);
  const [styleError, setStyleError] = useState(false);
  const refresh = () => update((n) => n + 1);
  const gallery = useTrackerPlugin(
    async (api) => {
      try {
        const ctx = await api.widget.getWidgetContext<WidgetLocation.UnderRemEditor>();
        const parent = await api.rem.findOne(ctx.remId);
        if (!parent) return null;
        const name = (await api.storage.getSynced<string>(titleKey(parent._id)))?.trim() || defaultGalleryTitle;
        const view = { ...defaultView, ...await api.storage.getSynced<GalleryView>(viewKey(parent._id)) };
        if (!isTileSize(view.tileSize)) view.tileSize = 'medium';
        const tileDimensions = await readTileDimensions(api, view.tileSize);
        const modes: Modes | undefined = await api.storage.getLocal<Modes>(modesKey(parent._id)) ??
          (isImageMode(view.initialImageMode) ? { defaultMode: view.initialImageMode, overrides: {} } : undefined);
        const list = await parent.getChildrenRem();
        const rowText = parent.text || [];
        const rowName = rowText.every(part => typeof part === 'string')
          ? rowText.join('') : await api.richText.toString(rowText);
        const cards = await Promise.all(
          list.map(async (doc): Promise<Card | null> => {
            if (!(await doc.isDocument())) return null;
            const text = doc.text || [];
            const plain = text.every((x) => typeof x === 'string');
            const title =
              (plain ? text.join('') : await api.richText.toString(text)) || 'Ohne Titel';
            const cover = await readCover(api, doc);
            if (modes) cover.mode = modes.overrides[doc._id] ?? modes.defaultMode;
            return { id: doc._id, title, plain, cover };
          }),
        );
        const documents = cards.filter((d): d is Card => !!d);
        const order = await api.storage.getSynced<unknown>(orderKey(parent._id));
        // Track RemNote reopening a branch after inserting or moving a document.
        // Never fold mixed branches, as that would also hide ordinary notes.
        const fold = !view.showRow && documents.length > 0 && documents.length === list.length;
        const needsFold = fold && !(await parent.isCollapsed(parent._id).catch(() => false));
        return { id: parent._id, name, view, tileDimensions, modes, rowName, parentId: parent.parent,
          childIds: list.map(child => child._id), cards: orderCards(documents, order), needsFold };
      } catch {
        return null;
      }
    },
    [revision],
  );
  const id = gallery?.id;
  const showRow = gallery?.view.showRow;
  // Reapply visibility when RemNote inserts native rows, even if the setting stayed the same.
  const documentKey = JSON.stringify(gallery?.cards.map(card => card.id) ?? []);
  useEffect(() => {
    if (!id || showRow === undefined) return;
    let active = true;
    const documentIds: string[] = JSON.parse(documentKey);
    plugin.messaging.broadcast({ type: 'gallery-row', id, showRow, documentIds }).then(
      () => { if (active) setStyleError(false); },
      () => { if (active) setStyleError(true); },
    );
    return () => { active = false; };
  }, [plugin, id, showRow, documentKey]);

  useEffect(() => {
    if (!id || !gallery?.needsFold) return;
    let active = true;
    // The host needs a valid Rem as the context, even outside a portal.
    // An undefined context can silently leave a newly populated gallery open.
    plugin.rem.findOne(id).then(parent => {
      if (active && parent) return parent.setIsCollapsed(true, id);
    }).catch(() => undefined); // Scoped CSS also works when folding is unavailable.
    return () => { active = false; };
  }, [plugin, id, gallery?.needsFold, documentKey]);
  if (gallery === undefined) return <div className="hint">Galerie wird geladen …</div>;
  if (!gallery)
    return (
      <div className="hint">
        Galerie konnte nicht geladen werden. <button onClick={refresh}>Erneut versuchen</button>
      </div>
    );
  async function getDoc(id: string) {
    const doc = await plugin.rem.findOne(id);
    if (!doc || doc.parent !== gallery?.id || !(await doc.isDocument()))
      throw Error('Das Dokument wurde verschoben oder ist nicht mehr verfügbar.');
    return doc;
  }
  async function deleteDocument(card: Card) {
    if (!gallery) return;
    const ctx = await plugin.widget.getWidgetContext<WidgetLocation.UnderRemEditor>();
    const parent = await plugin.rem.findOne(gallery.id);
    if (ctx.remId !== gallery.id || !parent || !(await parent.hasPowerup('bildergalerie')))
      throw Error('Die Galerie ist nicht mehr verfügbar. Lade die Ansicht neu.');
    async function checkedDocument() {
      const doc = await getDoc(card.id);
      const text = doc.text || [];
      const title = text.every(part => typeof part === 'string') ? text.join('') : await plugin.richText.toString(text);
      if ((title || 'Ohne Titel') !== card.title)
        throw Error('Das Dokument wurde umbenannt. Bitte prüfe die Kachel erneut.');
      return doc;
    }
    const doc = await checkedDocument();
    // The parent gallery's Powerup permission does not cover untagged children.
    // Only mark the confirmed document. Never request a global delete scope.
    const marked = await doc.hasPowerup(documentCode);
    try {
      if (!marked) await doc.addPowerup(documentCode);
      const target = await checkedDocument();
      if (!(await target.hasPowerup(documentCode))) throw Error('Das Dokument konnte nicht markiert werden.');
      await target.remove();
      if ((await parent.getChildrenRem()).some(child => child._id === card.id))
        throw Error('Das Dokument wurde nicht gelöscht. Bitte prüfe die Löschberechtigung für Galeriedokumente.');
    } catch (error) {
      if (!marked) {
        const remaining = await plugin.rem.findOne(card.id);
        if (remaining && await remaining.hasPowerup(documentCode)) await remaining.removePowerup(documentCode);
      }
      if (/ReadCreateModifyDelete|permission level/i.test(String(error)))
        throw Error('Die Löschberechtigung für Galeriedokumente fehlt. Lade das Plugin neu und prüfe seine Berechtigungen.');
      throw error;
    } finally {
      refresh();
    }
  }
  return (
    <>
    {styleError && <div role="alert">RemNote konnte die Sichtbarkeit der Dokumentenzeile nicht ändern.</div>}
    <Gallery
      openPreview={openPreview}
      openOverflow={openOverflow}
      key={gallery.id}
      view={gallery.view}
      tileDimensions={gallery.tileDimensions}
      defaultMode={gallery.modes?.defaultMode}
      applyMode={async mode => {
        // A single preference update applies to all current and future tiles.
        await plugin.storage.setLocal(modesKey(gallery.id), { defaultMode: mode, overrides: {} });
        refresh();
      }}
      deleteDocument={deleteDocument}
      changeView={async (view) => {
        await plugin.storage.setSynced(viewKey(gallery.id), view);
        if (view.showRow && !gallery.view.showRow && gallery.childIds.length) {
          // Reopen only this gallery, preserving each document's own fold state.
          await plugin.rem.findOne(gallery.id).then(parent => parent?.setIsCollapsed(false, gallery.id))
            .catch(() => undefined);
        }
        refresh();
      }}
      name={gallery.name}
      rowName={gallery.rowName}
      deleteGallery={async () => {
        // Verify the exact gallery and its children again after confirmation.
        const ctx = await plugin.widget.getWidgetContext<WidgetLocation.UnderRemEditor>();
        const parent = await plugin.rem.findOne(gallery.id);
        if (ctx.remId !== gallery.id || !parent || parent.parent !== gallery.parentId ||
            !(await parent.hasPowerup('bildergalerie'))) {
          throw Error('Die Galerie wurde verschoben oder entfernt. Bitte lade die Ansicht neu.');
        }
        const ids = new Set(gallery.childIds);
        const current = await parent.getChildrenRem();
        if (current.length !== ids.size || current.some(child => !ids.has(child._id))) {
          refresh();
          throw Error('Der Inhalt der Galerie hat sich geändert. Prüfe ihn vor dem Löschen erneut.');
        }
        // RemNote removes the whole subtree, including nested notes and images.
        try {
          await parent.remove();
        } catch (error) {
          if (/ReadCreateModifyDelete|permission level/i.test(String(error))) {
            throw Error('Die Löschberechtigung für Galerien fehlt. Lade das aktualisierte Plugin in RemNote neu und prüfe seine Berechtigungen.');
          }
          throw error;
        }
      }}
      rename={async (name) => {
        await plugin.storage.setSynced(titleKey(gallery.id), name);
        refresh();
      }}
      cards={gallery.cards}
      reorder={async (source, target, side) => {
        const parent = await plugin.rem.findOne(gallery.id);
        if (!parent || !(await parent.hasPowerup('bildergalerie')))
          throw Error('Die Galerie ist nicht mehr verfügbar.');
        const currentView = await plugin.storage.getSynced<GalleryView>(viewKey(gallery.id));
        if (currentView?.locked) throw Error('Die Galerie ist gesperrt.');
        const children = await parent.getChildrenRem();
        const documents = (await Promise.all(children.map(async doc =>
          await doc.isDocument() ? { id: doc._id } : null))).filter((doc): doc is { id: string } => !!doc);
        const key = orderKey(gallery.id);
        const ordered = orderCards(documents, await plugin.storage.getSynced<unknown>(key));
        if (!ordered.some(doc => doc.id === source) || !ordered.some(doc => doc.id === target)) {
          refresh();
          throw Error('Die Galerie hat sich geändert. Bitte versuche es erneut.');
        }
        const next = moveCard(ordered, source, target, side);
        if (next !== ordered) await plugin.storage.setSynced(key, next.map(doc => doc.id));
        refresh();
      }}
      renderDocumentImage={(cover, overlayOpen, rounded) => (
        <DocumentImage key={JSON.stringify([cover.imageId, cover.documentImage?.imgId, cover.src])}
          cover={cover} overlayOpen={overlayOpen} rounded={rounded} />
      )}
      open={async (card) => {
        await (await getDoc(card.id)).openRemAsPage();
      }}
      save={async (card, title, cover) => {
        let doc;
        if (!card) {
          const parent = await plugin.rem.findOne(gallery.id);
          if (!parent) throw Error('Galerie nicht gefunden.');
          doc = await plugin.rem.createRem();
          if (!doc) throw Error('Dokument konnte nicht erstellt werden. Prüfe die Plugin-Rechte.');
          if (!gallery.view.showRow) {
            // Register the new ID before attachment, including while its cover is still uploading.
            await plugin.messaging.broadcast({
              type: 'gallery-row', id: gallery.id, showRow: false,
              documentIds: [...gallery.cards.map(c => c.id), doc._id],
            }).catch(() => setStyleError(true));
          }
          await doc.setParent(parent._id);
          await doc.setText([title]);
          await doc.setIsDocument(true);
        } else {
          doc = await getDoc(card.id);
        }
        if (card && title !== card.title) {
          const text = doc.text || [];
          if (
            !card.plain ||
            !text.every((x) => typeof x === 'string') ||
            (text.join('') || 'Ohne Titel') !== card.title
          )
            throw Error('Der Titel wurde bearbeitet. Bitte direkt in RemNote umbenennen.');
          await doc.setText([title]);
        }
        if (cover !== card?.cover && (cover.src || card?.cover.src || card?.cover.hiddenId)) {
          try {
            if (card && gallery.modes && imageMode(cover) !== imageMode(card.cover) && cover.src === card.cover.src) {
              const key = modesKey(gallery.id);
              const modes = await plugin.storage.getLocal<Modes>(key) || gallery.modes;
              const overrides = {...modes.overrides};
              if (imageMode(cover) === modes.defaultMode) delete overrides[card.id];
              else overrides[card.id] = imageMode(cover);
              await plugin.storage.setLocal(key, {...modes, overrides});
              return;
            }
            return await writeCover(plugin, doc, card?.cover || {}, cover);
          } catch (error) {
            if (!card) return 'Dokument angelegt. Bitte füge das Titelbild über ⋯ erneut hinzu.';
            throw error;
          } finally { refresh(); }
        }
        refresh();
      }}
    />
    </>
  );
}
renderWidget(Widget);
