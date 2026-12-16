import { DEFAULT_UNLOCKED_ROOMS, normalizeUnlocked, unlockRoom } from './house';

describe('house rooms', () => {
  it('starts with study and bedroom open', () => {
    expect(DEFAULT_UNLOCKED_ROOMS).toEqual(['study', 'bedroom']);
  });
  it('opens a room and spends its cost', () => {
    expect(unlockRoom(['study', 'bedroom'], 700, 'kitchen')).toEqual({
      ok: true,
      unlocked: ['study', 'bedroom', 'kitchen'],
      coins: 100,
    });
  });
  it('reports missing coins', () => {
    expect(unlockRoom(['study', 'bedroom'], 100, 'library')).toEqual({
      ok: false,
      reason: 'not-enough-coins',
      missing: 800,
    });
  });
  it('refuses a room that is already open', () => {
    expect(unlockRoom(['study', 'bedroom'], 999, 'study')).toMatchObject({
      ok: false,
      reason: 'already-unlocked',
    });
  });
  it('cleans corrupt saved data', () => {
    expect(normalizeUnlocked(['kitchen', 'garage', 7, 'kitchen'])).toEqual([
      'study',
      'bedroom',
      'kitchen',
    ]);
    expect(normalizeUnlocked(undefined)).toEqual(['study', 'bedroom']);
  });
});
