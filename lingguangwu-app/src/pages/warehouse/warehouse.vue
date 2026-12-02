<template>
  <view class="page">
    <!-- 状态栏占位 -->
    <view class="status-bar" :style="{ height: statusBarHeight + 'rpx' }"></view>
    <view class="appbar" :style="{ paddingRight: capsuleGap + 'rpx' }">
      <view class="brand-group">
        <text class="brand">灵 光 晤</text>
        <help-tip />
      </view>
      <view class="gear-btn" @tap="goSettings"></view>
    </view>

    <!-- 固定筛选栏：标签 + 搜索，不随卡片列表滚动 -->
    <view class="repo-fixed">
      <view class="repo-tabs">
        <view
          v-for="(tab, idx) in tabs"
          :key="idx"
          class="repo-tab"
          :class="{ active: currentFilter === idx }"
          @tap="onFilter(idx)"
        >
          <text class="tab-label">{{ tab.label }}</text>
          <text class="tab-count">{{ counts[idx] }}</text>
        </view>
      </view>

      <view class="search-bar">
        <input
          class="search-input"
          v-model="keyword"
          placeholder="搜索卡片关键词"
          placeholder-style="color:#B0A69B"
          confirm-type="search"
        />
        <text v-if="keyword" class="search-clear" @tap="keyword = ''">×</text>
      </view>
    </view>

    <scroll-view class="content" scroll-y>
      <view v-if="groupedCards.length === 0" class="idea-empty">
        {{ keyword.trim() ? '没有找到匹配的卡片。' : '这一类暂时没有卡片。' }}
      </view>

      <view v-for="group in groupedCards" :key="group.date" class="group-block">
        <view class="group-head">
          <text class="group-title">{{ group.date }} · {{ group.cards.length }} 张</text>
          <text class="group-arrow">›</text>
        </view>
        <view class="card-grid">
          <view
            v-for="(card, idx) in group.cards"
            :key="card.id"
            class="repo-card"
            :class="{ trash: currentFilter === 1, tilt: idx % 3 === 1, 'tilt-r': idx % 3 === 2 }"
            @tap="onCardTap(card)"
          >
            <text class="repo-text">{{ card.content }}</text>
            <view v-if="currentFilter === 1" class="repo-actions">
              <text class="mini-btn" @tap.stop="onRestore(card.id)">恢复</text>
              <text class="mini-btn danger" @tap.stop="onPurge(card.id)">永久删除</text>
            </view>
          </view>
        </view>
      </view>
    </scroll-view>

    <card-modal
      :visible="modalVisible"
      :card="modalCard"
      @close="modalVisible = false"
      @updated="loadData"
    />
    <my-tab-bar :current="1" />
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onShow, onPullDownRefresh } from '@dcloudio/uni-app'
import { api } from '../../api'
import CardModal from '../../components/card-modal/card-modal.vue'
import HelpTip from '../../components/help-tip/help-tip.vue'

const sysInfo = uni.getSystemInfoSync()
const statusBarHeight = Math.round((sysInfo.statusBarHeight ?? 20) * 750 / sysInfo.windowWidth)
const menuBtn = typeof uni.getMenuButtonBoundingClientRect === 'function' ? uni.getMenuButtonBoundingClientRect() : null
const capsuleGap = menuBtn?.left ? Math.round((sysInfo.windowWidth - menuBtn.left) * 750 / sysInfo.windowWidth) + 16 : 210

const tabs = [{ label: '全部卡片' }, { label: '回收站' }]
const counts = ref([0, 0])
const currentFilter = ref(0)
const keyword = ref('')
const allCards = ref<any[]>([])
const trashCards = ref<any[]>([])
const modalVisible = ref(false)
const modalCard = ref<any>(null)

onShow(() => { loadData() })
onPullDownRefresh(async () => {
  await loadData()
  uni.stopPullDownRefresh()
})

async function loadData() {
  try {
    const [stats, cards, trash] = await Promise.all([
      api.get<any>('/warehouse/stats'),
      api.get<any[]>('/cards'),
      api.get<any[]>('/cards?group=trash'),
    ])
    const c = stats?.counts || {}
    counts.value = [c.total || 0, c.trash || 0]
    allCards.value = Array.isArray(cards) ? cards : []
    trashCards.value = Array.isArray(trash) ? trash : []
  } catch (e) {
    console.error('仓库加载失败', e)
  }
}

const groupedCards = computed(() => {
  const isTrash = currentFilter.value === 1
  const source = isTrash ? trashCards.value : allCards.value
  const kw = keyword.value.trim().toLowerCase()
  const list = source.filter((card) => {
    if (isTrash ? !card.deletedAt : !!card.deletedAt) return false
    if (!kw) return true
    return (card.content || '').toLowerCase().includes(kw)
  })
  list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
  const groups: { date: string; cards: any[] }[] = []
  for (const card of list) {
    const date = (card.cardDate || '').slice(0, 10)
    const found = groups.find((g) => g.date === date)
    if (found) found.cards.push(card)
    else groups.push({ date, cards: [card] })
  }
  return groups
})

function onFilter(idx: number) { currentFilter.value = idx }
function onCardTap(card: any) {
  if (currentFilter.value === 1) return
  modalCard.value = {
    id: card.id,
    content: card.content,
    createdAt: card.createdAt,
  }
  modalVisible.value = true
}
async function onRestore(id: string) {
  await api.post(`/cards/${id}/restore`)
  uni.showToast({ title: '已恢复', icon: 'success' })
  loadData()
}
async function onPurge(id: string) {
  uni.showModal({
    title: '永久删除', content: '此操作不可撤销，确定吗？',
    success: async (r) => {
      if (r.confirm) {
        await api.delete(`/cards/${id}/purge`)
        uni.showToast({ title: '已永久删除', icon: 'success' })
        loadData()
      }
    },
  })
}
function goSettings() { uni.navigateTo({ url: '/pages/settings/settings' }) }
</script>

<style scoped>
.status-bar { flex: none; background: #FAF7F0; }
.page {
  height: 100vh; display: flex; flex-direction: column;
  background: #FAF7F0; padding-bottom: 116rpx; box-sizing: border-box;
}
.appbar {
  height: 96rpx; flex: none; display: flex; align-items: center; justify-content: space-between;
  padding: 0 32rpx; border-bottom: 1rpx solid #EFE9DE; background: #FAF7F0;
}
.brand { font-size: 34rpx; font-weight: 400; letter-spacing: 8rpx; color: #332922; }
.brand-group { display: flex; align-items: center; }
.help-tip { margin-left: 8rpx; }
.gear-btn {
  width: 36rpx; height: 36rpx;
  background-image: url("data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9IiM4QjgxNzYiIHN0cm9rZS13aWR0aD0iMS41Ij48Y2lyY2xlIGN4PSIxMiIgY3k9IjEyIiByPSIzIi8+PHBhdGggZD0iTTEyIDN2Mk0xMiAxOXYyTTIxIDEyaC0yTTUgMTJIM00xOC40IDUuNmwtMS40IDEuNE03IDE3bC0xLjQgMS40TTE4LjQgMTguNCAxNyAxN003IDcgNS42IDUuNiIvPjwvc3ZnPg==");
  background-size: contain; background-repeat: no-repeat; background-position: center;
}
.repo-fixed {
  flex: none; display: flex; flex-direction: column;
  width: 100%; box-sizing: border-box;
  padding: 32rpx 32rpx 0; background: #FAF7F0;
}
.content {
  flex: 1; min-height: 0;
  padding: 0 32rpx 48rpx; box-sizing: border-box; width: 100%;
}

/* 两栏：全部 / 回收站 */
.repo-tabs {
  display: flex; margin: 8rpx 0 24rpx;
  border: 2rpx solid #EFE9DE; border-radius: 16rpx;
  overflow: hidden; background: #FBF8F1; box-sizing: border-box;
}
.repo-tab {
  flex: 1; min-width: 0; border: 0; border-right: 2rpx solid #EFE9DE;
  background: transparent; padding: 16rpx 8rpx 8rpx;
  display: flex; flex-direction: column; align-items: center; box-sizing: border-box;
}
.repo-tab:last-child { border-right: 0; }
.tab-label { font-size: 24rpx; color: #6E6154; margin-bottom: 8rpx; }
.tab-count { font-size: 24rpx; font-weight: 600; color: #332922; }
.repo-tab.active { background: #F6E2CB; }
.repo-tab.active .tab-label, .repo-tab.active .tab-count { color: #B87A3F; }

/* 搜索：复用 .seed-input 的边框/圆角/占位色（原型 283-289 行，1px=2rpx） */
.search-bar {
  display: flex; align-items: center;
  width: 100%; box-sizing: border-box;
  padding: 0 24rpx;
  border: 1rpx solid #E7DFD1; border-radius: 24rpx;
  background: #FFFFFF;
}
.search-input {
  flex: 1; min-width: 0;
  font-size: 28rpx; color: #332922;
  height: 80rpx;
}
.search-clear {
  flex: none; font-size: 32rpx; line-height: 1; color: #B0A69B;
  padding: 0 4rpx 0 16rpx;
}

/* 分组：原型 364-369 行 */
.group-head {
  display: flex; justify-content: space-between; align-items: center;
  font-size: 24rpx; color: #8C8177; padding: 32rpx 8rpx 24rpx;
  border-bottom: 2rpx solid #EFE9DE; margin-bottom: 24rpx;
}
.group-title { font-size: 24rpx; color: #8C8177; }
.group-arrow { font-size: 34rpx; color: #A89E94; }

/* 网格：原型 grid repeat(3,1fr) gap10px
   小程序规范：flex-wrap + 百分比 + margin，不用 gap/calc，留余量防溢出 */
.card-grid { display: flex; flex-wrap: wrap; width: 100%; box-sizing: border-box; }
.repo-card {
  position: relative;
  width: 31%;
  margin-right: 3.5%;
  margin-bottom: 24rpx;
  box-sizing: border-box;
  min-height: 240rpx;
  border: 2rpx solid rgba(255,255,255,0.6); border-radius: 24rpx;
  padding: 16rpx 16rpx 48rpx;
  backdrop-filter: blur(32rpx) saturate(1.15);
  box-shadow: 0 12rpx 36rpx rgba(60,45,30,0.08), inset 0 2rpx 0 rgba(255,255,255,0.65);
  font-size: 24rpx; line-height: 1.6; overflow: hidden; min-width: 0; word-break: break-word; overflow-wrap: break-word;
}
.repo-card:nth-child(3n) { margin-right: 0; }
.repo-card { background: rgba(255,253,248,0.72); color: #4A3F35; }
.repo-card.tilt { transform: rotate(-1deg); }
.repo-card.tilt-r { transform: rotate(1deg); }
.repo-card.trash { padding-bottom: 72rpx; }
.repo-text {
  display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden;
}
.repo-actions { position: absolute; left: 16rpx; right: 16rpx; bottom: 16rpx; display: flex; gap: 16rpx; }
.mini-btn {
  flex: 1; min-width: 0; font-size: 24rpx; line-height: 1.2; text-align: center;
  padding: 8rpx; border: 2rpx solid currentColor; border-radius: 8rpx;
  background: rgba(255,255,255,0.72); color: inherit;
}
.mini-btn.danger { color: #9A5A4D; }
.idea-empty { font-size: 24rpx; color: #B0A69B; padding: 64rpx 48rpx; text-align: center; }
</style>
