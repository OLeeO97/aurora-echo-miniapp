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
        <text class="state-text">{{ todayStore.tip || '需要 5 条卡片才能开始随机推送' }}</text>
        <text class="state-hint">{{ todayStore.reason === 'notGenerated' ? '明天 08:00 会自动送来一组' : '先去写 5 张卡片吧' }}</text>
      </view>

      <view v-else class="cards-area">
        <view class="cards-stage">
          <view
            v-for="(card, idx) in todayStore.cards"
            :key="card.id"
            class="card-slot"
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

      </view>
    </view>

    <!-- 卡片弹层 -->
    <card-modal
      :visible="modalVisible"
      :card="modalCard"
      @close="modalVisible = false"
      @updated="onModalUpdated"
    />

    <my-tab-bar :current="0" />
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { onShow, onPullDownRefresh } from '@dcloudio/uni-app'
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
const modalVisible = ref(false)
const modalCard = ref<any>(null)

/** 翻面状态按日期缓存：当日点开后不再合上 */
const FLIP_KEY_PREFIX = 'lingguangwu_flipped_'
function todayKey() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
}
function flipKey() { return `${FLIP_KEY_PREFIX}${userStore.userId}_${todayKey()}` }

onMounted(() => {
  const saved = uni.getStorageSync(flipKey())
  flippedSet.value = Array.isArray(saved) ? saved : []
  todayStore.fetchToday()
})
onShow(() => {
  if (!todayStore.loading) todayStore.fetchToday()
})
onPullDownRefresh(async () => {
  await todayStore.fetchToday()
  uni.stopPullDownRefresh()
})

/** 页面层控制扇形定位 */
function slotStyle(idx: number) {
  // 中心点用百分比，配合 translateX(-50%) 居中；1/4/3/5 分区对称
  const positions = [
    { x: 24, y: 44, rotate: -12, z: 1 },   // 上排左
    { x: 50, y: 12, rotate: 0, z: 3 },     // 上排中
    { x: 76, y: 44, rotate: 12, z: 2 },    // 上排右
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

function onModalUpdated() {
  todayStore.fetchToday()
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
</style>
