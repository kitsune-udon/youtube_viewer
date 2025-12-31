<template>
  <Transition name="modal">
    <div
      v-if="show"
      ref="modalRef"
      class="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      @click="emit(EVENTS.CLOSE)"
    >
      <div v-focus-delay="100" class="modal-content" @click.stop>
        <!-- ヘッダー -->
        <div class="modal-header">
          <h3 id="modal-title" class="modal-title">
            {{ title }}
          </h3>
          <button
            v-tooltip="'閉じる'"
            class="close-btn"
            aria-label="モーダルを閉じる"
            @click="emit(EVENTS.CLOSE)"
          >
            <i class="mdi mdi-close"></i>
          </button>
        </div>

        <!-- ボディ -->
        <div class="modal-body">
          <!-- 詳細情報グリッド -->
          <div class="info-grid">
            <!-- サムネイル -->
            <div v-if="maxThumbnailUrl" class="info-item thumbnail-item">
              <img :src="maxThumbnailUrl" alt="動画サムネイル" class="thumbnail" />
            </div>

            <!-- 公開日時 -->
            <div v-if="videoInfo?.publishedAt" class="info-item">
              <i class="mdi mdi-calendar" aria-hidden="true"></i>
              <span class="info-label">公開日時:</span>
              <span class="info-value">{{ formatDate(videoInfo.publishedAt) }}</span>
            </div>

            <!-- 動画の長さ -->
            <div v-if="videoInfo?.duration" class="info-item">
              <i class="mdi mdi-clock-outline" aria-hidden="true"></i>
              <span class="info-label">動画の長さ:</span>
              <span class="info-value">{{ formatDuration(videoInfo.duration) }}</span>
            </div>

            <!-- カテゴリ -->
            <div v-if="videoInfo?.categoryId" class="info-item">
              <i class="mdi mdi-tag" aria-hidden="true"></i>
              <span class="info-label">カテゴリ:</span>
              <span class="info-value">{{ getCategoryName(videoInfo.categoryId) }}</span>
            </div>

            <!-- 公開状態 -->
            <div v-if="videoInfo?.privacyStatus" class="info-item">
              <i class="mdi mdi-shield-lock" aria-hidden="true"></i>
              <span class="info-label">公開状態:</span>
              <span class="info-value">{{ formatPrivacyStatus(videoInfo.privacyStatus) }}</span>
            </div>

            <!-- 配信開始予定時刻 -->
            <div v-if="videoInfo?.scheduledStartTime" class="info-item">
              <i class="mdi mdi-calendar-clock" aria-hidden="true"></i>
              <span class="info-label">配信開始予定:</span>
              <span class="info-value">{{ formatDate(videoInfo.scheduledStartTime) }}</span>
            </div>

            <!-- 実際の開始時刻 -->
            <div v-if="videoInfo?.actualStartTime" class="info-item">
              <i class="mdi mdi-play-circle" aria-hidden="true"></i>
              <span class="info-label">実際の開始時刻:</span>
              <span class="info-value">{{ formatDate(videoInfo.actualStartTime) }}</span>
            </div>

            <!-- 終了時刻 -->
            <div v-if="videoInfo?.actualEndTime" class="info-item">
              <i class="mdi mdi-stop-circle" aria-hidden="true"></i>
              <span class="info-label">終了時刻:</span>
              <span class="info-value">{{ formatDate(videoInfo.actualEndTime) }}</span>
            </div>

            <!-- タグ -->
            <div v-if="videoInfo?.tags && videoInfo.tags.length > 0" class="info-item tags-item">
              <i class="mdi mdi-tag-multiple" aria-hidden="true"></i>
              <span class="info-label">タグ:</span>
              <div class="tags-container">
                <span v-for="(tag, index) in videoInfo.tags" :key="index" class="tag">
                  {{ tag }}
                </span>
              </div>
            </div>
          </div>

          <!-- 動画タイトル -->
          <div v-if="title" class="title-section">
            <h4 class="section-title">タイトル</h4>
            <div class="title-text">
              {{ title }}
            </div>
          </div>

          <!-- 説明 -->
          <div v-if="description" class="description-section">
            <h4 class="section-title">説明</h4>
            <pre class="description-text">{{ description }}</pre>
          </div>

          <!-- 空状態 -->
          <div v-if="!description && !hasDetailInfo" class="empty-state">
            <i class="mdi mdi-information-outline" aria-hidden="true"></i>
            <span>動画情報を取得できませんでした</span>
          </div>
        </div>

        <!-- フッター -->
        <div class="modal-footer">
          <!-- チャンネル情報 -->
          <div v-if="videoInfo?.author" class="footer-info">
            <i class="mdi mdi-account" aria-hidden="true"></i>
            <span class="footer-label">チャンネル:</span>
            <span class="footer-value">{{ videoInfo.author }}</span>
          </div>

          <!-- Video ID -->
          <div v-if="videoInfo?.videoId" class="footer-info">
            <i class="mdi mdi-identifier" aria-hidden="true"></i>
            <span class="footer-label">Video ID:</span>
            <span class="footer-value">{{ videoInfo.videoId }}</span>
          </div>

          <!-- 再生数 -->
          <div v-if="videoInfo?.viewCount" class="footer-info">
            <i class="mdi mdi-eye" aria-hidden="true"></i>
            <span class="footer-label">再生数:</span>
            <span class="footer-value">{{ formatNumber(videoInfo.viewCount) }}</span>
          </div>

          <!-- 同時接続数（ライブ） -->
          <div v-if="videoInfo?.concurrentViewers" class="footer-info footer-info-live">
            <i class="mdi mdi-account-multiple" aria-hidden="true"></i>
            <span class="footer-label">視聴中:</span>
            <span class="footer-value">{{ formatNumber(videoInfo.concurrentViewers) }}</span>
          </div>

          <!-- 高評価数 -->
          <div v-if="videoInfo?.likeCount" class="footer-info">
            <i class="mdi mdi-thumb-up" aria-hidden="true"></i>
            <span class="footer-label">高評価:</span>
            <span class="footer-value">{{ formatNumber(videoInfo.likeCount) }}</span>
          </div>

          <!-- コメント数 -->
          <div v-if="videoInfo?.commentCount" class="footer-info">
            <i class="mdi mdi-comment" aria-hidden="true"></i>
            <span class="footer-label">コメント:</span>
            <span class="footer-value">{{ formatNumber(videoInfo.commentCount) }}</span>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { COLORS } from '../constants/colors'
import { EVENTS } from '../constants/events'
import { getCategoryName } from '../constants/youtube'
import type { VideoInfo } from '../types'
import { useFocusTrap } from '../utils/accessibility'
import { announceToScreenReader } from '../utils/accessibility'

// ========================================
// Props & Emits
// ========================================

interface Props {
  show: boolean
  title?: string
  videoInfo?: VideoInfo
  description?: string
}

const props = defineProps<Props>()

interface Emits {
  (_e: typeof EVENTS.CLOSE): void
}

const emit = defineEmits<Emits>()

// ========================================
// Computed
// ========================================

const hasDetailInfo = computed(() => {
  return (
    props.videoInfo?.publishedAt ||
    props.videoInfo?.thumbnails ||
    props.videoInfo?.tags ||
    props.videoInfo?.categoryId ||
    props.videoInfo?.duration ||
    props.videoInfo?.scheduledStartTime ||
    props.videoInfo?.actualStartTime ||
    props.videoInfo?.actualEndTime ||
    props.videoInfo?.privacyStatus
  )
})

const maxThumbnailUrl = computed(() => {
  const thumbnails = props.videoInfo?.thumbnails
  if (!thumbnails) return null

  return (
    thumbnails.maxres?.url ||
    thumbnails.standard?.url ||
    thumbnails.high?.url ||
    thumbnails.medium?.url ||
    thumbnails.default?.url ||
    null
  )
})

/**
 * 数値をカンマ区切りでフォーマット
 */
const formatNumber = (value: string | number): string => {
  const num = typeof value === 'string' ? parseInt(value, 10) : value
  if (isNaN(num)) return '0'
  return num.toLocaleString()
}

/**
 * 日付をフォーマット
 */
const formatDate = (dateString: string): string => {
  const date = new Date(dateString)
  return date.toLocaleString('ja-JP', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

/**
 * ISO 8601形式の動画の長さをフォーマット (例: PT1H2M10S -> 1:02:10)
 */
const formatDuration = (duration: string): string => {
  const match = duration.match(/PT(\d+H)?(\d+M)?(\d+S)?/)
  if (!match) return duration

  const hours = match[1] ? parseInt(match[1]) : 0
  const minutes = match[2] ? parseInt(match[2]) : 0
  const seconds = match[3] ? parseInt(match[3]) : 0

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
  }
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}

/**
 * 公開状態をフォーマット
 */
const formatPrivacyStatus = (status: string): string => {
  const statusMap: Record<string, string> = {
    public: '公開',
    unlisted: '限定公開',
    private: '非公開',
  }
  return statusMap[status] || status
}

// ========================================
// Modal Logic
// ========================================

const modalRef = ref<HTMLElement | null>(null)
const focusTrap = useFocusTrap(modalRef)

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && props.show) {
    emit(EVENTS.CLOSE)
  }
}

watch(
  () => props.show,
  newShow => {
    if (newShow) {
      focusTrap.activate()
      announceToScreenReader(`${props.title || '動画情報'}モーダルを開きました`, 'polite')
    } else {
      focusTrap.deactivate()
      announceToScreenReader('モーダルを閉じました', 'polite')
    }
  }
)

onMounted(() => {
  document.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleKeydown)
  focusTrap.deactivate()
})
</script>

<style scoped>
/* ========================================
 * モーダルレイアウト
 * ======================================== */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: v-bind('COLORS.SHADOW_MODAL');
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 10000;
  padding: 0;
  isolation: isolate;
  overflow: auto;
}

.modal-content {
  position: relative;
  z-index: 1;
  background: v-bind('COLORS.BG_PRIMARY');
  border: 1px solid v-bind('COLORS.BORDER_PRIMARY');
  border-radius: 16px;
  width: 800px;
  max-width: 90vw;
  max-height: 90vh;
  margin: auto;
  display: flex;
  flex-direction: column;
  box-shadow: 0 20px 60px v-bind('COLORS.SHADOW_HEAVY');
  overflow: hidden;
}

/* ========================================
 * ヘッダー
 * ======================================== */
.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 24px;
  border-bottom: 1px solid v-bind('COLORS.BORDER_SECONDARY');
  background: v-bind('COLORS.BG_PRIMARY');
  flex-shrink: 0;
}

.modal-title {
  margin: 0 20px 0 0;
  font-size: 18px;
  font-weight: 600;
  color: v-bind('COLORS.TEXT_PRIMARY');
  flex: 1;
  text-align: left;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.close-btn {
  padding: 6px;
  border: 1px solid transparent;
  border-radius: 6px;
  background: transparent;
  color: v-bind('COLORS.TEXT_SECONDARY');
  cursor: pointer;
  font-size: 24px;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
}

.close-btn:hover {
  background: v-bind('COLORS.BG_SECONDARY');
  color: v-bind('COLORS.DANGER');
  transform: scale(1.05);
}

.close-btn:active {
  transform: scale(0.95);
}

/* ========================================
 * ボディ
 * ======================================== */
.modal-body {
  padding: 20px 25px;
  overflow-y: auto;
  flex: 1;
  min-height: 200px;
}

/* ========================================
 * 情報グリッド
 * ======================================== */
.info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 12px;
  margin-bottom: 20px;
}

.info-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  background: v-bind('COLORS.BG_SECONDARY');
  border-radius: 8px;
  border: 1px solid transparent;
  transition: all 0.2s ease;
}

.info-item:hover {
  background: v-bind('COLORS.BG_DARK');
  border-color: v-bind('COLORS.BORDER_SECONDARY');
}

.info-item i {
  color: v-bind('COLORS.TEXT_SECONDARY');
  font-size: 18px;
  flex-shrink: 0;
  width: 20px;
  text-align: center;
}

.info-label {
  font-weight: 500;
  color: v-bind('COLORS.TEXT_SECONDARY');
  font-size: 13px;
  white-space: nowrap;
}

.info-value {
  color: v-bind('COLORS.TEXT_PRIMARY');
  font-size: 14px;
  word-break: break-word;
}

/* サムネイル */
.thumbnail-item {
  grid-column: 1 / -1;
  justify-content: center;
  padding: 0;
  background: transparent;
  border: none;
}

.thumbnail {
  width: auto;
  max-width: 100%;
  height: 240px;
  object-fit: contain;
  border-radius: 8px;
  border: 1px solid v-bind('COLORS.BORDER_SECONDARY');
  box-shadow: 0 4px 16px v-bind('COLORS.SHADOW');
}

/* タグ */
.tags-item {
  grid-column: 1 / -1;
  flex-direction: row;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.tags-item > i {
  flex-shrink: 0;
}

.tags-item > .info-label {
  margin-left: 0;
  flex-shrink: 0;
}

.tags-container {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  flex: 1;
}

.tag {
  display: inline-block;
  padding: 4px 12px;
  background: v-bind('COLORS.BG_DARK');
  color: v-bind('COLORS.TEXT_PRIMARY');
  border: 1px solid v-bind('COLORS.BORDER_SECONDARY');
  border-radius: 16px;
  font-size: 12px;
  font-weight: 400;
  white-space: nowrap;
  transition: all 0.2s ease;
}

.tag:hover {
  background: v-bind('COLORS.PRIMARY');
  color: white;
  border-color: v-bind('COLORS.PRIMARY');
}

/* ========================================
 * セクションタイトル
 * ======================================== */
.section-title {
  margin: 0 0 12px 0;
  font-size: 15px;
  font-weight: 600;
  color: v-bind('COLORS.TEXT_PRIMARY');
  display: flex;
  align-items: center;
  gap: 8px;
}

.section-title::before {
  content: '';
  display: block;
  width: 3px;
  height: 16px;
  background: v-bind('COLORS.PRIMARY');
  border-radius: 2px;
}

/* ========================================
 * タイトルセクション
 * ======================================== */
.title-section {
  margin-bottom: 20px;
  display: flex;
  flex-direction: column;
}

.title-text {
  margin: 0;
  padding: 16px;
  background: v-bind('COLORS.BG_SECONDARY');
  border: 1px solid v-bind('COLORS.BORDER_SECONDARY');
  border-radius: 8px;
  color: v-bind('COLORS.TEXT_PRIMARY');
  font-size: 15px;
  line-height: 1.6;
  font-weight: 500;
  word-wrap: break-word;
}

/* ========================================
 * 説明セクション
 * ======================================== */
.description-section {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.description-text {
  margin: 0;
  padding: 16px;
  background: v-bind('COLORS.BG_SECONDARY');
  border: 1px solid v-bind('COLORS.BORDER_SECONDARY');
  border-radius: 8px;
  color: v-bind('COLORS.TEXT_PRIMARY');
  white-space: pre-wrap;
  word-wrap: break-word;
  font-family: inherit;
  font-size: 13px;
  line-height: 1.7;
  flex: 1;
  overflow-y: auto;
  text-align: left;
}

/* ========================================
 * 空状態
 * ======================================== */
.empty-state {
  padding: 40px 30px;
  text-align: center;
  color: v-bind('COLORS.TEXT_SECONDARY');
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.empty-state i {
  font-size: 48px;
  opacity: 0.5;
  color: v-bind('COLORS.TEXT_SECONDARY');
}

/* ========================================
 * フッター
 * ======================================== */
.modal-footer {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px 16px;
  padding: 16px 24px;
  border-top: 1px solid v-bind('COLORS.BORDER_SECONDARY');
  background: v-bind('COLORS.BG_SECONDARY');
  flex-shrink: 0;
}

.footer-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.footer-info i {
  color: v-bind('COLORS.TEXT_SECONDARY');
  font-size: 16px;
  flex-shrink: 0;
}

.footer-info-live {
  animation: pulse 2s ease-in-out infinite;
}

.footer-info-live i {
  color: v-bind('COLORS.DANGER');
}

.footer-info-live .footer-value {
  color: v-bind('COLORS.DANGER');
  font-weight: 600;
}

@keyframes pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.7;
  }
}

.footer-label {
  font-weight: 500;
  color: v-bind('COLORS.TEXT_SECONDARY');
  font-size: 13px;
  white-space: nowrap;
}

.footer-value {
  color: v-bind('COLORS.TEXT_PRIMARY');
  font-size: 14px;
  font-weight: 400;
  word-break: break-word;
}

/* ========================================
 * アニメーション
 * ======================================== */
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.3s ease;
}

.modal-enter-active .modal-content,
.modal-leave-active .modal-content {
  transition: transform 0.3s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-from .modal-content,
.modal-leave-to .modal-content {
  transform: scale(0.9);
}
</style>
