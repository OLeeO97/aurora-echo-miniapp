<template>
  <view v-if="visible" class="card-overlay show">
    <view class="card-backdrop" @tap="onClose"></view>
    <view class="card-popup" :style="{ paddingTop: popupHeaderGap + 'rpx' }">
      <!-- 头部 -->
      <view class="popup-head">
        <text class="popup-title">灵光内容</text>
        <text class="text-btn" @tap="onEditCard">{{ editingCard ? '取消' : '编辑灵光' }}</text>
        <text class="text-btn danger" @tap="onDeleteCard">删除</text>
        <view class="popup-close" @tap="onClose"><text class="close-x">×</text></view>
      </view>

      <!-- 主体 -->
      <view class="popup-body">
        <view class="detail-card">
          <view class="memo-corner"></view>

          <!-- 卡片正文（编辑态） -->
          <template v-if="editingCard">
            <scroll-view class="detail-scroll detail-card-inner inline-edit" scroll-y
              :show-scrollbar="detailScrolling" @touchmove="onDetailScroll">
              <textarea
                class="inline-textarea"
                v-model="editCardText"
                placeholder="灵光内容"
                maxlength="2000"
              />
            </scroll-view>
            <view class="inline-actions">
              <text class="inline-btn" @tap="editingCard = false">取消</text>
              <text class="inline-btn primary" @tap="onSaveCard">保存</text>
            </view>
          </template>
          <!-- 卡片正文（展示态） -->
          <scroll-view v-else class="detail-scroll detail-card-inner" :scroll-y="card.content?.length > 60"
            :show-scrollbar="detailScrolling" @touchmove="onDetailScroll">
            <view class="detail-content">
              <text class="detail-time">{{ formatTime(card.createdAt) }}</text>
              <text class="detail-text">{{ card.content }}</text>
            </view>
          </scroll-view>

          <view class="detail-divider"></view>
          <scroll-view class="idea-scroll" :scroll-y="editingIdeaIdx >= 0 || ideas.length > 2"
            :show-scrollbar="ideaScrolling" @touchmove="onIdeaScroll">
            <view class="idea-head">
              <text>回响记录</text>
              <text>{{ ideas.length }} 则</text>
            </view>
            <block v-for="(idea, idx) in ideas" :key="idea.id">
              <view v-if="editingIdeaIdx === idx" class="idea-item">
                <view class="idea-top"><text class="idea-time">{{ formatTime(idea.createdAt) }}</text></view>
                <textarea class="inline-textarea" v-model="editIdeaText"
                  placeholder="回响内容" maxlength="200" />
                <view class="inline-actions">
                  <text class="inline-btn" @tap="editingIdeaIdx = -1">取消</text>
                  <text class="inline-btn primary" @tap="onSaveIdea(idea.id)">保存</text>
                </view>
              </view>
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
            <view v-if="ideas.length === 0" class="idea-empty">还没有回响，落笔为记。</view>
          </scroll-view>
        </view>
      </view>

      <view v-if="composerOpen" class="idea-composer">
        <textarea class="composer-textarea" v-model="newIdea"
          placeholder="写下新的回响..." maxlength="200" />
        <view class="composer-submit" @tap="onSubmitIdea">提交</view>
      </view>

      <!-- 底部胶囊 -->
      <view class="popup-actions">
        <view class="idea-toggle-btn" @tap="onToggleComposer">{{ composerOpen ? '收起输入' : '写回响' }}</view>
        <view class="collapse-btn" @tap="onClose">收起</view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { api } from '../../api'

const sysInfo = uni.getSystemInfoSync()
const menuBtn = typeof uni.getMenuButtonBoundingClientRect === 'function'
  ? uni.getMenuButtonBoundingClientRect()
  : null
const windowHeightRpx = Math.round(750 * sysInfo.windowHeight / sysInfo.windowWidth)
const popupTopRpx = Math.round(windowHeightRpx * 0.09)
const capsuleBottomRpx = Math.round((menuBtn?.bottom ?? ((sysInfo.statusBarHeight ?? 20) + 32)) * 750 / sysInfo.windowWidth)
const popupHeaderGap = Math.max(0, capsuleBottomRpx + 16 - popupTopRpx)

const props = defineProps<{ visible: boolean; card: any }>()
const emit = defineEmits<{
  (e: 'close'): void
  (e: 'updated', content?: string): void
  (e: 'deleted', id: string): void
}>()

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
  editingCard.value = false
  emit('updated', newContent)
  uni.showToast({ title: '灵光已更新', icon: 'success' })
}
async function onDeleteCard() {
  uni.showModal({
    title: '删除灵光', content: '删除后进入回收站，确定吗？',
    success: async (r) => {
      if (r.confirm) {
        const id = props.card.id
        await api.delete(`/cards/${id}`)
        emit('close')
        emit('deleted', id)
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
  await loadIdeas()
}
async function onDeleteIdea(id: string) {
  await api.delete(`/ideas/${id}`)
  await loadIdeas()
}
async function onSubmitIdea() {
  if (!newIdea.value.trim()) return
  await api.post(`/cards/${props.card.id}/ideas`, { content: newIdea.value.trim() })
  newIdea.value = ''
  composerOpen.value = false
  await loadIdeas()
  uni.showToast({ title: '新回响已提交', icon: 'success' })
}
</script>

<style scoped>
/* 严格照抄原型 477-553 行 + 286-347 行，1px=2rpx */
.card-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; z-index: 1000; }
.card-backdrop {
  position: absolute; top: 0; left: 0; right: 0; bottom: 0; background: rgba(84,72,60,0.42);
  backdrop-filter: blur(32rpx) saturate(0.9);
  animation: overlayFade 0.24s both;
}
@keyframes overlayFade { from { opacity: 0; } to { opacity: 1; } }

.card-popup {
  position: absolute; left: 50%; top: 50%;
  width: calc(100% - 64rpx); height: 82%; max-height: 88%;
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
.popup-body {
  flex: 1; min-height: 0; display: flex; flex-direction: column;
  padding: 8rpx 8rpx 16rpx; box-sizing: border-box;
}

/* 详情卡 */
.detail-card {
  position: relative; border-radius: 24rpx;
  padding: 48rpx;
  flex: 1; min-height: 0; height: auto;
  display: flex; flex-direction: column; box-sizing: border-box;
  border: 2rpx solid rgba(255,255,255,0.62);
  background: rgba(255,253,248,0.84); color: #2C2620;
  backdrop-filter: blur(36rpx) saturate(1.12);
  box-shadow: 0 32rpx 80rpx rgba(50,38,26,0.16), inset 0 2rpx 0 rgba(255,255,255,0.72);
}
.detail-scroll { flex: 1; min-height: 0; }
.detail-card-inner {
  position: relative; min-height: 240rpx;
  padding: 8rpx 8rpx 8rpx 48rpx;
  display: flex; flex-direction: column; align-items: flex-start; word-break: break-word; overflow-wrap: break-word;
}
.detail-card-inner.inline-edit { gap: 0; padding: 0; }
.memo-corner {
  position: absolute; left: 0; top: 4rpx; width: 24rpx; height: 40rpx;
  border-left: 4rpx solid rgba(150,130,105,0.42);
  border-top: 4rpx solid rgba(150,130,105,0.42);
  border-radius: 8rpx 0 0 0;
}
.detail-content { display: flex; flex-direction: column; }
.detail-time { font-size: 20rpx; color: #B5A99C; margin-bottom: 12rpx; }
.detail-text { font-size: 34rpx; line-height: 1.8; color: inherit; font-weight: 500; word-break: break-word; overflow-wrap: break-word; }

/* 想法记录（原型 318-353、519-559 行，1px=2rpx） */
.detail-divider { height: 2rpx; background: rgba(150,130,105,0.28); flex: none; margin: 24rpx 0; }
.idea-scroll { flex: 1; min-height: 0; }
.idea-head {
  display: flex; align-items: baseline; justify-content: space-between;
  font-size: 22rpx; color: #A09284; margin: 0 4rpx 12rpx; padding-left: 40rpx;
}
.idea-item { padding: 18rpx 0 18rpx 40rpx; border: 0; }
.idea-top { display: flex; align-items: center; justify-content: space-between; }
.idea-actions { display: flex; align-items: center; gap: 16rpx; }
.idea-remove, .idea-edit { font-size: 20rpx; padding: 4rpx; }
.idea-remove { color: #B0A69B; }
.idea-edit { color: #B87A3F; }
.idea-time { font-size: 20rpx; color: #A89E94; }
.idea-content { font-size: 24rpx; line-height: 1.7; margin-top: 6rpx; white-space: pre-wrap; color: #8D8176; }
.idea-empty { font-size: 24rpx; color: #B0A69B; padding: 8rpx 4rpx 16rpx 40rpx; }
.idea-item .inline-textarea { height: 140rpx; min-height: 140rpx; margin-top: 12rpx; }

/* 编辑态 */
.inline-textarea {
  font-size: 28rpx; line-height: 1.75; color: #332922;
  width: 100%; height: 480rpx; padding: 20rpx 24rpx;
  box-sizing: border-box;
  border: 2rpx solid #EFE9DE; border-radius: 24rpx;
  background: rgba(255,255,255,0.86);
}
.inline-actions {
  flex: none; display: flex; justify-content: flex-end;
  gap: 16rpx; width: 100%; padding-top: 20rpx;
}
.inline-btn {
  font-size: 24rpx; padding: 14rpx 36rpx; border-radius: 999rpx;
  border: 2rpx solid rgba(150,130,105,0.18);
  background: rgba(255,255,255,0.72);
  backdrop-filter: blur(12rpx);
  color: #8D8176;
}
.inline-btn.primary {
  background: #B87A3F; border-color: #B87A3F; color: #FFFFFF;
  box-shadow: 0 6rpx 16rpx rgba(184,122,63,0.22);
}

/* 底部胶囊 */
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
.idea-composer { padding: 0 16rpx 24rpx; }
.composer-textarea {
  width: 100%; min-height: 144rpx; padding: 24rpx 32rpx; box-sizing: border-box;
  border-radius: 24rpx; border: 2rpx solid rgba(255,255,255,0.55);
  background: rgba(255,253,248,0.9); color: #332922; font-size: 28rpx; line-height: 1.75;
}
.composer-submit {
  margin-top: 16rpx; padding: 16rpx; border-radius: 16rpx;
  background: #B87A3F; color: #FFFFFF; font-size: 26rpx; text-align: center;
}
</style>
