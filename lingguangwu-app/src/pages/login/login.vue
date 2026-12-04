<template>
  <view class="login-page">
    <!-- 居中登录卡片 -->
    <view class="login-wrap">
      <view class="login-card">
        <text class="card-title">登录灵光晤</text>
        <text class="login-desc">微信一键登录，让灵光与回响安心留存</text>
        <button class="wechat-btn" :loading="loading" @tap="handleLogin">微信一键登录</button>
        <text class="login-note">不绑手机号 · 多设备同步</text>
      </view>
      <text class="file-no">灵光晤 · 让每道灵光都有回响</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useUserStore } from '../../stores'
import { wechatLoginCode } from '../../platform/auth/wechat'

const loading = ref(false)
const userStore = useUserStore()

async function handleLogin() {
  if (loading.value) return
  loading.value = true
  try {
    const code = await wechatLoginCode()
    await userStore.wechatLogin(code)
    uni.showToast({ title: '登录成功', icon: 'success' })
    setTimeout(() => uni.switchTab({ url: '/pages/today/today' }), 600)
  } catch (err: any) {
    uni.showToast({ title: err?.message || '登录失败，请重试', icon: 'none' })
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-page { min-height: 100vh; display: flex; flex-direction: column; background: #FAF7F0; }
.login-wrap { flex: 1; position: relative; display: flex; align-items: center; justify-content: center; padding: 0 48rpx; box-sizing: border-box; }
.login-card {
  width: 100%; margin-top: -64rpx; padding: 48rpx;
  background: #FFFFFF; border: 1rpx solid #EFE9DE; border-radius: 24rpx;
  box-shadow: 0 4rpx 14rpx rgba(51,41,34,0.04);
  display: flex; flex-direction: column; align-items: center;
}
.card-title { font-size: 34rpx; font-weight: 600; color: #332922; margin-bottom: 16rpx; }
.login-desc { font-size: 24rpx; color: #A89E94; margin-bottom: 48rpx; }
.wechat-btn {
  width: 100%; font-size: 28rpx; font-weight: 500; color: #FFFFFF;
  background: #B87A3F; border: 1rpx solid #B87A3F; border-radius: 16rpx;
  padding: 24rpx 32rpx; box-sizing: border-box;
}
.login-note { font-size: 24rpx; color: #A89E94; margin-top: 32rpx; }
.file-no { position: absolute; bottom: 32rpx; font-size: 24rpx; color: #B7ADA1; text-align: center; }
</style>
