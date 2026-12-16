/** House rooms: Study and Bedroom are free; the others are opened with coins. */
export type RoomId = 'study' | 'bedroom' | 'kitchen' | 'library';

export type Room = { id: RoomId; name: string; blurb: string; cost: number };

export const ROOMS: readonly Room[] = [
  { id: 'study', name: 'Study', blurb: 'A desk, a shelf of books and a rug.', cost: 0 },
  { id: 'bedroom', name: 'Bedroom', blurb: 'A cozy bed for Pip to rest.', cost: 0 },
  { id: 'kitchen', name: 'Kitchen', blurb: 'Snacks for long study nights.', cost: 600 },
  { id: 'library', name: 'Library', blurb: 'Shelves for every subject.', cost: 900 },
];

export const DEFAULT_UNLOCKED_ROOMS: readonly RoomId[] = ['study', 'bedroom'];

export type UnlockResult =
  | { ok: true; unlocked: RoomId[]; coins: number }
  | {
      ok: false;
      reason: 'already-unlocked' | 'not-enough-coins' | 'unknown-room';
      missing: number;
    };

export function isRoomId(value: unknown): value is RoomId {
  return ROOMS.some((r) => r.id === value);
}

/** Keep only known rooms and always include the free ones. */
export function normalizeUnlocked(value: unknown): RoomId[] {
  const set = new Set<RoomId>(DEFAULT_UNLOCKED_ROOMS);
  if (Array.isArray(value)) for (const v of value) if (isRoomId(v)) set.add(v);
  return ROOMS.map((r) => r.id).filter((id) => set.has(id));
}

export function unlockRoom(unlocked: readonly RoomId[], coins: number, id: RoomId): UnlockResult {
  const room = ROOMS.find((r) => r.id === id);
  if (!room) return { ok: false, reason: 'unknown-room', missing: 0 };
  if (unlocked.includes(id)) return { ok: false, reason: 'already-unlocked', missing: 0 };
  if (coins < room.cost)
    return { ok: false, reason: 'not-enough-coins', missing: room.cost - coins };
  return { ok: true, unlocked: normalizeUnlocked([...unlocked, id]), coins: coins - room.cost };
}
