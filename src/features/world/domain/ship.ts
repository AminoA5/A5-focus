/**
 * Ship restoration: a linear list of repair steps bought with coins.
 * `stage` = how many steps are done (0 = the wreck, SHIP_STEPS.length = fully furnished).
 */
export type ShipStepId =
  'scrub-deck' | 'patch-holes' | 'new-mast' | 'sew-sails' | 'paint-hull' | 'furnish';

export type ShipStep = { id: ShipStepId; title: string; blurb: string; cost: number };

export const SHIP_STEPS: readonly ShipStep[] = [
  { id: 'scrub-deck', title: 'Scrub the deck', blurb: 'Clear the moss and old crates.', cost: 100 },
  {
    id: 'patch-holes',
    title: 'Patch the holes',
    blurb: 'Fresh planks over every hole.',
    cost: 250,
  },
  { id: 'new-mast', title: 'Raise a new mast', blurb: 'A tall, straight mast.', cost: 600 },
  { id: 'sew-sails', title: 'Sew the sails', blurb: 'White sails to catch the wind.', cost: 400 },
  { id: 'paint-hull', title: 'Paint the hull', blurb: 'A bright red coat of paint.', cost: 500 },
  {
    id: 'furnish',
    title: 'Furnish the cabin',
    blurb: 'Lanterns, plants and a study corner.',
    cost: 800,
  },
];

export const SHIP_MAX_STAGE = SHIP_STEPS.length;

export type BuyResult =
  | { ok: true; stage: number; coins: number }
  | { ok: false; reason: 'complete' | 'not-enough-coins'; missing: number };

/** The next step to buy, or null when the ship is finished. */
export function nextShipStep(stage: number): ShipStep | null {
  return SHIP_STEPS[stage] ?? null;
}

/** Buy the next repair step. Pure: returns the new stage and coin balance, or why it failed. */
export function buyNextShipStep(stage: number, coins: number): BuyResult {
  const step = nextShipStep(stage);
  if (!step) return { ok: false, reason: 'complete', missing: 0 };
  if (coins < step.cost)
    return { ok: false, reason: 'not-enough-coins', missing: step.cost - coins };
  return { ok: true, stage: stage + 1, coins: coins - step.cost };
}

export function clampShipStage(stage: number): number {
  if (!Number.isFinite(stage)) return 0;
  return Math.min(SHIP_MAX_STAGE, Math.max(0, Math.floor(stage)));
}
