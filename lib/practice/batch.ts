/**
 * Turns a finished round into the batch `POST /api/practice/ratings` expects.
 *
 * `ratings[i]` belongs to `cards[i]`: cards are answered front to back, and a
 * mid-session reshuffle only moves what is still ahead of the reader. Kept out of
 * the component so that invariant can be tested rather than trusted.
 */
export function ratingsBatch(
  cards: readonly { id: string }[],
  ratings: readonly ("knew" | "missed")[],
): { cardId: string; knew: boolean }[] {
  // Never past the end of either list: a round abandoned halfway has fewer
  // ratings than cards, and an empty deck has neither.
  const answered = Math.min(cards.length, ratings.length);

  return cards.slice(0, answered).map((card, position) => ({
    cardId: card.id,
    knew: ratings[position] === "knew",
  }));
}
