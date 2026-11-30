/** 后端 API 地址：dev 模式连本地后端，build 模式连线上域名 */
export const API_BASE = import.meta.env.DEV
  ? 'http://localhost:3001'
  : 'https://api.xueqintong.cn'

/** 本地存储 key */
export const TOKEN_KEY = 'lingguangwu_token'
export const USER_ID_KEY = 'lingguangwu_user_id'

/** 每日卡片固定 5 张 */
export const DAILY_COUNT = 5

/** 候选硬门槛 */
export const CANDIDATE_THRESHOLD = 5

/** 新想法最大字数 */
export const IDEA_MAX_LEN = 200

/** 候选不足提示文案 */
export const INSUFFICIENT_TIP = '需要 5 条卡片才能开始随机推送'

/** 默认配置 */
export const CONFIG_DEFAULTS = {
  rangeDays: 90,
  includeToday: true,
  dedupeDays: 7,
}

/** 分类派生：按 idea 条数返回 tier */
export function deriveTier(ideaCount: number): 0 | 1 | 2 {
  if (ideaCount === 0) return 0
  if (ideaCount < 5) return 1
  return 2
}

/** 三档配色（供前端视觉映射） */
export const TIER_STYLES = {
  0: { name: '新生卡', bg: 'rgba(250, 248, 245, 0.7)', shape: '△' },
  1: { name: '生长卡', bg: 'rgba(255, 220, 190, 0.7)', shape: '◇' },
  2: { name: '成熟卡', bg: 'rgba(45, 40, 38, 0.85)', shape: '❄' },
} as const
