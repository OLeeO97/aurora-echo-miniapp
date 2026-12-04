<template>
  <view>
    <view class="help-btn" @tap="open">?</view>

    <view v-if="visible" class="overlay" @tap="close">
      <view class="panel" @tap.stop>
        <text class="panel-title">灵光晤 · 使用说明</text>

        <view class="row"><text class="idx">1</text><text class="line">每天记录想法，写成卡片</text></view>
        <view class="row"><text class="idx">2</text><text class="line">仓库满 5 张即可查看卡片，点「再来一组」可无限随机换一组</text></view>
        <view class="row"><text class="idx">3</text><text class="line">点卡片翻面看内容，再次点击可收起</text></view>
        <view class="row"><text class="idx">4</text><text class="line">在仓库或回收站长按卡片可进入多选，批量移入回收站、永久删除或恢复</text></view>
        <view class="row"><text class="idx">5</text><text class="line">点开卡片可追加想法，记录后续的思考</text></view>

        <view class="ok-btn" @tap="close">知道了</view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const visible = ref(false)
function open() { visible.value = true }
function close() { visible.value = false }
</script>

<style scoped>
.help-btn {
  width: 36rpx; height: 36rpx; flex: none;
  display: flex; align-items: center; justify-content: center;
  border: 2rpx solid #B7ADA1; border-radius: 999rpx;
  font-size: 24rpx; color: #A89E94; line-height: 1;
}

.overlay {
  position: fixed; top: 0; left: 0; right: 0; bottom: 0; z-index: 1000;
  display: flex; align-items: center; justify-content: center;
  background: rgba(84, 72, 60, 0.42);
  padding: 48rpx; box-sizing: border-box;
}
.panel {
  width: 100%; max-width: 640rpx; box-sizing: border-box;
  background: #FFFDF8; border-radius: 24rpx;
  padding: 32rpx 32rpx 24rpx;
  box-shadow: 0 24rpx 64rpx rgba(60, 45, 30, 0.18);
}
.panel-title {
  display: block; font-size: 34rpx; font-weight: 600;
  color: #332922; margin-bottom: 24rpx; letter-spacing: 2rpx;
}
.row {
  display: flex; align-items: flex-start;
  margin-bottom: 16rpx;
}
.idx {
  width: 32rpx; height: 32rpx; flex: none;
  display: flex; align-items: center; justify-content: center;
  border-radius: 999rpx; background: #F0E5D5;
  font-size: 24rpx; color: #B87A3F; line-height: 1;
}
.line {
  flex: 1; min-width: 0; margin-left: 16rpx;
  font-size: 28rpx; line-height: 1.6; color: #6B6055;
  word-break: break-word; overflow-wrap: break-word;
}
.ok-btn {
  margin-top: 32rpx; padding: 16rpx 48rpx;
  border-radius: 999rpx; background: #B87A3F;
  font-size: 28rpx; color: #FFFFFF; text-align: center;
}
</style>
