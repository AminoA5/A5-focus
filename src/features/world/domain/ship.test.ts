import { buyNextShipStep, clampShipStage, nextShipStep, SHIP_MAX_STAGE, SHIP_STEPS } from './ship';

describe('ship repair', () => {
  it('starts as a wreck with the cheapest step next', () => {
    expect(nextShipStep(0)?.id).toBe('scrub-deck');
  });

  it('buys a step and deducts its cost', () => {
    expect(buyNextShipStep(0, 150)).toEqual({ ok: true, stage: 1, coins: 50 });
  });

  it('refuses when coins are short and says by how much', () => {
    expect(buyNextShipStep(2, 100)).toEqual({
      ok: false,
      reason: 'not-enough-coins',
      missing: SHIP_STEPS[2]!.cost - 100,
    });
  });

  it('refuses once the ship is complete', () => {
    expect(nextShipStep(SHIP_MAX_STAGE)).toBeNull();
    expect(buyNextShipStep(SHIP_MAX_STAGE, 99999)).toEqual({
      ok: false,
      reason: 'complete',
      missing: 0,
    });
  });

  it('clamps corrupt stages', () => {
    expect(clampShipStage(-3)).toBe(0);
    expect(clampShipStage(99)).toBe(SHIP_MAX_STAGE);
    expect(clampShipStage(NaN)).toBe(0);
  });
});
