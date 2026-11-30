<template>
  <view class="fan-card" :class="{ flipped }">
    <view class="fan-card-flipper">
      <!-- 正面：翻面后显示正文（无右上角图标） -->
      <view class="card-face card-front" :class="`tier-${tier}`">
        <view class="fan-card-inner front-inner">
          <scroll-view class="fan-text-scroll" scroll-y>
            <text class="fan-text">{{ content }}</text>
          </scroll-view>
          <view class="fan-divider"></view>
          <scroll-view class="fan-idea-scroll" scroll-y>
            <view class="fan-idea-head"><text>想法</text><text>{{ ideaCount }} 则</text></view>
            <block v-for="(idea, idx) in ideas" :key="idx">
              <text class="fan-idea-item">{{ idea }}</text>
            </block>
            <text v-if="ideaCount === 0" class="fan-idea-empty">还没有想法，落笔为记。</text>
          </scroll-view>
        </view>
      </view>
      <!-- 背面：初始封面，只居中显示分类图标 -->
      <view class="card-face card-back" :class="`tier-${tier}`">
        <view class="fan-card-inner back-inner">
          <tier-mark :mark="tier" size="lg" />
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import TierMark from '../tier-mark/tier-mark.vue'

defineProps<{
  content: string
  tier: number
  flipped: boolean
  index: number
  total: number
  exiting: boolean
  ideaCount: number
  ideas: string[]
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
.tier-0 { background: rgba(255,253,248,0.72); color: #4A3F35; }
.tier-1 { background: rgba(230,172,120,0.70); color: #4A3524; }
.tier-2 {
  background: linear-gradient(145deg, rgba(64,52,42,0.94), rgba(38,30,24,0.95));
  border-color: rgba(255,255,255,0.16); color: #EFE2CE;
}
.fan-card-inner {
  width: 100%; height: 100%; border-radius: 24rpx; position: relative;
  display: flex; align-items: center; justify-content: center;
  padding: 16rpx 24rpx; box-sizing: border-box;
}
.front-inner { flex-direction: column; align-items: stretch; padding: 28rpx 24rpx; }
.fan-text-scroll { flex: 1; min-height: 0; }
.fan-text { font-size: 26rpx; line-height: 1.5; color: inherit; text-align: left; white-space: pre-wrap; word-break: break-word; overflow-wrap: break-word; }
.fan-divider { height: 2rpx; background: rgba(150,130,105,0.28); margin: 20rpx 0 16rpx; flex: none; }
.fan-idea-scroll { flex: 1; min-height: 0; }
.fan-idea-head {
  display: flex; justify-content: space-between;
  font-size: 20rpx; color: #A09284;
}
.fan-idea-item { display: block; font-size: 20rpx; line-height: 1.6; color: #8D8176; margin-top: 8rpx; white-space: pre-wrap; word-break: break-word; overflow-wrap: break-word; }
.fan-idea-empty { font-size: 20rpx; color: #B0A69B; margin-top: 8rpx; }
.tier-2 .fan-idea-head { color: rgba(242,230,212,0.62); }
.tier-2 .fan-idea-item { color: rgba(242,230,212,0.72); }
.tier-2 .fan-idea-empty { color: rgba(242,230,212,0.48); }
</style>
