<template>
  <view class="tier-mark" :class="sizeClass" :style="markStyle"></view>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  mark: number
  size?: 'sm' | 'md' | 'lg'
}>(), { size: 'md' })

// 三档 + 垃圾桶：全部统一"空心细线"风格，颜色 #8B8176（原型 --muted 系）
const MARKS = [
'PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzMiAzMiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjOEI4MTc2IiBzdHJva2Utd2lkdGg9IjEuNSIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIj48cGF0aCBkPSJNMTYgNiAyOCAyN0g0eiIvPjwvc3ZnPg==',
'PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzMiAzMiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjOEI4MTc2IiBzdHJva2Utd2lkdGg9IjEuNSIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIj48cGF0aCBkPSJNMTYgNCAyOCAxNiAxNiAyOCA0IDE2eiIvPjwvc3ZnPg==',
'PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzMiAzMiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjOEI4MTc2IiBzdHJva2Utd2lkdGg9IjEuNSIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIj48cGF0aCBkPSJNMTYgMnYyOE00LjEgOWwyMy44IDE0TTQuMSAyMyAyNy45IDkiLz48cGF0aCBkPSJtMTYgNy0yLjQtMi40TTE2IDdsMi40LTIuNE0xNiAyNWwtMi40IDIuNE0xNiAyNWwyLjQgMi40Ii8+PC9zdmc+',
'PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjOEI4MTc2IiBzdHJva2Utd2lkdGg9IjEuNSIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIj48cGF0aCBkPSJNNCA3aDE2TTkgN1Y0aDZ2M002IDdsMSAxNGgxMGwxLTE0TTEwIDExdjZNMTQgMTF2NiIvPjwvc3ZnPg==',
]

const markStyle = computed(() => ({
  backgroundImage: `url("data:image/svg+xml;base64,${MARKS[props.mark] || MARKS[0]}")`,
}))
const sizeClass = computed(() => `mark-${props.size}`)
</script>

<style scoped>
.tier-mark {
  background-size: contain;
  background-repeat: no-repeat;
  background-position: center;
  flex: none;
}
.mark-sm { width: 24rpx; height: 24rpx; }
.mark-md { width: 32rpx; height: 32rpx; }
.mark-lg { width: 48rpx; height: 48rpx; }
</style>
