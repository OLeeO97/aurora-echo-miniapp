export const DAILY_COUNT = 5;
export const CANDIDATE_THRESHOLD = 5;
export const IDEA_MAX_LEN = 200;
export const INSUFFICIENT_TIP = '需要 5 条卡片才能开始随机推送';

export function deriveTier(ideaCount: number): 0 | 1 | 2 {
  if (ideaCount === 0) return 0;
  if (ideaCount <= 4) return 1;
  return 2;
}
