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

    <scroll-view class="content" scroll-y>
      <view class="editor-card">
        <text class="field-label">种子想法 *</text>
        <textarea
          class="seed-input"
          v-model="content"
          placeholder="记录此刻想法，期待未来再次相见..."
          placeholder-style="color:#B0A69B"
          :maxlength="2000"
          :focus="focused"
        />
        <button class="save-btn" :loading="saving" @tap="handleSave">保存</button>
      </view>
    </scroll-view>

    <my-tab-bar :current="-1" />
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { api } from '../../api'
import HelpTip from '../../components/help-tip/help-tip.vue'

const sysInfo = uni.getSystemInfoSync()
const statusBarHeight = Math.round((sysInfo.statusBarHeight ?? 20) * 750 / sysInfo.windowWidth)
const menuBtn = typeof uni.getMenuButtonBoundingClientRect === 'function' ? uni.getMenuButtonBoundingClientRect() : null
const capsuleGap = menuBtn?.left ? Math.round((sysInfo.windowWidth - menuBtn.left) * 750 / sysInfo.windowWidth) + 16 : 210

const content = ref('')
const saving = ref(false)
const focused = ref(true)

async function handleSave() {
  const text = content.value.trim()
  if (!text) {
    uni.showToast({ title: '请先写下种子想法', icon: 'none' })
    return
  }
  saving.value = true
  try {
    await api.post('/cards', { content: text })
    uni.showToast({ title: '种子想法已保存', icon: 'success' })
    setTimeout(() => uni.switchTab({ url: '/pages/today/today' }), 600)
  } catch (err: any) {
    uni.showToast({ title: err?.message || '保存失败', icon: 'none' })
  } finally {
    saving.value = false
  }
}
function goSettings() { uni.navigateTo({ url: '/pages/settings/settings' }) }
</script>

<style scoped>
.status-bar { flex: none; background: #FAF7F0; }
.page { min-height: 100vh; display: flex; flex-direction: column; background: #FAF7F0; padding-bottom: 116rpx; box-sizing: border-box; }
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
.content { flex: 1; min-height: 0; padding: 32rpx 32rpx 48rpx; box-sizing: border-box; }
/* 照抄原型 272-284 行 */
.editor-card {
  background: #FFFFFF; border: 1rpx solid #EFE9DE; border-radius: 24rpx;
  box-shadow: 0 4rpx 14rpx rgba(51,41,34,0.04); padding: 48rpx 32rpx; margin-top: 8rpx;
}
.field-label { font-size: 24rpx; color: #8C8177; margin-bottom: 24rpx; }
.seed-input {
  font-size: 28rpx; line-height: 1.75; color: #332922;
  width: 100%; min-height: 380rpx; padding: 24rpx;
  box-sizing: border-box;
  border: 1rpx solid #E7DFD1; border-radius: 24rpx; background: #FFFFFF;
}
.save-btn {
  width: 100%; margin-top: 32rpx;
  font-size: 28rpx; font-weight: 500; color: #FFFFFF;
  background: #B87A3F; border: 1rpx solid #B87A3F; border-radius: 16rpx;
  padding: 24rpx 32rpx; box-sizing: border-box;
}
</style>
