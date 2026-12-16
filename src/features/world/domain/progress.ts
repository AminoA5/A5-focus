/**
 * Rewards and levelling. A focus phase only pays out when it is completed in full, so the
 * reward cannot be farmed by starting and stopping.
 */
export const COINS_PER_FOCUS_MINUTE = 1;
export const XP_PER_FOCUS_MINUTE = 2;

export type Reward = { coins: number; xp: number };

export function rewardForFocus(focusMs: number): Reward {
  const minutes = Math.max(0, Math.floor(focusMs / 60_000));
  return { coins: minutes * COINS_PER_FOCUS_MINUTE, xp: minutes * XP_PER_FOCUS_MINUTE };
}

/** Level 1 at 0 XP, level 5 at 400 XP (200 focus minutes), level 10 at 2025 XP. */
export function levelForXp(xp: number): number {
  return Math.floor(Math.sqrt(Math.max(0, xp) / 25)) + 1;
}

export function xpForLevel(level: number): number {
  return 25 * (Math.max(1, level) - 1) ** 2;
}

/** Progress 0..1 through the current level. */
export function levelProgress(xp: number): number {
  const level = levelForXp(xp);
  const from = xpForLevel(level);
  const to = xpForLevel(level + 1);
  return Math.min(1, Math.max(0, (xp - from) / (to - from)));
}

export type PipStage = 0 | 1 | 2 | 3;

export const PIP_STAGES: readonly { stage: PipStage; name: string; level: number }[] = [
  { stage: 0, name: 'Pup', level: 1 },
  { stage: 1, name: 'Scholar', level: 5 },
  { stage: 2, name: 'Captain', level: 10 },
  { stage: 3, name: 'Legend', level: 25 },
];

export function pipStageForLevel(level: number): PipStage {
  let result: PipStage = 0;
  for (const s of PIP_STAGES) if (level >= s.level) result = s.stage;
  return result;
}
