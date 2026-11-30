<template>
  <view class="tabbar">
    <view class="tab tab-left" :class="{ active: current === 0 }" @tap="switchTab('/pages/today/today')">
      <text>今日卡片</text>
    </view>
    <view class="plus-halo">
      <view class="plus-btn" @tap="goEditor">+</view>
    </view>
    <view class="tab tab-right" :class="{ active: current === 1 }" @tap="switchTab('/pages/warehouse/warehouse')">
      <text>卡片仓库</text>
    </view>
  </view>
</template>

<script setup lang="ts">
const props = defineProps<{ current: number }>()
function switchTab(url: string) { uni.switchTab({ url }) }
function goEditor() { uni.navigateTo({ url: '/pages/editor/editor' }) }
</script>

<style scoped>
/* 照抄原型 128-151 行：58px=116rpx, 44px=88rpx, 56px=112rpx */
.tabbar {
  height: 116rpx; flex: none; position: fixed;
  bottom: 0; left: 0; right: 0;
  border-top: 1rpx solid #EFE9DE; background: #FFFFFF;
  display: flex; align-items: center;
  z-index: 999;
}
.tab {
  flex: 1; font-size: 24rpx; color: #A89E94;
  display: flex; align-items: center; justify-content: center; height: 100%; padding: 0;
}
.tab.active { color: #B87A3F; font-weight: 600; }
.plus-halo {
  position: absolute; left: 50%; top: -32rpx;
  transform: translateX(-50%);
  width: 112rpx; height: 112rpx; border-radius: 999rpx;
  background: #F6E2CB;
  display: flex; align-items: center; justify-content: center;
}
.plus-btn {
  width: 88rpx; height: 88rpx; border-radius: 999rpx;
  background: #B87A3F; color: #FFFFFF;
  font-size: 56rpx; text-align: center;
}
</style>
