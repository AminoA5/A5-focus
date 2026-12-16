import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { kvStorage } from '@/platform/storage';

import {
  DEFAULT_UNLOCKED_ROOMS,
  buyNextShipStep,
  clampShipStage,
  normalizeUnlocked,
  unlockRoom,
  levelForXp,
  pipStageForLevel,
  rewardForFocus,
  type BuyResult,
  type RoomId,
  type UnlockResult,
  type PipStage,
  type Reward,
} from './domain';

type WorldState = {
  coins: number;
  xp: number;
  shipStage: number;
  unlockedRooms: RoomId[];
  totalFocusMs: number;
  /** Recently paid-out phases, so one phase can never pay twice. */
  claimedKeys: string[];
  /** Pays out a completed focus phase once per `key`. Returns the reward, or null if already paid. */
  grantFocus: (key: string, focusMs: number) => Reward | null;
  buyShipStep: () => BuyResult;
  buyRoom: (id: RoomId) => UnlockResult;
};

export const useWorldStore = create<WorldState>()(
  persist(
    (set, get) => ({
      coins: 0,
      xp: 0,
      shipStage: 0,
      unlockedRooms: [...DEFAULT_UNLOCKED_ROOMS],
      totalFocusMs: 0,
      claimedKeys: [],
      grantFocus: (key, focusMs) => {
        const s = get();
        if (s.claimedKeys.includes(key)) return null;
        const reward = rewardForFocus(focusMs);
        set({
          coins: s.coins + reward.coins,
          xp: s.xp + reward.xp,
          totalFocusMs: s.totalFocusMs + focusMs,
          claimedKeys: [...s.claimedKeys, key].slice(-30),
        });
        return reward;
      },
      buyShipStep: () => {
        const s = get();
        const result = buyNextShipStep(s.shipStage, s.coins);
        if (result.ok) set({ shipStage: result.stage, coins: result.coins });
        return result;
      },
      buyRoom: (id) => {
        const s = get();
        const result = unlockRoom(s.unlockedRooms, s.coins, id);
        if (result.ok) set({ unlockedRooms: result.unlocked, coins: result.coins });
        return result;
      },
    }),
    {
      name: 'afivefocus.world.v1',
      storage: kvStorage,
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<WorldState>;
        return {
          ...current,
          coins: Math.max(0, Number(p.coins) || 0),
          xp: Math.max(0, Number(p.xp) || 0),
          shipStage: clampShipStage(Number(p.shipStage) || 0),
          unlockedRooms: normalizeUnlocked(p.unlockedRooms),
          totalFocusMs: Math.max(0, Number(p.totalFocusMs) || 0),
          claimedKeys: Array.isArray(p.claimedKeys) ? p.claimedKeys.map(String) : [],
        };
      },
    },
  ),
);

export function selectLevel(s: Pick<WorldState, 'xp'>): number {
  return levelForXp(s.xp);
}
export function selectPipStage(s: Pick<WorldState, 'xp'>): PipStage {
  return pipStageForLevel(levelForXp(s.xp));
}
