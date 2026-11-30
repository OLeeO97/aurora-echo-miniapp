<template>
  <view class="fan-card" :class="{ flipped }">
    <view class="fan-card-flipper">
      <!-- 正面：翻面后显示正文（无右上角图标） -->
      <view class="card-face card-front" :class="`tier-${tier}`">
        <view class="fan-card-inner">
          <text class="fan-excerpt">{{ excerpt }}</text>
        </view>
      </view>
      <!-- 背面：初始封面，只居中显示分类图标 -->
      <view class="card-face card-back" :class="`tier-${tier}`">
        <view class="fan-card-inner">
          <tier-mark :mark="tier" size="lg" />
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import TierMark from '../tier-mark/tier-mark.vue'

const props = defineProps<{
  content: string
  tier: number
  flipped: boolean
  index: number
  total: number
  exiting: boolean
}>()

const excerpt = computed(() => {
  const text = props.content || ''
  return text.length > 60 ? text.slice(0, 60) + '…' : text
})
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
.fan-excerpt {
  position: absolute; left: 32rpx; right: 32rpx; bottom: 32rpx;
  font-size: 24rpx; line-height: 1.5; text-align: center; opacity: 0.76;
  word-break: break-word; overflow-wrap: break-word;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
</style>
