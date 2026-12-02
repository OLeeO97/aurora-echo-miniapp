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

/** 候选不足提示文案 */
export const INSUFFICIENT_TIP = '需要 5 条卡片才能开始随机推送'

/** 默认配置 */
export const CONFIG_DEFAULTS = {
  rangeDays: 90,
  includeToday: true,
  dedupeDays: 7,
}
