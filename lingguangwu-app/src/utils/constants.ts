/** 后端 API 地址：dev 模式连本地后端，build 模式连线上域名 */
export const API_BASE = import.meta.env.DEV
  ? 'http://localhost:3001'
  : 'https://api.xueqintong.cn'

/** 本地存储 key */
export const TOKEN_KEY = 'lingguangwu_token'
export const USER_ID_KEY = 'lingguangwu_user_id'
