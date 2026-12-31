import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { SettingsInfo, SettingsPanel } from './SettingsPanel';
import { HoverPreview, HoverTarget, OpenPreview, PreviewSize, validSize } from './HoverPreview';
import { defaultSize, GalleryView, isTileSize, tilePresets } from './galleryPreferences';
import { thumbnail } from './image';
import { Icon } from './icons';
import { CardActions, menuItems, OpenOverflow } from './cardActions';
import { imageMode, ImageMode } from './imageMode';
import type { RichTextImageInterface } from '@remnote/plugin-sdk';
import type { DropSide } from './cardOrder';

export type Cover = {
  src?: string;
  fit?: boolean;
  mode?: ImageMode;
  previewOnly?: boolean;
  origin?: 'section' | 'legacy' | 'direct' | 'fallback';
  sectionId?: string;
  imageId?: string;
  documentImage?: RichTextImageInterface;
  hiddenId?: string;
};
export type Card = { id: string; title: string; cover: Cover; plain?: boolean };
type Props = {
  openOverflow?: OpenOverflow;
  openPreview?: OpenPreview;
  view: GalleryView;
  tileDimensions?: PreviewSize;
  changeView: (view: GalleryView) => Promise<void>;
  name: string;
  rename: (name: string) => Promise<void>;
  deleteGallery: () => Promise<void>;
  deleteDocument: (card: Card) => Promise<void>;
  applyMode: (mode: ImageMode) => Promise<void>;
  defaultMode?: ImageMode;
  rowName?: string;
  cards: Card[];
  reorder: (source: string, target: string, side: DropSide) => Promise<void>;
  open: (card: Card) => Promise<void>;
  save: (card: Card | null, title: string, cover: Cover) => Promise<void | string>;
  renderDocumentImage?: (cover: Cover, overlayOpen: boolean, rounded: boolean) => React.ReactNode;
};
type Edit = { card: Card | null; title: string; cover: Cover };
function message(e: unknown) {
  if (e instanceof Error && !e.message.startsWith('Plugin Error')) return e.message;
  return 'Aktion fehlgeschlagen. Prüfe die Verbindung und die Schreibrechte.';
}
export function Gallery({ name, rename, cards, open, save, renderDocumentImage, view, tileDimensions, changeView, deleteGallery,
  deleteDocument, applyMode, defaultMode, rowName, openOverflow, openPreview, reorder }: Props) {
  const [settings, setSettings] = useState<{ info: SettingsInfo; remove: Props['deleteGallery'] } | null>(null);
  const [deleting, setDeleting] = useState<Card | null>(null);
  const modes = new Set(cards.filter(card => card.cover.src).map(card => imageMode(card.cover)));
  const commonMode = modes.size === 1 ? [...modes][0] : modes.size === 0 ? defaultMode ?? 'cover' : undefined;
  const settingsButton = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  // A separate RemNote frame can extend below even an empty, locked gallery.
  useLayoutEffect(() => {
    if (settings && popup.current && openOverflow)
      return openOverflow(popup.current, [], handleSettings, settings.info);
  }, [settings, openOverflow]);

  function handleSettings(id?: string, size?: PreviewSize | null) {
    closeSettings();
    if (id === 'showRow' || id === 'showTitles' || id === 'tilesHidden' || id === 'locked' || id === 'hoverPreview') toggleView(id);
    else if (isTileSize(id)) {
      settingsButton.current?.focus({ preventScroll: true });
      if (id !== view.tileSize) void run(() => changeView({ ...view, tileSize: id }));
    }
    else if (id === 'hover-size') savePreviewSize(size);
    else if (id === 'delete-gallery' && settings) void run(settings.remove);
    else if (id === 'cancel' || !id) cancelDelete();
    else chooseAll(id);
  }
  function closeSettings() {
    setSettings(null);
  }
  function cancelDelete() {
    closeSettings();
    settingsButton.current?.focus({ preventScroll: true });
  }
  const [draft, setDraft] = useState<string | null>(null);
  const [naming, setNaming] = useState(false);
  const [nameError, setNameError] = useState('');
  const titleButton = useRef<HTMLButtonElement>(null);
  const [edit, setEdit] = useState<Edit | null>(null);
  const [menu, setMenu] = useState<string | null>(null);
  const cardMenu = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const panel = cardMenu.current;
    const anchor = panel?.parentElement;
    const gallery = panel?.closest<HTMLElement>('.gallery');
    const card = cards.find(c => c.id === menu);
    if (!panel || !anchor || !gallery || !card) return;
    let close: (() => void) | undefined;
    const fit = () => {
      const bounds = gallery.getBoundingClientRect();
      const button = anchor.getBoundingClientRect();
      // Narrow tiles still need room for the size form. Shift only the menu
      // right if its left edge would be clipped by the gallery frame.
      const shift = Math.max(0, bounds.left + 8 + panel.offsetWidth - button.right);
      panel.style.right = -shift + 'px';
      if (close || !openOverflow) return;
      const gap = 4;
      // Include the menu shadow when deciding whether to use the floating widget.
      let bottom = bounds.bottom - 18;
      // Private media can be drawn by RemNote in a layer above this iframe.
      // Stop at those images in the same column so they cannot cover actions.
      for (const image of gallery.querySelectorAll('.gallery-native')) {
        const box = image.getBoundingClientRect();
        if (box.left >= button.right + shift || box.right <= button.right + shift - panel.offsetWidth) continue;
        if (box.top >= button.bottom) bottom = Math.min(bottom, box.top);
      }
      const below = Math.floor(bottom - button.bottom - gap);
      if (panel.scrollHeight + 2 <= below) return;
      // Keep a usable inline fallback if the host cannot position a floating widget.
      panel.style.maxHeight = Math.max(0, below) + 'px';
      close = openOverflow(panel, actionsFor(card), (id, size) => {
        setMenu(null);
        if (id) chooseAction(card, id, size);
      });
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(anchor);
    observer.observe(gallery);
    const changes = new MutationObserver(fit);
    changes.observe(gallery, { childList: true, subtree: true, characterData: true });
    return () => {
      observer.disconnect();
      changes.disconnect();
      close?.();
      panel.style.removeProperty('max-height');
      panel.style.removeProperty('right');
    };
  }, [menu, cards, view, openOverflow]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const dots = useRef<HTMLButtonElement | null>(null);
  const add = useRef<HTMLButtonElement>(null);
  function beginTitle() {
    setMenu(null);
    setNameError('');
    setDraft(name);
  }
  async function finishTitle(value: string) {
    const next = value.trim() || 'Galerie';
    setDraft(null);
    if (view.locked || next === name) return;
    setNaming(true);
    try {
      await rename(next);
    } catch {
      setNameError('Der Galerietitel konnte nicht gespeichert werden. Bitte versuche es erneut.');
    } finally {
      setNaming(false);
    }
  }
  function newDocument(event: React.MouseEvent<HTMLButtonElement>) {
    dots.current = event.currentTarget;
    begin(null);
  }
  function picture(cover: Cover, overlayOpen = false, alt = '') {
    if (!cover.src) return <Icon name="image" size={32} />;
    if (renderDocumentImage && !cover.src.startsWith('data:image/')) {
      return renderDocumentImage(cover, overlayOpen || (!!settings && !openOverflow), !view.showTitles && !alt);
    }
    return <img alt={alt} src={cover.src} draggable={false}
      style={{ objectFit: imageMode(cover) }} />;
  }
  useEffect(() => {
    if (edit?.card && !cards.some((c) => c.id === edit.card?.id)) {
      setEdit(null);
      setError('Dieses Dokument gehört nicht mehr zur Galerie.');
    }
  }, [cards, edit]);
  useEffect(() => {
    function outside(e: Event) {
      if (!(e.target as Element)?.closest('.document-confirm')) setDeleting(null);
      if (!(e.target as Element)?.closest('.options')) setMenu(null);
      if (!(e.target as Element)?.closest('.gallery-settings')) closeSettings();
    }
    function dismiss(e: KeyboardEvent) {
      if (e.key === 'Escape' && deleting) {
        e.preventDefault();
        e.stopPropagation();
        cancelDocumentDelete();
        return;
      }
      if (e.key === 'Escape' && settings) {
        e.preventDefault();
        e.stopPropagation();
        cancelDelete();
        return;
      }
      if (e.key === 'Escape' && !busy && (menu || edit)) {
        e.preventDefault();
        e.stopPropagation();
        cancel();
      }
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', dismiss);
    window.addEventListener('blur', hide);
    function hide() {
      if (!cardMenu.current?.dataset.floating) setMenu(null);
      if (!popup.current?.dataset.floating) closeSettings();
    }
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', dismiss);
      window.removeEventListener('blur', hide);
    };
  }, [edit, menu, busy, settings, deleting]);
  useEffect(() => {
    if (deleting && !cards.some(card => card.id === deleting.id && card.title === deleting.title))
      setDeleting(null);
  }, [cards, deleting]);
  function cancelDocumentDelete() {
    setDeleting(null);
    requestAnimationFrame(() => dots.current?.focus({preventScroll:true}));
  }
  useEffect(() => {
    if (view.locked) setDraft(null);
  }, [view.locked]);
  useEffect(() => {
    if (edit) {
      input.current?.focus();
      input.current?.select();
    }
  }, [edit?.card?.id, !!edit]);
  function cancel() {
    setEdit(null);
    setMenu(null);
    if (edit) setError('');
    setDrag(false);
    requestAnimationFrame(() => (dots.current?.isConnected ? dots.current : add.current)?.focus({ preventScroll: true }));
  }
  function begin(card: Card | null, choose = false) {
    closeSettings();
    setError('');
    setMenu(null);
    setEdit({ card, title: card?.title || '', cover: card?.cover || {} });
    if (choose) file.current?.click();
  }
  function actionsFor(card: Card) {
    return menuItems(card, view.hoverSize, view.hoverOverrides?.[card.id]);
  }
  function savePreviewSize(size: PreviewSize | null | undefined, card?: Card) {
    if (size !== null && !validSize(size)) return;
    if (!card) {
      settingsButton.current?.focus({ preventScroll: true });
      return run(() => changeView({ ...view, hoverSize: size ?? view.initialHoverSize ?? defaultSize }));
    }
    const hoverOverrides = { ...view.hoverOverrides };
    if (size === null) delete hoverOverrides[card.id];
    else hoverOverrides[card.id] = size;
    return run(() => changeView({ ...view, hoverOverrides }));
  }
  function chooseAction(card: Card, id: string, size?: PreviewSize | null) {
    switch (id) {
      case 'hover-size': return savePreviewSize(size, card);
      case 'ask-delete':
        setMenu(null);
        setDeleting(card);
        return;
      case 'rename': return card.plain === false ? run(() => open(card)) : begin(card);
      case 'image': return begin(card, true);
      case 'contain':
      case 'cover':
      case 'fill': return run(() => save(card, card.title, { ...card.cover, mode: id }));
    }
  }
  function toggleView(key: 'showRow' | 'showTitles' | 'tilesHidden' | 'locked' | 'hoverPreview', focusSettings = true) {
    closeSettings();
    if (focusSettings) settingsButton.current?.focus({ preventScroll: true });
    void run(() => changeView({ ...view, [key]: !view[key] }));
  }
  function chooseAll(mode: string) {
    if (mode !== 'contain' && mode !== 'cover' && mode !== 'fill') return;
    closeSettings();
    settingsButton.current?.focus({ preventScroll: true });
    void run(() => applyMode(mode));
  }
  async function run(action: () => Promise<void | string>) {
    if (busy) return;
    setBusy(true);
    setError('');
    setMenu(null);
    try {
      const warning = await action();
      setEdit(null);
      if (warning) setError(warning);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  async function pick(image: File | undefined, source: 'clipboard' | 'file') {
    if (!image || busy) return;
    setBusy(true);
    setError('');
    setDrag(false);
    try {
      const src = await thumbnail(image);
      setEdit(
        (prev) =>
          prev && {
            ...prev,
            cover: { ...prev.cover, src, origin: 'direct' },
            // Clipboard filenames are often generated IDs, even when the image has a name.
            title: source === 'file' && !prev.title ? image.name.replace(/\.[^.]+$/, '') : prev.title,
          },
      );
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  const editing = !!edit || busy;
  const [hover, setHover] = useState<HoverTarget | null>(null);
  const [draggedCard, setDraggedCard] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<{ id: string; side: DropSide } | null>(null);
  const dragSource = useRef<string | null>(null);
  const canReorder = !view.locked && !view.tilesHidden && !editing && !settings && !menu && !deleting && draft === null && cards.length > 1;
  function sideOfTile(event: React.DragEvent<HTMLElement>): DropSide {
    const bounds = event.currentTarget.getBoundingClientRect();
    return event.clientX < bounds.left + bounds.width / 2 ? 'before' : 'after';
  }
  function endCardDrag() {
    dragSource.current = null;
    setDraggedCard(null);
    setDropTarget(null);
  }
  useEffect(() => {
    if (!canReorder || (draggedCard && !cards.some(card => card.id === draggedCard))) endCardDrag();
  }, [canReorder, cards, draggedCard]);
  const allowHover = !draggedCard && !view.tilesHidden && view.hoverPreview && !editing && !settings && !menu && !deleting && draft === null;
  useEffect(() => {
    if (!allowHover || (hover && !cards.some(c => c.id === hover.id && c.cover.src === hover.src)))
      setHover(null);
  }, [allowHover, cards, hover]);
  const form = edit && (
    <form
      className="tile editing"
      onSubmit={(e) => {
        e.preventDefault();
        const title = edit.title.trim();
        if (!title) {
          input.current?.focus();
          setError('Bitte gib einen Dokumenttitel ein.');
          return;
        }
        run(() =>
          save(
            edit.card,
            edit.card && edit.title === edit.card.title ? edit.title : title,
            edit.cover,
          ),
        );
      }}
      onPaste={(e) => {
        const f = e.clipboardData.files[0];
        if (f) {
          e.preventDefault();
          pick(f, 'clipboard');
        }
      }}
    >
      <input
        aria-label="Dokumenttitel"
        ref={input}
        placeholder="Dokumenttitel"
        value={edit.title}
        readOnly={busy || edit.card?.plain === false}
        onChange={(e) => setEdit({ ...edit, title: e.target.value })}
      />
      <div
        className={'picker' + (drag ? ' over' : '')}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          pick(e.dataTransfer.files[0], 'file');
        }}
      >
        <button
          type="button"
          className="upload"
          disabled={busy}
          onClick={() => file.current?.click()}
        >
          {edit.cover.src ? (
            <>
              {picture(edit.cover, false, 'Titelbild')}
              <span>Bild wechseln</span>
            </>
          ) : (
            <>
              <Icon name="image" size={23} />
              <b>Bild auswählen</b>
              <small>oder hier ablegen · Strg + V</small>
            </>
          )}
        </button>
        {edit.cover.src && (
          <button
            className="remove"
            type="button"
            title="Titelbild entfernen"
            aria-label="Titelbild entfernen"
            disabled={busy}
            onClick={() => setEdit({ ...edit, cover: {} })}
          >
            <Icon name="close" size={16} />
          </button>
        )}
      </div>
      {error && <div role="alert">{error}</div>}
      <div className="actions">
        <button type="button" disabled={busy} onClick={cancel}>
          Abbrechen
        </button>
        <button className="primary" disabled={busy}>
          {busy ? 'Bitte warten …' : edit.card ? 'Speichern' : 'Erstellen'}
        </button>
      </div>
    </form>
  );
  const { width, height } = tileDimensions ?? tilePresets[view.tileSize];
  // Only constrain overflow when even a single card cannot fit. Otherwise
  // inline menus must be free to extend beyond the last row.
  const galleryRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const gallery = galleryRef.current!;
    const resize = new ResizeObserver(([entry]) => {
      gallery.toggleAttribute('data-scroll-tiles', entry.contentRect.width < width);
    });
    resize.observe(gallery);
    return () => resize.disconnect();
  }, [width]);
  const tileStyle = {
    '--tile-width': width + 'px',
    '--tile-height': height + 'px',
  } as React.CSSProperties;
  const titleControls = [
    { key: 'tilesHidden', active: view.tilesHidden, size: 16,
      label: view.tilesHidden ? 'Galerie einblenden' : 'Galerie ausblenden',
      icon: view.tilesHidden ? 'eyeOff' : 'eye' },
    { key: 'locked', active: view.locked, size: 14,
      label: view.locked ? 'Galerie entsperren' : 'Galerie sperren',
      icon: view.locked ? 'lock' : 'unlock' },
  ] as const;
  // Keep the active status symbols next to the title even outside hover.
  const orderedControls = [...titleControls].sort((a, b) => Number(b.active) - Number(a.active));
  return (
    <div ref={galleryRef} className={'gallery' + (view.showTitles ? '' : ' titles-off') + (width < 208 ? ' narrow-tiles' : '')}
      data-tile-size={view.tileSize} style={tileStyle}>
      <header className={view.tilesHidden && !edit ? 'gallery-header compact' : 'gallery-header'}>
        {draft === null || view.locked ? (
          <div className="gallery-heading">
            <h2>
              <button type="button" ref={titleButton}
                title={view.locked ? 'Galerie gesperrt' : 'Galerie umbenennen'}
                disabled={view.locked || naming || editing}
                onClick={beginTitle}>
                <span>{name}</span>
              </button>
            </h2>
            {!view.locked && !view.tilesHidden && (
              <button type="button" className="gallery-edit" disabled={naming || editing} tabIndex={-1}
                title="Galerie umbenennen" aria-label="Galerie umbenennen" onClick={beginTitle}>
                <Icon name="edit" size={13} />
              </button>
            )}
            {orderedControls.map(control => (
              <button key={control.key} type="button" className="gallery-status" disabled={editing}
                data-active={control.active ? '' : undefined}
                title={control.label} aria-label={control.label}
                onClick={() => toggleView(control.key, false)}>
                <Icon name={control.icon} size={control.size} />
              </button>
            ))}
          </div>
        ) : (
          <input className="title-input" aria-label="Galerietitel" autoFocus
            placeholder="Galerie" value={draft} onFocus={e => e.currentTarget.select()}
            onChange={e => setDraft(e.currentTarget.value)}
            onBlur={e => void finishTitle(e.currentTarget.value)}
            onKeyDown={e => {
              if (e.nativeEvent.isComposing || (e.key !== 'Enter' && e.key !== 'Escape')) return;
              e.preventDefault();
              e.stopPropagation();
              if (e.key === 'Enter') e.currentTarget.blur();
              else setDraft(null);
              requestAnimationFrame(() => titleButton.current?.focus({ preventScroll: true }));
            }}
          />
        )}
        <div className="gallery-actions">
          <div className="gallery-settings" onBlur={e => {
            if (!popup.current?.dataset.floating && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) closeSettings();
          }}>
            <button type="button" className="settings-button" ref={settingsButton}
              title="Galerieeinstellungen" aria-label="Galerieeinstellungen" aria-expanded={!!settings}
              disabled={editing} onClick={() => {
                setMenu(null);
                if (settings) closeSettings();
                else {
                  const { hoverOverrides, ...preferences } = view;
                  setSettings({ info: { name, rowName, count: cards.length, view: preferences, commonMode }, remove: deleteGallery });
                }
              }}>
              <Icon name="sliders" size={16} />
            </button>
            {settings && (
              <div ref={popup} className="settings-anchor">
                <SettingsPanel info={settings.info} select={handleSettings} />
              </div>
            )}
          </div>
          <button type="button" className="header-add" aria-label="Neues Dokument hinzufügen"
            title="Neues Dokument" disabled={editing} onClick={newDocument}>
            <Icon name="plus" size={18} />
          </button>
        </div>
      </header>
      {nameError && <div role="alert">{nameError}</div>}
      <input
        type="file"
        hidden
        ref={file}
        accept="image/png,image/jpeg,image/webp,image/gif,image/avif,image/bmp"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          pick(f, 'file');
        }}
      />
      {error && !edit && (
        <div role="alert">
          {error}
          <button aria-label="Schließen" onClick={() => setError('')}>
            <Icon name="close" />
          </button>
        </div>
      )}
      {allowHover && hover && (
        <HoverPreview target={hover} openPreview={openPreview} dismiss={setHover} />
      )}
      {view.tilesHidden ? (
        edit && <div className="grid">{form}</div>
      ) : (
      <div className="grid">
        {cards.map((card) =>
          edit?.card?.id === card.id ? (
            <React.Fragment key={card.id}>{form}</React.Fragment>
          ) : (
            <article className={'tile' + (menu === card.id ? ' active' : '') +
              (draggedCard === card.id ? ' card-dragging' : '') +
              (dropTarget?.id === card.id ? ' card-drop-' + dropTarget.side : '')}
              key={card.id}
              onDragOver={event => {
                if (!canReorder || !dragSource.current) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = 'move';
                if (dragSource.current === card.id) { setDropTarget(null); return; }
                const side = sideOfTile(event);
                setDropTarget(target => target?.id === card.id && target.side === side ? target : { id: card.id, side });
              }}
              onDragLeave={event => {
                if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return;
                setDropTarget(target => target?.id === card.id ? null : target);
              }}
              onDrop={event => {
                const source = dragSource.current;
                if (!canReorder || !source) return;
                event.preventDefault();
                event.stopPropagation();
                const side = sideOfTile(event);
                endCardDrag();
                if (source !== card.id) void run(() => reorder(source, card.id, side));
              }}>
              <button
                disabled={editing || deleting?.id === card.id}
                className="open"
                draggable={canReorder}
                onDragStart={event => {
                  if (!canReorder) { event.preventDefault(); return; }
                  event.dataTransfer.effectAllowed = 'move';
                  event.dataTransfer.setData('application/x-remnote-gallery-card', card.id);
                  dragSource.current = card.id;
                  setDraggedCard(card.id);
                  setHover(null);
                }}
                onDragEnd={endCardDrag}
                title={view.hoverPreview && card.cover.src ? undefined : card.title}
                onPointerEnter={event => {
                  if (!allowHover || !card.cover.src || event.pointerType !== 'mouse' || event.buttons) return;
                  setHover({ size: view.hoverOverrides?.[card.id] ?? view.hoverSize, id: card.id, src: card.cover.src, button: event.currentTarget,
                    screenOffset: event.screenY - window.screenY - event.clientY });
                }}
                onPointerLeave={() => setHover(null)}
                onPointerCancel={() => setHover(null)}
                onPointerDown={() => setHover(null)}
                aria-label={card.title}
                onClick={() => run(() => open(card))}
              >
                <span className="photo">
                  {picture(card.cover, menu === card.id || deleting?.id === card.id)}
                </span>
                {view.showTitles && <span className="caption">
                  <span>{card.title}</span>
                </span>}
              </button>
              <div className="options">
                <button
                  disabled={editing || deleting?.id === card.id}
                  className="more"
                  aria-label={'Optionen für ' + card.title}
                  aria-expanded={menu === card.id}
                  onClick={(e) => {
                    dots.current = e.currentTarget;
                    setMenu(menu === card.id ? null : card.id);
                  }}
                >
                  <Icon name="dots" size={17} />
                </button>
                {menu === card.id && (
                  <div
                    ref={cardMenu}
                    className="menu"
                    onBlur={(e) => {
                      if (
                        e.relatedTarget &&
                        !e.currentTarget.parentElement?.contains(e.relatedTarget as Node)
                      )
                        setMenu(null);
                    }}
                  >
                    <CardActions items={actionsFor(card)} select={(id, size) => chooseAction(card, id, size)} />
                  </div>
                )}
              </div>
              {deleting?.id === card.id && (
                <div className="document-confirm" role="alertdialog" aria-labelledby="document-delete-title"
                  aria-describedby="document-delete-info">
                  <strong id="document-delete-title">Dokument löschen?</strong>
                  <div id="document-delete-info">
                    <span title={deleting.title}>{deleting.title}</span>
                    <span>inkl. aller Untereinträge</span>
                  </div>
                  <div className="actions">
                    <button type="button" autoFocus onClick={cancelDocumentDelete}>Abbrechen</button>
                    <button type="button" className="confirm-delete" disabled={busy} onClick={() => {
                      setDeleting(null);
                      void run(() => deleteDocument(deleting));
                    }}>Löschen</button>
                  </div>
                </div>
              )}
            </article>
          ),
        )}
        {edit && !edit.card ? (
          form
        ) : !view.locked && (
          <button
            ref={add}
            className="tile add"
            disabled={editing}
            onClick={newDocument}
          >
            <Icon name="plus" size={16} />
            Neues Dokument
          </button>
        )}
      </div>
      )}
    </div>
  );
}
