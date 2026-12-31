import React, { useState } from 'react';
import ReactDOM from 'react-dom';
import { Gallery, Card } from './Gallery';
import { moveCard } from './cardOrder';
import { defaultView, GalleryView } from './galleryPreferences';
import { Icon } from './icons';
import hills from './berge.svg';
import house from './haus.svg';

type Demo = { name: string; cards: Card[]; notes: Record<string, string>; view?: GalleryView; deleted?: boolean;
  defaultMode?: Card['cover']['mode'] };
const initial: Demo = {
  name: 'Galerie',
  cards: [
    { id: 'mountains', title: 'Landschaftsfotografie', cover: { src: hills } },
    { id: 'house', title: 'Architektur der Moderne', cover: { src: house } },
  ],
  notes: {
    mountains: 'Wie verändert sich die Tiefenwirkung einer Landschaft im Gegenlicht?',
    house: 'Klare Linien, offene Grundrisse und das Spiel von Licht und Schatten.',
  },
};
const store = 'remnote-gallery-demo-v1';
function load(): Demo {
  try {
    return JSON.parse(localStorage.getItem(store) || 'null') || initial;
  } catch {
    return initial;
  }
}
function DemoView() {
  const [data, setData] = useState(load);
  const [light, setLight] = useState(false);
  const [selected, select] = useState<string | null>(null);
  const [warning, warn] = useState(false);
  const [version, reset] = useState(0);
  const doc = data.cards.find((c) => c.id === selected);
  const view = { ...defaultView, ...data.view };
  function persist(next: Demo) {
    setData(next);
    try {
      localStorage.setItem(store, JSON.stringify(next));
      warn(false);
    } catch {
      warn(true);
    }
  }
  return (
    <>
      {data.deleted ? (
        <p role="status">Die Galerie wurde gelöscht. Mit „Vorschau zurücksetzen“ kannst du die Beispielgalerie wiederherstellen.</p>
      ) : doc ? (
        <section className="detail">
          <button className="tool" onClick={() => select(null)}>
            <Icon name="back" />
            {data.name}
          </button>
          <h1>{doc.title}</h1>
          {doc.cover.src && (
            <img alt="Titelbild" src={doc.cover.src} />
          )}
          <textarea
            aria-label="Notizen"
            placeholder="Notizen zur Vorschau …"
            value={data.notes[doc.id] || ''}
            onChange={(e) =>
              persist({ ...data, notes: { ...data.notes, [doc.id]: e.target.value } })
            }
          />
        </section>
      ) : (
        <>
          {view.showRow && <div className="demo-row"><span>Galerie</span><small>Bildergalerie</small></div>}
          <Gallery
            key={version}
            view={view}
            changeView={async next => persist({ ...data, view:next })}
            name={data.name}
            defaultMode={data.defaultMode}
            applyMode={async mode => persist({ ...data, defaultMode: mode,
              cards: data.cards.map(card => ({...card, cover: {...card.cover, mode}})) })}
            deleteDocument={async card => {
              const notes = {...data.notes};
              delete notes[card.id];
              persist({...data, notes, cards: data.cards.filter(item => item.id !== card.id)});
            }}
            deleteGallery={async () => persist({ name: '', cards: [], notes: {}, deleted: true })}
            rename={async name => persist({ ...data, name })}
            cards={data.cards}
            reorder={async (source, target, side) => persist({ ...data, cards: moveCard(data.cards, source, target, side) })}
            open={async (card) => select(card.id)}
            save={async (card, title, cover) => {
              const next = { id: card?.id || crypto.randomUUID(), title,
                cover: {...cover, mode: cover.mode ?? data.defaultMode} };
              persist({
                ...data,
                cards: card
                  ? data.cards.map((c) => (c.id === card.id ? next : c))
                  : [...data.cards, next],
              });
            }}
          />
        </>
      )}
      {warning && (
        <div role="alert">
          Dieser Browser konnte die Vorschau nicht speichern. Änderungen bleiben nur bis zum
          Schließen erhalten.
        </div>
      )}
      <footer className="demo-info">
        <button className="tool theme" aria-label={light ? 'Dunkle Ansicht' : 'Helle Ansicht'}
          onClick={() => {
            document.body.className = 'preview ' + (light ? 'dark' : 'light');
            setLight(!light);
          }}>
          <Icon name={light ? 'moon' : 'sun'} size={18} />
        </button>
        Lokale Vorschau · Getrennt von RemNote
        <button
          className="tool"
          onClick={() => {
            if (
              confirm(
                'Alle Änderungen in der Browser-Vorschau verwerfen? Deine RemNote-Dokumente bleiben erhalten.',
              )
            ) {
              persist(initial);
              select(null);
              reset(version + 1);
            }
          }}
        >
          Vorschau zurücksetzen
        </button>
      </footer>
    </>
  );
}
ReactDOM.render(<DemoView />, document.querySelector('main'));
