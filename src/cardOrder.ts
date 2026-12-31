export function orderCards<T extends { id: string }>(cards: T[], order: unknown): T[] {
  if (!Array.isArray(order)) return cards;
  const remaining = new Map(cards.map(card => [card.id, card]));
  const sorted: T[] = [];
  for (const id of order) {
    const card = remaining.get(id);
    if (card) {
      sorted.push(card);
      remaining.delete(id);
    }
  }
  return [...sorted, ...remaining.values()];
}

export type DropSide = 'before' | 'after';

export function moveCard<T extends { id: string }>(cards: T[], source: string, target: string, side: DropSide): T[] {
  const from = cards.findIndex(card => card.id === source);
  const to = cards.findIndex(card => card.id === target);
  if (from < 0 || to < 0 || from === to) return cards;
  const position = to - (from < to ? 1 : 0) + (side === 'after' ? 1 : 0);
  if (position === from) return cards;
  const next = [...cards];
  const [card] = next.splice(from, 1);
  next.splice(position, 0, card);
  return next;
}
