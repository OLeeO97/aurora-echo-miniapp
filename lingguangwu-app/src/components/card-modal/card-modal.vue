<template>
  <view v-if="visible" class="card-overlay show">
    <view class="card-backdrop" @tap="onClose"></view>
    <view class="card-popup">
      <!-- 头部 -->
      <view class="popup-head">
        <text class="popup-title">卡片内容</text>
        <text class="text-btn" @tap="onEditCard">{{ editingCard ? '取消' : '编辑卡片' }}</text>
        <text class="text-btn danger" @tap="onDeleteCard">删除</text>
        <view class="popup-close" @tap="onClose"><text class="close-x">×</text></view>
      </view>

      <!-- 主体 -->
      <view class="popup-body">
        <view class="detail-card" :class="`tier-${tier}`">
          <view class="memo-corner"></view>
          <view class="detail-tier-mark"><tier-mark :mark="tier" size="sm" /></view>

          <!-- 卡片正文（编辑态） -->
          <scroll-view v-if="editingCard" class="detail-scroll detail-card-inner inline-edit" scroll-y
            :show-scrollbar="detailScrolling" @touchmove="onDetailScroll">
            <textarea
              class="inline-textarea"
              v-model="editCardText"
              placeholder="卡片正文"
              maxlength="2000"
            />
            <view class="inline-actions">
              <text class="inline-btn primary" @tap="onSaveCard">保存</text>
              <text class="inline-btn" @tap="editingCard = false">取消</text>
            </view>
          </scroll-view>
          <!-- 卡片正文（展示态） -->
          <scroll-view v-else class="detail-scroll detail-card-inner" :scroll-y="card.content?.length > 60"
            :show-scrollbar="detailScrolling" @touchmove="onDetailScroll">
            <view class="detail-content">
              <text class="detail-time">{{ formatTime(card.createdAt) }}</text>
              <text class="detail-text">{{ card.content }}</text>
            </view>
          </scroll-view>

          <view class="detail-divider"></view>
          <scroll-view class="idea-scroll" :scroll-y="ideas.length > 2"
            :show-scrollbar="ideaScrolling" @touchmove="onIdeaScroll">
          <!-- 想法记录 -->
          <view class="idea-head">
            <text>想法记录</text>
            <text>{{ ideas.length }} 则</text>
          </view>

          <block v-for="(idea, idx) in ideas" :key="idea.id">
            <!-- 想法编辑态：只有时间 + 输入框 + 保存/取消（无编辑/移除按钮） -->
            <view v-if="editingIdeaIdx === idx" class="idea-item">
              <view class="idea-top"><text class="idea-time">{{ formatTime(idea.createdAt) }}</text></view>
              <textarea
                class="inline-textarea idea-textarea"
                v-model="editIdeaText"
                placeholder="想法内容"
                maxlength="200"
              />
              <view class="inline-actions">
                <text class="inline-btn primary" @tap="onSaveIdea(idea.id)">保存</text>
                <text class="inline-btn" @tap="editingIdeaIdx = -1">取消</text>
              </view>
            </view>
            <!-- 想法展示态 -->
            <view v-else class="idea-item">
              <view class="idea-top">
                <text class="idea-time">{{ formatTime(idea.createdAt) }}</text>
                <view class="idea-actions">
                  <text class="idea-edit" @tap="onEditIdea(idx)">编辑</text>
                  <text class="idea-remove" @tap="onDeleteIdea(idea.id)">移除</text>
                </view>
              </view>
              <text class="idea-content">{{ idea.content }}</text>
            </view>
          </block>

          <view v-if="ideas.length === 0" class="idea-empty">还没有想法，落笔为记。</view>
          </scroll-view>
        </view>
      </view>

      <!-- 新想法输入区（按需展开） -->
      <view v-if="composerOpen" class="idea-composer show">
        <textarea
          class="composer-textarea"
          v-model="newIdea"
          placeholder="写下新想法..."
          maxlength="200"
          :focus="composerOpen"
        />
        <view class="composer-submit-row">
          <view class="composer-submit" @tap="onSubmitIdea">提交</view>
        </view>
      </view>

      <!-- 底部胶囊 -->
      <view class="popup-actions">
        <view class="idea-toggle-btn" @tap="onToggleComposer">
          {{ composerOpen ? '收起输入' : '写想法' }}
        </view>
        <view class="collapse-btn" @tap="onClose">收起</view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { api } from '../../api'
import TierMark from '../tier-mark/tier-mark.vue'

const props = defineProps<{ visible: boolean; card: any }>()
const emit = defineEmits<{ (e: 'close'): void; (e: 'updated'): void }>()

const tier = computed(() => props.card?.tier ?? 0)

// 三档分类图形（原型 tierMarkSvg 的 base64 SVG）
const ideas = ref<any[]>([])
const editingCard = ref(false)
const editCardText = ref('')
const editingIdeaIdx = ref(-1)
const editIdeaText = ref('')
const composerOpen = ref(false)
const newIdea = ref('')
const detailScrolling = ref(false)
const ideaScrolling = ref(false)
let detailScrollTimer: ReturnType<typeof setTimeout> | null = null
let ideaScrollTimer: ReturnType<typeof setTimeout> | null = null
function onDetailScroll() {
  detailScrolling.value = true
  if (detailScrollTimer) clearTimeout(detailScrollTimer)
  detailScrollTimer = setTimeout(() => { detailScrolling.value = false }, 600)
}
function onIdeaScroll() {
  ideaScrolling.value = true
  if (ideaScrollTimer) clearTimeout(ideaScrollTimer)
  ideaScrollTimer = setTimeout(() => { ideaScrolling.value = false }, 600)
}

watch(() => props.visible, (v) => {
  if (v && props.card) {
    editingCard.value = false
    editingIdeaIdx.value = -1
    composerOpen.value = false
    newIdea.value = ''
    loadIdeas()
  }
})

async function loadIdeas() {
  try { ideas.value = await api.get<any[]>(`/cards/${props.card.id}/ideas`) }
  catch { ideas.value = [] }
}
function formatTime(iso: string) {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  return `${d.getMonth()+1}月${d.getDate()}日 ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`
}
function onClose() { emit('close') }
function onToggleComposer() { composerOpen.value = !composerOpen.value }
function onEditCard() {
  if (editingCard.value) { editingCard.value = false; return }
  editCardText.value = props.card.content
  editingCard.value = true
}
async function onSaveCard() {
  if (!editCardText.value.trim()) return
  const newContent = editCardText.value.trim()
  await api.patch(`/cards/${props.card.id}`, { content: newContent })
  props.card.content = newContent
  editingCard.value = false
  emit('updated')
  uni.showToast({ title: '卡片已更新', icon: 'success' })
}
async function onDeleteCard() {
  uni.showModal({
    title: '删除卡片', content: '删除后进入回收站，确定吗？',
    success: async (r) => {
      if (r.confirm) {
        await api.delete(`/cards/${props.card.id}`)
        emit('close'); emit('updated')
      }
    },
  })
}
function onEditIdea(idx: number) {
  editingIdeaIdx.value = idx
  editIdeaText.value = ideas.value[idx].content
}
async function onSaveIdea(id: string) {
  if (!editIdeaText.value.trim()) return
  await api.patch(`/ideas/${id}`, { content: editIdeaText.value.trim() })
  editingIdeaIdx.value = -1
  await loadIdeas(); emit('updated')
}
async function onDeleteIdea(id: string) {
  await api.delete(`/ideas/${id}`)
  await loadIdeas(); emit('updated')
}
async function onSubmitIdea() {
  if (!newIdea.value.trim()) return
  await api.post(`/cards/${props.card.id}/ideas`, { content: newIdea.value.trim() })
  newIdea.value = ''
  composerOpen.value = false
  await loadIdeas(); emit('updated')
  uni.showToast({ title: '新想法已提交', icon: 'success' })
}
</script>

<style scoped>
/* 严格照抄原型 477-553 行 + 286-347 行，1px=2rpx */
.card-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; z-index: 100; }
.card-backdrop {
  position: absolute; top: 0; left: 0; right: 0; bottom: 0; background: rgba(84,72,60,0.42);
  backdrop-filter: blur(32rpx) saturate(0.9);
  animation: overlayFade 0.24s both;
}
@keyframes overlayFade { from { opacity: 0; } to { opacity: 1; } }

.card-popup {
  position: absolute; left: 50%; top: 50%;
  width: calc(100% - 64rpx); max-height: 90%;
  box-sizing: border-box;
  display: flex; flex-direction: column; background: transparent;
  animation: popupRise 0.42s cubic-bezier(0.2,0.8,0.2,1) both;
}
@keyframes popupRise {
  from { opacity: 0; transform: translate(-50%, calc(-50% + 60rpx)) perspective(1800rpx) rotateY(-13deg) scale(0.95); }
  to   { opacity: 1; transform: translate(-50%, -50%) perspective(1800rpx) rotateY(0deg) scale(1); }
}
.popup-head {
  flex: none; display: flex; align-items: center; gap: 24rpx;
  padding: 0 8rpx 24rpx; border: 0; background: transparent;
}
.popup-title {
  flex: 1; font-size: 24rpx; letter-spacing: 2rpx;
  color: rgba(255,255,255,0.9); text-shadow: 0 2rpx 6rpx rgba(0,0,0,0.18);
}
.text-btn {
  font-size: 24rpx; color: rgba(255,255,255,0.92);
  text-shadow: 0 2rpx 6rpx rgba(0,0,0,0.18);
}
.text-btn.danger { color: rgba(255,226,220,0.92); }
.popup-close {
  width: 48rpx; height: 48rpx; flex: none;
  display: flex; align-items: center; justify-content: center;
  border: 2rpx solid rgba(255,255,255,0.45); border-radius: 999rpx;
  background: rgba(255,255,255,0.18); backdrop-filter: blur(12rpx);
}
.close-x { color: #FFF; font-size: 34rpx; line-height: 1; }
.popup-body { flex: 1; min-height: 0; padding: 8rpx 8rpx 16rpx; }

/* 详情卡：照抄原型 287-347 行 */
.detail-card {
  position: relative; border-radius: 24rpx;
  padding: 48rpx;
  height: 720rpx; display: flex; flex-direction: column; box-sizing: border-box;
  border: 2rpx solid rgba(255,255,255,0.62);
  backdrop-filter: blur(36rpx) saturate(1.12);
  box-shadow: 0 32rpx 80rpx rgba(50,38,26,0.16), inset 0 2rpx 0 rgba(255,255,255,0.72);
}
.detail-scroll { flex: 1; min-height: 0; }
.detail-divider { height: 2rpx; background: rgba(150,130,105,0.28); flex: none; margin: 24rpx 0; }
.idea-scroll { flex: 1; min-height: 0; }
.detail-card.tier-0 { background: rgba(255,253,248,0.84); color: #2C2620; }
.detail-card.tier-1 { background: rgba(246,223,194,0.82); color: #2C2620; }
.detail-card.tier-2 {
  background: linear-gradient(145deg, rgba(58,47,38,0.95), rgba(36,29,23,0.96));
  border-color: rgba(255,255,255,0.16); color: #F2E6D4;
}
.detail-card-inner {
  position: relative; min-height: 240rpx;
  padding: 8rpx 8rpx 8rpx 48rpx;
  display: flex; flex-direction: column; align-items: flex-start; word-break: break-word; overflow-wrap: break-word;
}
.detail-card-inner.inline-edit { gap: 24rpx; }
.memo-corner {
  position: absolute; left: 0; top: 4rpx; width: 24rpx; height: 40rpx;
  border-left: 4rpx solid rgba(150,130,105,0.42);
  border-top: 4rpx solid rgba(150,130,105,0.42);
  border-radius: 8rpx 0 0 0;
}
.detail-tier-mark {
  position: absolute; top: 0; right: 0;
  width: 24rpx; height: 24rpx; opacity: 0.7;
  background-size: contain; background-repeat: no-repeat; background-position: center;
}
.detail-content { display: flex; flex-direction: column; }
.detail-time { font-size: 20rpx; color: #B5A99C; margin-bottom: 12rpx; }
.detail-text { font-size: 34rpx; line-height: 1.8; color: inherit; font-weight: 500; word-break: break-word; overflow-wrap: break-word; }
.idea-head {
  display: flex; align-items: baseline; justify-content: space-between;
  font-size: 26rpx; font-weight: 600; color: #6E6154;
  margin: 48rpx 8rpx 16rpx; padding-left: 48rpx;
}
.idea-item { padding: 16rpx 0 16rpx 48rpx; border: 0; }
.idea-top { display: flex; align-items: center; justify-content: space-between; }
.idea-actions { display: flex; align-items: center; gap: 16rpx; }
.idea-remove, .idea-edit { font-size: 20rpx; padding: 8rpx; }
.idea-remove { color: #B0A69B; }
.idea-edit { color: #B87A3F; }
.idea-time { font-size: 20rpx; color: #B5A99C; }
.idea-content { font-size: 26rpx; line-height: 1.7; margin-top: 8rpx; white-space: pre-wrap; word-break: break-word; overflow-wrap: break-word; color: #5E5348; }
.idea-empty { font-size: 24rpx; color: #B0A69B; padding: 8rpx 8rpx 16rpx 48rpx; }

/* 编辑态：照抄原型 325-338 行 */
.inline-textarea {
  font-size: 28rpx; line-height: 1.75; color: #332922;
  width: 100%; min-height: 220rpx; padding: 16rpx 24rpx;
  box-sizing: border-box;
  border: 2rpx solid #EFE9DE; border-radius: 24rpx;
  background: rgba(255,255,255,0.86);
}
.inline-textarea.idea-textarea { min-height: 140rpx; margin-top: 12rpx; }
.inline-actions { display: flex; gap: 16rpx; }
.inline-btn {
  font-size: 24rpx; padding: 16rpx 32rpx; border-radius: 16rpx;
  border: 2rpx solid #EFE9DE; background: #FFFFFF; color: #332922;
}
.inline-btn.primary { background: #B87A3F; border-color: #B87A3F; color: #FFFFFF; }

/* tier-2 深色适配 */
.detail-card.tier-2 .detail-time, .detail-card.tier-2 .idea-time, .detail-card.tier-2 .idea-empty { color: rgba(242,230,212,0.48); }
.detail-card.tier-2 .idea-content { color: rgba(242,230,212,0.86); }
.detail-card.tier-2 .memo-corner { border-color: rgba(242,230,212,0.3); }
.detail-card.tier-2 .idea-head { color: rgba(242,230,212,0.82); }
.detail-card.tier-2 .idea-edit { color: #E4C98F; }
.detail-card.tier-2 .idea-remove { color: rgba(242,230,212,0.5); }

/* 底部胶囊：照抄原型 513-537 行 */
.popup-actions {
  flex: none; display: flex; gap: 24rpx; justify-content: center;
  padding: 32rpx 48rpx;
}
.idea-toggle-btn {
  min-width: 192rpx; padding: 16rpx 32rpx; border-radius: 999rpx;
  border: 2rpx solid rgba(184,122,63,0.45);
  background: rgba(184,122,63,0.55); backdrop-filter: blur(16rpx);
  color: #FFFFFF; font-size: 24rpx; font-weight: 500; text-align: center;
  text-shadow: 0 2rpx 4rpx rgba(80,45,20,0.18);
}
.collapse-btn {
  min-width: 156rpx; padding: 16rpx 32rpx; border-radius: 999rpx;
  border: 2rpx solid rgba(255,255,255,0.5);
  background: rgba(255,255,255,0.26); backdrop-filter: blur(16rpx);
  color: #FFFFFF; font-size: 24rpx; text-align: center;
  text-shadow: 0 2rpx 4rpx rgba(0,0,0,0.15);
}

/* 输入区：照抄原型 538-553 行 */
.idea-composer { padding: 0 8rpx 24rpx; }
.composer-textarea {
  width: 100%; min-height: 144rpx; padding: 24rpx 32rpx;
  box-sizing: border-box;
  border-radius: 24rpx; border: 2rpx solid rgba(255,255,255,0.55);
  background: rgba(255,253,248,0.82); backdrop-filter: blur(20rpx);
  font-size: 28rpx; line-height: 1.6; color: #332922;
}
.composer-submit-row { display: flex; justify-content: flex-end; }
.composer-submit {
  margin-top: 16rpx; padding: 16rpx 32rpx; border-radius: 999rpx;
  border: 2rpx solid rgba(184,122,63,0.45); background: rgba(184,122,63,0.55);
  color: #FFFFFF; font-size: 24rpx;
}
</style>
