import { BuiltInPowerupCodes } from '@remnote/plugin-sdk';
import type { PluginRem, RNPlugin } from '@remnote/plugin-sdk';
import type { GalleryView } from './galleryPreferences';

type Side = 'above' | 'below';

async function siblingRows(plugin: RNPlugin, gallery: PluginRem): Promise<PluginRem[]> {
  if (gallery.parent !== null) {
    const parent = await plugin.rem.findOne(gallery.parent);
    if (!parent) throw Error('Die übergeordnete RemNote-Zeile fehlt.');
    return parent.getChildrenRem();
  }
  const siblings = await gallery.siblingRem();
  if (siblings.some(rem => rem._id === gallery._id)) return siblings;
  const position = await gallery.positionAmongstSiblings();
  if (position === undefined || !Number.isInteger(position) || position < 0 || position > siblings.length)
    throw Error('Die Position der Galerie konnte nicht ermittelt werden.');
  const rows = [...siblings];
  rows.splice(position, 0, gallery);
  return rows;
}

async function insertDivider(plugin: RNPlugin, galleryId: string, side: Side) {
  const gallery = await plugin.rem.findOne(galleryId);
  if (!gallery) throw Error('Galerie nicht gefunden.');
  const rows = await siblingRows(plugin, gallery);
  const index = rows.findIndex(rem => rem._id === galleryId);
  if (index < 0) throw Error('Die Galerie wurde verschoben.');
  const neighbor = rows[index + (side === 'above' ? -1 : 1)];
  if (neighbor && await neighbor.hasPowerup(BuiltInPowerupCodes.Divider)) return;

  // Apply RemNote's built-in divider Powerup, equivalent to typing three hyphens.
  const divider = await plugin.rem.createRem();
  if (!divider) throw Error('Die Trennlinie konnte nicht erstellt werden.');
  await divider.addPowerup(BuiltInPowerupCodes.Divider);
  if (!(await divider.hasPowerup(BuiltInPowerupCodes.Divider)))
    throw Error('RemNote konnte die Zeile nicht als Trennlinie markieren.');

  // Re-read siblings because creating a Rem or inserting the first separator may
  // change the position of the gallery. Exclude the new row if already a sibling.
  const current = await plugin.rem.findOne(galleryId);
  if (!current || current.parent !== gallery.parent) throw Error('Die Galerie wurde verschoben.');
  const currentRows = (await siblingRows(plugin, current)).filter(row => row._id !== divider._id);
  const currentIndex = currentRows.findIndex(row => row._id === galleryId);
  if (currentIndex < 0) throw Error('Die Position der Galerie konnte nicht ermittelt werden.');
  await divider.setParent(current.parent, currentIndex + (side === 'below' ? 1 : 0));
  const updated = await plugin.rem.findOne(galleryId);
  if (!updated) throw Error('Galerie nicht gefunden.');
  const updatedRows = await siblingRows(plugin, updated);
  const updatedIndex = updatedRows.findIndex(row => row._id === galleryId);
  if (updatedIndex < 0 || updatedRows[updatedIndex + (side === 'above' ? -1 : 1)]?._id !== divider._id)
    throw Error('RemNote konnte die Trennlinie nicht an der gewünschten Position einfügen.');
}

export async function insertGalleryDividers(plugin: RNPlugin, galleryId: string,
  view: Pick<GalleryView, 'dividerAbove' | 'dividerBelow'>) {
  const sides: Side[] = [];
  if (view.dividerAbove) sides.push('above');
  if (view.dividerBelow) sides.push('below');
  const failed: Side[] = [];
  for (const side of sides) {
    try {
      await insertDivider(plugin, galleryId, side);
    } catch {
      failed.push(side);
    }
  }
  if (failed.length) {
    const message = failed.length === 2
      ? 'Die Trennlinien oberhalb und unterhalb konnten nicht vollständig eingefügt werden.'
      : `Die Trennlinie ${failed[0] === 'above' ? 'oberhalb' : 'unterhalb'} konnte nicht eingefügt werden.`;
    await plugin.app.toast('Galerie eingefügt. ' + message);
  }
}
