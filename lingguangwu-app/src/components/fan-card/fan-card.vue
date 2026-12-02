<template>
  <view class="fan-card" :class="{ flipped }">
    <view class="fan-card-flipper">
      <!-- 正面：翻面后显示正文 -->
      <view class="card-face card-front">
        <view class="fan-card-inner front-inner">
          <scroll-view class="fan-text-scroll" scroll-y>
            <text class="fan-text">{{ content }}</text>
          </scroll-view>
        </view>
      </view>
      <!-- 背面：初始封面 -->
      <view class="card-face card-back">
        <view class="fan-card-inner back-inner"></view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
defineProps<{
  content: string
  flipped: boolean
  index: number
  total: number
}>()
</script>

<style scoped>
.fan-card { width: 100%; height: 100%; perspective: 1800rpx; border-radius: 24rpx; }
.fan-card-flipper {
  position: relative; width: 100%; height: 100%;
  border-radius: 24rpx; transform-style: preserve-3d;
  transform: rotateY(180deg);
  transition: transform 0.6s cubic-bezier(0.3,0.8,0.2,1);
}
.fan-card.flipped .fan-card-flipper { transform: rotateY(0deg); }
.card-face {
  position: absolute; top: 0; left: 0; right: 0; bottom: 0;
  border-radius: 24rpx; border: 2rpx solid rgba(255,255,255,0.6);
  background: rgba(255,253,248,0.72); color: #4A3F35;
  backdrop-filter: blur(32rpx) saturate(1.15);
  box-shadow: 0 20rpx 52rpx rgba(60,45,30,0.11), inset 0 2rpx 0 rgba(255,255,255,0.7);
  backface-visibility: hidden; overflow: hidden;
}
.card-front { display: flex; align-items: center; justify-content: center; padding: 14rpx; }
.card-back { transform: rotateY(180deg); display: flex; align-items: center; justify-content: center; }
.back-inner {
  border: 2rpx solid rgba(90,75,60,0.22);
  border-radius: 20rpx;
  box-shadow: inset 0 0 0 6rpx rgba(255,255,255,0.28);
}
.fan-card-inner {
  width: 100%; height: 100%; border-radius: 24rpx; position: relative;
  display: flex; align-items: center; justify-content: center;
  padding: 16rpx 24rpx; box-sizing: border-box;
}
.front-inner { flex-direction: column; align-items: stretch; padding: 28rpx 24rpx; }
.fan-text-scroll { flex: 1; min-height: 0; }
.fan-text { font-size: 26rpx; line-height: 1.5; color: inherit; text-align: left; white-space: pre-wrap; word-break: break-word; overflow-wrap: break-word; }
</style>
