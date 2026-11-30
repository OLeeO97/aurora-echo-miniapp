<template>
  <view class="page">
    <!-- 状态栏占位 -->
    <view class="status-bar" :style="{ height: statusBarHeight + 'rpx' }"></view>
    <view class="appbar">
      <text class="back-btn" @tap="goBack">‹ 返回</text>
      <text class="appbar-title">设置</text>
      <view class="spacer"></view>
    </view>

    <scroll-view class="content" scroll-y>
      <!-- 账号区 -->
      <view class="account-card">
        <view class="account-avatar">晤</view>
        <view class="account-info">
          <text class="account-name">写卡片的人</text>
          <text class="account-status">已登录（微信一键登录）</text>
        </view>
      </view>

      <!-- 推送配置 -->
      <view class="settings-group">
        <text class="settings-group-title">卡片推送配置</text>

        <picker class="setting-row" mode="selector" :range="rangeOptions" :value="rangeIndex" @change="onRangeChange">
          <text class="row-label">时间范围</text>
          <text class="settings-select">{{ rangeOptions[rangeIndex] }}</text>
        </picker>

        <view class="setting-row">
          <text class="row-label">是否包含当天</text>
          <switch :checked="includeToday" color="#B87A3F" @change="onTodayChange" />
        </view>

        <picker class="setting-row" mode="selector" :range="dedupeOptions" :value="dedupeIndex" @change="onDedupeChange">
          <text class="row-label">去重周期</text>
          <text class="settings-select">{{ dedupeOptions[dedupeIndex] }}</text>
        </picker>

        <view class="setting-row">
          <text class="row-label">每日张数</text>
          <text class="readonly-value">5 张（固定）</text>
        </view>
        <text class="settings-note">修改后下次生成卡片时生效。</text>
      </view>

      <!-- 关于 -->
      <view class="settings-group">
        <text class="settings-group-title">关于</text>
        <view class="setting-row"><text class="row-label">版本号</text><text class="readonly-value">v1.0.0</text></view>
        <view class="setting-row" @tap="showUsage"><text class="row-label">使用说明</text><text class="chev">›</text></view>
      </view>

      <!-- 危险操作 -->
      <view class="settings-group">
        <view class="setting-row danger" @tap="onClearCache"><text>清除本地缓存</text></view>
        <view class="setting-row danger" @tap="onLogout"><text>退出登录</text></view>
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { api } from '../../api'
import { useUserStore } from '../../stores'

const sysInfo = uni.getSystemInfoSync()
const statusBarHeight = Math.round((sysInfo.statusBarHeight ?? 20) * 750 / sysInfo.windowWidth)

const rangeOptions = ['最近 30 天', '最近 90 天', '最近 365 天', '全部']
const rangeValues = [30, 90, 365, -1]
const dedupeOptions = ['3 天', '7 天', '30 天']
const dedupeValues = [3, 7, 30]

const userStore = useUserStore()
const rangeIndex = ref(1)
const dedupeIndex = ref(1)
const includeToday = ref(true)

async function loadConfig() {
  try {
    const c = await api.get<any>('/config')
    rangeIndex.value = Math.max(0, rangeValues.indexOf(c.rangeDays))
    dedupeIndex.value = Math.max(0, dedupeValues.indexOf(c.dedupeDays))
    includeToday.value = !!c.includeToday
  } catch {}
}
loadConfig()

async function saveConfig() {
  await api.put('/config', {
    rangeDays: rangeValues[rangeIndex.value],
    dedupeDays: dedupeValues[dedupeIndex.value],
    includeToday: includeToday.value,
  })
}
function onRangeChange(e: any) { rangeIndex.value = e.detail.value; saveConfig() }
function onDedupeChange(e: any) { dedupeIndex.value = e.detail.value; saveConfig() }
function onTodayChange(e: any) { includeToday.value = e.detail.value; saveConfig() }

function goBack() { uni.navigateBack() }
function showUsage() {
  uni.showModal({ title: '使用说明', content: '写下种子想法，每天与过往的卡片重逢。点卡片翻面看内容，再点可追加新想法。', showCancel: false })
}
function onClearCache() {
  uni.showModal({
    title: '清除本地缓存', content: '仅清除本地缓存，不影响云端数据，确定吗？',
    success: (r) => { if (r.confirm) { uni.clearStorageSync(); uni.showToast({ title: '已清除', icon: 'success' }) } },
  })
}
function onLogout() {
  uni.showModal({
    title: '退出登录', content: '仅清除本地登录状态，确定吗？',
    success: (r) => {
      if (r.confirm) {
        userStore.logout()
        const keys = uni.getStorageInfoSync().keys || []
        keys.filter((k: string) => k.startsWith('lingguangwu_flipped_')).forEach((k: string) => uni.removeStorageSync(k))
        uni.reLaunch({ url: '/pages/login/login' })
      }
    },
  })
}
</script>

<style scoped>
.status-bar { flex: none; background: #FAF7F0; }
.page { min-height: 100vh; background: #FAF7F0; }
.appbar {
  height: 96rpx; display: flex; align-items: center; justify-content: space-between;
  padding: 0 32rpx; border-bottom: 1rpx solid #EFE9DE; background: #FAF7F0;
}
.back-btn { font-size: 24rpx; color: #7B6F64; min-width: 96rpx; }
.appbar-title { font-size: 34rpx; letter-spacing: 4rpx; color: #332922; }
.spacer { width: 96rpx; }
.content { padding: 32rpx 32rpx 48rpx; box-sizing: border-box; }
/* 照抄原型 400-452 行 */
.account-card {
  display: flex; align-items: center; gap: 24rpx;
  background: #FFFFFF; border: 1rpx solid #EFE9DE; border-radius: 24rpx;
  box-shadow: 0 4rpx 12rpx rgba(51,41,34,0.04); padding: 32rpx; margin-bottom: 32rpx;
}
.account-avatar {
  width: 96rpx; height: 96rpx; flex: none; border-radius: 999rpx;
  background: #F6E2CB; border: 1rpx solid #E8C9A4;
  display: flex; align-items: center; justify-content: center; color: #B87A3F; font-size: 34rpx;
}
.account-info { display: flex; flex-direction: column; }
.account-name { font-size: 34rpx; font-weight: 600; color: #332922; }
.account-status { font-size: 24rpx; color: #A89E94; margin-top: 8rpx; }
.settings-group {
  background: #FFFFFF; border: 1rpx solid #EFE9DE; border-radius: 24rpx;
  box-shadow: 0 4rpx 12rpx rgba(51,41,34,0.04); padding: 16rpx 32rpx; margin-bottom: 32rpx;
}
.settings-group-title { font-size: 24rpx; color: #A89E94; letter-spacing: 2rpx; padding: 24rpx 0 16rpx; display: block; }
.setting-row {
  width: 100%; min-height: 92rpx;
  display: flex; align-items: center; justify-content: space-between; gap: 24rpx;
  font-size: 28rpx; color: #332922;
  border-bottom: 1rpx solid #EFE9DE; padding: 24rpx 0;
}
.setting-row.danger { color: #9A5A4D; border-bottom: 0; }
.row-label { font-size: 28rpx; color: #332922; min-width: 0; word-break: break-word; overflow-wrap: break-word; }
.settings-select { font-size: 24rpx; color: #332922; background: #FBF8F1; border: 1rpx solid #EFE9DE; border-radius: 16rpx; padding: 16rpx; }
.readonly-value { font-size: 24rpx; color: #A89E94; }
.chev { color: #A89E94; font-size: 34rpx; }
.settings-note { font-size: 24rpx; color: #A89E94; line-height: 1.7; padding: 24rpx 8rpx 8rpx; display: block; word-break: break-word; overflow-wrap: break-word; }
</style>
