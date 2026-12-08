import { request } from "./client";

/** One card the student has answered: `knew` is what they said about it. */
export type RatingInput = {
  cardId: string;
  knew: boolean;
};

/** A whole round in one request, as #29 asks: never one request per card. */
export function recordRatings(
  ratings: RatingInput[],
): Promise<{ recorded: number }> {
  return request<{ recorded: number }>("/api/practice/ratings", {
    method: "POST",
    body: JSON.stringify({ ratings }),
  });
}
