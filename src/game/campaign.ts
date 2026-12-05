import {CampaignProgress, LevelId} from './types';

const STORAGE_KEY = 'oddly_fresh_campaign_progress_v1';

export function createDefaultCampaignProgress(): CampaignProgress {
  return {
    unlockedLevel: 1,
    completedLevels: [],
  };
}

function normalizeProgress(raw: Partial<CampaignProgress> | null | undefined): CampaignProgress {
  const completedSet = new Set<LevelId>();
  if (Array.isArray(raw?.completedLevels)) {
    for (const id of raw.completedLevels) {
      if (id === 1 || id === 2 || id === 3) {
        completedSet.add(id);
      }
    }
  }

  let unlocked: LevelId = 1;
  if (raw?.unlockedLevel === 2 || raw?.unlockedLevel === 3) {
    unlocked = raw.unlockedLevel;
  }
  if (completedSet.has(1) && unlocked < 2) unlocked = 2;
  if (completedSet.has(2) && unlocked < 3) unlocked = 3;

  return {
    unlockedLevel: unlocked,
    completedLevels: ([1, 2, 3] as LevelId[]).filter((id) => completedSet.has(id)),
  };
}

export function loadCampaignProgress(): CampaignProgress {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createDefaultCampaignProgress();
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultCampaignProgress();
    return normalizeProgress(JSON.parse(raw) as Partial<CampaignProgress>);
  } catch {
    return createDefaultCampaignProgress();
  }
}

export function saveCampaignProgress(progress: CampaignProgress): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizeProgress(progress)));
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function markLevelCompleted(
  progress: CampaignProgress,
  levelId: LevelId,
): CampaignProgress {
  const completedSet = new Set<LevelId>(progress.completedLevels);
  completedSet.add(levelId);

  const nextUnlocked: LevelId =
    levelId === 1
      ? Math.max(progress.unlockedLevel, 2) as LevelId
      : levelId === 2
        ? Math.max(progress.unlockedLevel, 3) as LevelId
        : progress.unlockedLevel;

  return normalizeProgress({
    unlockedLevel: nextUnlocked,
    completedLevels: Array.from(completedSet),
  });
}

export function isLevelUnlocked(progress: CampaignProgress, levelId: LevelId): boolean {
  return levelId <= progress.unlockedLevel;
}

export function isLevelCompleted(progress: CampaignProgress, levelId: LevelId): boolean {
  return progress.completedLevels.includes(levelId);
}
