import React, { useState } from 'react';
import { PreviewSize, validSize } from './HoverPreview';
import { defaultSize } from './galleryPreferences';

export type SizeOptions = { gallery: PreviewSize; tile?: boolean; override?: PreviewSize; initial?: PreviewSize };
export type MenuSelect = (action: string, size?: PreviewSize | null) => void;

export function PreviewSizeForm({ options, select, back }: {
  options: SizeOptions;
  select: MenuSelect;
  back: () => void;
}) {
  const { tile, gallery, override } = options;
  const initial = override ?? gallery;
  const [width, setWidth] = useState(String(initial.width));
  const [height, setHeight] = useState(String(initial.height));
  const value = { width: Number(width), height: Number(height) };
  const valid = validSize(value);
  const title = tile ? 'Größe für diese Kachel' : 'Größe für die Galerie';
  const reset = tile ? gallery : options.initial ?? defaultSize;
  const dimensions = reset.width + ' × ' + reset.height;
  return (
    <form className="preview-size" aria-label={title} onSubmit={event => {
      event.preventDefault();
      if (valid) select('hover-size', value);
    }}>
      <strong>{title}</strong>
      <div className="size-fields">
        <label>Max. Breite
          <span><input aria-label="Breite in Pixeln" type="number" min="1" step="1" required
            autoFocus onFocus={e => e.currentTarget.select()}
            value={width} onChange={e => setWidth(e.target.value)} />px</span>
        </label>
        <label>Max. Höhe
          <span><input aria-label="Höhe in Pixeln" type="number" min="1" step="1" required
            onFocus={e => e.currentTarget.select()}
            value={height} onChange={e => setHeight(e.target.value)} />px</span>
        </label>
      </div>
      {!valid ? <div className="size-error" role="alert">Ganze Pixel ab 1 eingeben</div> :
        <button type="button" className="size-reset" title={dimensions + ' px'}
          disabled={tile && !override && value.width === gallery.width && value.height === gallery.height}
          onClick={() => select('hover-size', null)}>
          {tile ? (override ? 'Galeriegröße übernehmen' : 'Wie Galerie · ' + dimensions) : 'Standard · ' + dimensions}
        </button>}
      <div className="size-buttons">
        <button type="button" onClick={back}>Abbrechen</button>
        <button type="submit" className="size-save" disabled={!valid}>Speichern</button>
      </div>
    </form>
  );
}
