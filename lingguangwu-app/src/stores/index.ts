import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { TOKEN_KEY, USER_ID_KEY } from '../utils/constants'
import { api } from '../api'
import { pickFromPool } from '../utils/random'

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
  tier: number
  ideaCount: number
}

export const useTodayStore = defineStore('today', () => {
  const cards = ref<DisplayCard[]>([])
  const candidatePool = ref<any[]>([])
  const insufficient = ref(false)
  const tip = ref('')
  const loading = ref(false)
  const groupVersion = ref(0)

  function normalize(raw: any): DisplayCard {
    return {
      id: raw.id,
      content: raw.content || raw.excerpt || '',
      tier: raw.cardTier ?? 0,
      ideaCount: raw.ideaCount ?? 0,
    }
  }

  async function fetchToday() {
    loading.value = true
    try {
      const res = await api.get<any>('/today')
      if (res?.insufficient) {
        insufficient.value = true
        tip.value = res.tip || ''
        cards.value = []
        candidatePool.value = []
      } else {
        insufficient.value = false
        tip.value = ''
        cards.value = (res?.cards || []).map(normalize)
        candidatePool.value = res?.candidatePool || []
      }
      groupVersion.value += 1
    } finally {
      loading.value = false
    }
  }

  async function refreshToday() {
    loading.value = true
    try {
      const res = await api.post<any>('/today/refresh')
      if (res?.insufficient) {
        insufficient.value = true
        tip.value = res.tip || ''
        cards.value = []
        candidatePool.value = []
      } else {
        insufficient.value = false
        tip.value = ''
        cards.value = (res?.cards || []).map(normalize)
        candidatePool.value = res?.candidatePool || []
      }
      groupVersion.value += 1
    } finally {
      loading.value = false
    }
  }

  function shuffleLocal() {
    if (candidatePool.value.length < 5) {
      uni.showToast({ title: '候选卡片不足', icon: 'none' })
      return
    }
    const picked = [...candidatePool.value].sort(() => Math.random() - 0.5).slice(0, 5)
    cards.value = picked.map((c: any) => ({
      id: c.id,
      content: c.excerpt || '',
      tier: c.cardTier ?? 0,
      ideaCount: 0,
    }))
    groupVersion.value += 1
  }

  return {
    cards, candidatePool, insufficient, tip, loading, groupVersion,
    fetchToday, refreshToday, shuffleLocal,
  }
})
