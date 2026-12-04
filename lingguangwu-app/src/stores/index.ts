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
  const candidatePool = ref<DisplayCard[]>([])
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

  /** 候选池 = 全量未删除卡片（复用仓库页的 /cards 接口） */
  async function loadCandidatePool() {
    try {
      const list = await api.get<any[]>('/cards')
      candidatePool.value = (Array.isArray(list) ? list : [])
        .filter((c: any) => !c.deletedAt)
        .map(normalize)
    } catch (e) {
      console.error('候选池加载失败', e)
      candidatePool.value = []
    }
  }

  /** 就地更新卡片内容（编辑保存后保持当前组与翻面状态） */
  function updateCardContent(id: string, content: string) {
    const inCards = cards.value.find((c) => c.id === id)
    if (inCards) inCards.content = content
    const inPool = candidatePool.value.find((c) => c.id === id)
    if (inPool) inPool.content = content
  }

  /** 无限洗牌：纯随机，不排除已刷过的卡片 */
  function shuffleLocal() {
    if (candidatePool.value.length < 5) {
      uni.showToast({ title: '候选卡片不足 5 张', icon: 'none' })
      return false
    }
    const pool = [...candidatePool.value]
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[pool[i], pool[j]] = [pool[j], pool[i]]
    }
    cards.value = pool.slice(0, 5)
    groupVersion.value += 1
    return true
  }

  async function fetchToday() {
    loading.value = true
    try {
      await loadCandidatePool()
      if (candidatePool.value.length < 5) {
        insufficient.value = true
        reason.value = 'insufficient'
        tip.value = '需要 5 条卡片才能开始随机推送'
        cards.value = []
      } else {
        insufficient.value = false
        reason.value = 'ok'
        tip.value = ''
        shuffleLocal()
      }
      groupVersion.value += 1
    } finally {
      loading.value = false
    }
  }

  return {
    cards, candidatePool, insufficient, reason, tip, loading, groupVersion,
    fetchToday, loadCandidatePool, shuffleLocal, updateCardContent,
  }
})
