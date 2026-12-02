import { API_BASE, TOKEN_KEY } from '../utils/constants'

interface RequestOptions {
  url: string
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  data?: any
  needAuth?: boolean
}

/** 统一请求封装 */
export function request<T = any>(options: RequestOptions): Promise<T> {
  const { url, method = 'GET', data, needAuth = true } = options

  const header: Record<string, string> = {
    'Content-Type': 'application/json',
  }

  if (needAuth) {
    const token = uni.getStorageSync(TOKEN_KEY)
    if (token) {
      header['Authorization'] = `Bearer ${token}`
    }
  }

  console.log('[API 请求]', method, `${API_BASE}${url}`, '参数:', data, '带token:', needAuth)

  return new Promise((resolve, reject) => {
    uni.request({
      url: `${API_BASE}${url}`,
      method: method as 'GET' | 'POST' | 'PUT' | 'DELETE',
      data,
      header,
      success: (res) => {
        const status = res.statusCode
        console.log('[API 响应]', method, url, '状态:', status, '数据:', res.data)
        if (status >= 200 && status < 300) {
          resolve(res.data as T)
        } else if (status === 401) {
          // token 失效：清除本地并跳转登录页
          uni.removeStorageSync(TOKEN_KEY)
          uni.reLaunch({ url: '/pages/login/login' })
          reject(new Error('登录已过期'))
        } else {
          const msg = (res.data as any)?.message || `请求失败（${status}）`
          uni.showToast({ title: msg, icon: 'none' })
          reject(new Error(msg))
        }
      },
      fail: (err) => {
        console.error('[API 失败]', method, url, err)
        uni.showToast({ title: '网络异常，请稍后重试', icon: 'none' })
        reject(err)
      },
    })
  })
}

/** 便捷方法 */
export const api = {
  get: <T = any>(url: string, needAuth = true) =>
    request<T>({ url, method: 'GET', needAuth }),

  post: <T = any>(url: string, data?: any, needAuth = true) =>
    request<T>({ url, method: 'POST', data, needAuth }),

  put: <T = any>(url: string, data?: any) =>
    request<T>({ url, method: 'PUT', data }),

  patch: <T = any>(url: string, data?: any) =>
    request<T>({ url, method: 'PATCH', data }),

  delete: <T = any>(url: string) =>
    request<T>({ url, method: 'DELETE' }),
}
