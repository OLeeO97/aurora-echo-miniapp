import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { TOKEN_KEY, USER_ID_KEY } from '../utils/constants'
import { api } from '../api'

export const useUserStore = defineStore('user', () => {
  const token = ref<string>(uni.getStorageSync(TOKEN_KEY) || '')
  const userId = ref<string>(uni.getStorageSync(USER_ID_KEY) || '')
  const isLoggedIn = computed(() => !!token.value)

  function setToken(newToken: string) {
    token.value = newToken
    uni.setStorageSync(TOKEN_KEY, newToken)
  }
  function logout() {
    token.value = ''
    userId.value = ''
    uni.removeStorageSync(TOKEN_KEY)
    uni.removeStorageSync(USER_ID_KEY)
  }
  async function wechatLogin(code: string) {
    const res = await api.post<{ token: string; userId: string }>(
      '/auth/wechat',
      { code },
      false,
    )
    setToken(res.token)
    userId.value = res.userId
    uni.setStorageSync(USER_ID_KEY, res.userId)
    return res
  }
  return { token, userId, isLoggedIn, setToken, logout, wechatLogin }
})

export interface DisplayCard {
  id: string
  content: string
  createdAt: string
}

export const useTodayStore = defineStore('today', () => {
  const cards = ref<DisplayCard[]>([])
  const insufficient = ref(false)
  const reason = ref('')
  const tip = ref('')
  const loading = ref(false)
  const groupVersion = ref(0)

  function normalize(raw: any): DisplayCard {
    return {
      id: raw.id,
      content: raw.content || raw.excerpt || '',
      createdAt: raw.createdAt || '',
    }
  }

  async function fetchToday() {
    loading.value = true
    try {
      const res = await api.get<any>('/today')
      if (res?.insufficient) {
        insufficient.value = true
        reason.value = res.reason || 'insufficient'
        tip.value = res.tip || ''
        cards.value = []
      } else {
        insufficient.value = false
        reason.value = 'ok'
        tip.value = ''
        cards.value = (res?.cards || []).map(normalize)
      }
      groupVersion.value += 1
    } finally {
      loading.value = false
    }
  }

  return {
    cards, insufficient, reason, tip, loading, groupVersion,
    fetchToday,
  }
})
