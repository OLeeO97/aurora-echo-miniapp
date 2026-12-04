<template>
  <view class="page">
    <!-- 状态栏占位 -->
    <view class="status-bar" :style="{ height: statusBarHeight + 'rpx' }"></view>
    <view class="header" :style="{ paddingRight: capsuleGap + 'rpx' }">
      <view class="brand-group">
        <text class="brand">灵 光 晤</text>
        <help-tip />
      </view>
      <view class="gear-btn" @tap="goSettings"></view>
    </view>

    <view class="content">
      <view v-if="todayStore.loading" class="state-view">
        <text class="state-text">加载中...</text>
      </view>

      <view v-else-if="todayStore.insufficient" class="state-view">
        <view class="empty-icon">✦</view>
        <text class="state-text">{{ todayStore.tip || '需要 5 道灵光才能开始随机推送' }}</text>
        <text class="state-hint">先去写 5 道灵光吧</text>
      </view>

      <view v-else class="cards-area">
        <view class="cards-stage">
          <view
            v-for="(card, idx) in todayStore.cards"
            :key="`${card.id}-${todayStore.groupVersion}`"
            class="card-slot"
            :class="{ exiting: idx < exitingCount, entering: idx >= enteringCount || idx === replacingIdx }"
            :style="slotStyle(idx)"
            @tap="onCardTap(idx)"
          >
            <fan-card
              :content="card.content"
              :flipped="flippedSet.includes(card.id)"
              :index="idx"
              :total="todayStore.cards.length"
            />
          </view>
        </view>

        <view class="again-wrap">
          <view class="again-btn" :class="{ loading: swapping || replacing }" @tap="onShuffle">
            <text class="again-icon">↻</text>
            <text>{{ swapping || replacing ? '处理中...' : '再来一组' }}</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 卡片弹层 -->
    <card-modal
      :visible="modalVisible"
      :card="modalCard"
      @close="modalVisible = false"
      @updated="onModalUpdated(modalCard, $event)"
      @deleted="onCardDeleted(modalCard, $event)"
    />

    <my-tab-bar :current="0" />
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted, nextTick } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { useTodayStore, useUserStore } from '../../stores'
import FanCard from '../../components/fan-card/fan-card.vue'
import CardModal from '../../components/card-modal/card-modal.vue'
import HelpTip from '../../components/help-tip/help-tip.vue'

const sysInfo = uni.getSystemInfoSync()
const statusBarHeight = Math.round((sysInfo.statusBarHeight ?? 20) * 750 / sysInfo.windowWidth)
const menuBtn = typeof uni.getMenuButtonBoundingClientRect === 'function' ? uni.getMenuButtonBoundingClientRect() : null
const capsuleGap = menuBtn?.left ? Math.round((sysInfo.windowWidth - menuBtn.left) * 750 / sysInfo.windowWidth) + 16 : 210

const todayStore = useTodayStore()
const userStore = useUserStore()
const flippedSet = ref<string[]>([])
const exitingCount = ref(0)
const enteringCount = ref(5)
const swapping = ref(false)
const replacingIdx = ref<number | null>(null)
const replacing = ref(false)
const localShuffled = ref(false)
const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
const modalVisible = ref(false)
const modalCard = ref<any>(null)

/** 翻面状态按日期缓存：当日点开后不再合上 */
const FLIP_KEY_PREFIX = 'lingguangwu_flipped_'
function todayKey() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
}
function flipKey() { return `${FLIP_KEY_PREFIX}${userStore.userId}_${todayKey()}` }
function clearFlips() {
  flippedSet.value = []
  uni.setStorageSync(flipKey(), flippedSet.value)
}

onMounted(() => {
  clearFlips()
  localShuffled.value = false
  todayStore.fetchToday()
})
onShow(async () => {
  if (todayStore.loading) return
  await todayStore.loadCandidatePool()
  if (todayStore.candidatePool.length < 5) {
    // 候选不足（如刚删了卡片）→ 回到空状态
    clearFlips()
    todayStore.fetchToday()
  } else if (todayStore.cards.length === 0) {
    // 当前是空状态但候选已够（如刚写完第 5 张）→ 出一组
    clearFlips()
    todayStore.fetchToday()
  }
})
/** 页面层控制扇形定位 */
function slotStyle(idx: number) {
  // 中心点用百分比，配合 translateX(-50%) 居中；1/4/3/5 分区对称
  const positions = [
    { x: 24, y: 44, rotate: -12, z: 1 },   // 上排左
    { x: 50, y: 12, rotate: 0, z: 2 },     // 上排中
    { x: 76, y: 44, rotate: 12, z: 3 },    // 上排右
    { x: 35, y: 392, rotate: -7, z: 4 },   // 下排左
    { x: 65, y: 392, rotate: 7, z: 5 },    // 下排右
  ]
  const p = positions[idx] || positions[0]
  return {
    left: p.x + '%',
    top: p.y + 'rpx',
    transform: `translateX(-50%) rotate(${p.rotate}deg)`,
    zIndex: String(p.z),
  }
}

function onCardTap(idx: number) {
  const card = todayStore.cards[idx]
  if (!card) return
  const id = card.id
  if (flippedSet.value.includes(id)) {
    // 已翻面 → 弹层
    modalCard.value = card
    modalVisible.value = true
  } else {
    // 未翻面 → 翻面（单向，当日保持）
    flippedSet.value.push(id)
    uni.setStorageSync(flipKey(), flippedSet.value)
  }
}

function onModalUpdated(card: any, newContent?: string) {
  if (newContent !== undefined) {
    // 编辑保存：就地更新当前卡片内容，不洗牌、不动翻面
    todayStore.updateCardContent(card?.id, newContent)
  }
}

async function onCardDeleted(card: any, deletedId?: string) {
  if (swapping.value || replacing.value) return
  const id = deletedId || card?.id
  if (!id) return

  replacing.value = true
  try {
    await todayStore.loadCandidatePool()
    const idx = todayStore.cards.findIndex((c) => c.id === id)
    const currentIds = todayStore.cards.map((c) => c.id)
    const replacement = todayStore.candidatePool.find((c) => !currentIds.includes(c.id))

    if (idx < 0 || todayStore.candidatePool.length < 5 || !replacement) {
      // 候选不足或找不到补位卡：退回整组逻辑
      clearFlips()
      localShuffled.value = false
      await todayStore.fetchToday()
      return
    }

    // 只移除被删卡片的翻面记录，其余卡片翻面状态保持不变
    flippedSet.value = flippedSet.value.filter((cid) => cid !== id)
    uni.setStorageSync(flipKey(), flippedSet.value)

    // 只替换被删槽位：key 变化让旧节点销毁、新节点从右侧飞入
    replacingIdx.value = idx
    todayStore.cards.splice(idx, 1, replacement)
    await nextTick()
    await sleep(50)
    replacingIdx.value = null
    await sleep(260)
  } finally {
    replacingIdx.value = null
    replacing.value = false
  }
}

async function onShuffle() {
  if (swapping.value || replacing.value) return
  if (todayStore.candidatePool.length < 5) {
    uni.showToast({ title: '候选灵光不足 5 道', icon: 'none' })
    return
  }
  swapping.value = true

  for (let i = 1; i <= 5; i += 1) {
    exitingCount.value = i
    await sleep(80)
  }
  await sleep(360)

  todayStore.shuffleLocal()
  localShuffled.value = true
  clearFlips()

  exitingCount.value = 0
  enteringCount.value = 0
  await nextTick()
  await sleep(50)

  for (let i = 1; i <= 5; i += 1) {
    enteringCount.value = i
    await sleep(100)
  }
  await sleep(220)

  swapping.value = false
}

function goSettings() { uni.navigateTo({ url: '/pages/settings/settings' }) }
</script>

<style scoped>
.status-bar { flex: none; background: #FAF7F0; }
.page {
  min-height: 100vh; display: flex; flex-direction: column;
  background: #FAF7F0; padding-bottom: 116rpx; box-sizing: border-box;
}
.header {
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
.content { flex: 1; display: flex; flex-direction: column; }
.state-view { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 64rpx; box-sizing: border-box; }
.empty-icon { font-size: 72rpx; color: rgba(200,137,90,0.3); margin-bottom: 32rpx; }
.state-text { font-size: 28rpx; color: #7B6F64; text-align: center; line-height: 1.6; word-break: break-word; overflow-wrap: break-word; }
.state-hint { font-size: 24rpx; color: #A89E94; margin-top: 24rpx; }
.cards-area { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.cards-stage { position: relative; width: 100%; height: 780rpx; margin-top: 12rpx; }
.card-slot {
  position: absolute;
  width: 264rpx;
  height: 368rpx;
  transition: transform 0.5s cubic-bezier(0.22,1,0.36,1), opacity 0.4s ease;
}
.card-slot.exiting {
  transform: translateX(-400%) rotate(-24deg) !important;
  opacity: 0;
  transition: transform 0.36s cubic-bezier(0.4,0,0.2,1), opacity 0.36s ease !important;
}
.card-slot.entering {
  transform: translateX(200%) rotate(24deg) !important;
  transition: none !important;
}
.again-wrap { margin-top: 12rpx; padding: 0 32rpx 32rpx; }
.again-btn {
  width: 100%; box-sizing: border-box; padding: 22rpx 32rpx;
  display: flex; align-items: center; justify-content: center; gap: 16rpx;
  background: #FFFFFF; border: 2rpx solid #B87A3F; border-radius: 999rpx;
  color: #B87A3F; font-size: 24rpx; font-weight: 600;
  box-shadow: 0 4rpx 10rpx rgba(184,122,63,0.12);
}
.again-icon { font-size: 30rpx; }
.again-btn.loading {
  opacity: 0.72;
  background: #FBF8F1;
}
.again-btn.loading .again-icon {
  display: inline-block;
  animation: againSpin 0.8s linear infinite;
}
@keyframes againSpin {
  to { transform: rotate(360deg); }
}
</style>
