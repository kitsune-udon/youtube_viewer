<template>
  <div v-animate="'fade-in'" class="player-wrapper">
    <div class="youtube-player" :class="{ active: props.isActive }">
      <div class="player-header">
        <div class="header-left">
          <div
            v-tooltip="title || `プレーヤー #${props.playerIndex}`"
            class="player-title"
            :class="{ clickable: true }"
            :tabindex="0"
            :aria-label="title || `プレーヤー #${props.playerIndex}`"
            role="button"
            @click="emitShowControls"
            @keydown.enter="emitShowControls"
          >
            {{ title || `プレーヤー #${props.playerIndex}` }}
          </div>
        </div>
        <button
          v-if="currentVideoId"
          v-tooltip="'動画情報を表示'"
          class="info-btn"
          aria-label="動画情報を表示"
          @click="businessLogic.showVideoInfo"
        >
          <i class="mdi mdi-information-outline" aria-hidden="true"></i>
        </button>
        <button
          v-if="currentVideoId"
          v-tooltip="isSolo ? 'ソロモードを解除' : 'ソロモード'"
          :class="['toggle-solo-btn', { active: isSolo }]"
          :aria-label="isSolo ? 'ソロモードを解除' : 'ソロモード'"
          :aria-pressed="isSolo"
          @click="$emit('toggle-solo')"
        >
          <i class="mdi mdi-headphones" aria-hidden="true"></i>
        </button>
        <button
          v-tooltip="'プレイヤーを削除'"
          class="remove-btn"
          aria-label="プレイヤーを削除"
          @click="$emit('remove')"
        >
          <i class="mdi mdi-close" aria-hidden="true"></i>
        </button>
      </div>
      <div class="player-container-wrapper">
        <div
          :id="playerId"
          class="player-container"
          role="region"
          :aria-label="`YouTube プレイヤー ${props.playerIndex}`"
        ></div>

        <!-- エラー表示 -->
        <div v-if="errorCode" class="error-overlay">
          <div class="error-content">
            <i class="mdi mdi-alert-circle error-icon" aria-hidden="true"></i>
            <p class="error-message">
              {{ errorMessage }}
            </p>
            <div class="error-actions">
              <a
                v-if="currentVideoId"
                :href="`https://www.youtube.com/watch?v=${currentVideoId}`"
                target="_blank"
                class="btn-youtube"
                rel="noopener noreferrer"
              >
                <i class="mdi mdi-youtube" aria-hidden="true"></i>
                YouTubeで開く
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, watch } from 'vue'
import { useYouTubePlayer } from '../composables/useYouTubePlayer'
import { useYouTubeAPIInit } from '../composables/useYouTubeAPI'
import { useSoloMode } from '../composables/useSoloMode'
import { usePlayerBusinessLogic } from '../composables/usePlayerBusinessLogic'
import { LAYOUT, PLAYER_SIZES } from '../constants/layout'
import { COLORS } from '../constants/colors'
import { BUTTON_STYLES, INPUT_STYLES } from '../constants/styles'
import { EVENTS } from '../constants/events'
import type { VideoInfo } from '../types'
import { useStore } from '../stores/useStore'

const store = useStore()
const currentSize = computed(() => PLAYER_SIZES[store.state.playerSize])

// Props定義
interface Props {
  playerIndex: number
  defaultVideoId?: string
  videoUrl?: string
  isSolo?: boolean
  soloActive?: boolean
  initialVolume?: number
  initialMuted?: boolean
  initialLooping?: boolean
  isActive?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  defaultVideoId: '',
  videoUrl: '',
  isSolo: false,
  soloActive: false,
  initialVolume: 100,
  initialMuted: false,
  initialLooping: false,
  isActive: false,
})

interface Emits {
  (e: typeof EVENTS.UPDATE_TITLE, title: string): void
  (e: typeof EVENTS.UPDATE_VOLUME, volume: number): void
  (e: typeof EVENTS.UPDATE_MUTED, muted: boolean): void
  (e: typeof EVENTS.UPDATE_LOOPING, looping: boolean): void
  (e: typeof EVENTS.UPDATE_CURRENT_VIDEO_ID, videoId: string): void
  (e: typeof EVENTS.REMOVE): void
  (e: typeof EVENTS.TOGGLE_SOLO): void
  (e: typeof EVENTS.PLAYER_READY): void
  // Component instance type - using unknown to avoid circular reference
  (e: typeof EVENTS.SHOW_CONTROLS, playerInstance: unknown): void
  (e: 'show-video-info', data: { title: string; videoInfo: VideoInfo; description: string }): void
}

const emit = defineEmits<Emits>()

interface SoloModeApplier {
  applySoloModeWithDelay: (delay?: number) => void
  applyNow: () => void
  logSoloChange: () => void
}

let soloModeApplier: SoloModeApplier | null = null

const playerInstance = useYouTubePlayer(props, emit, {
  onPlayerReady: () => {
    if (soloModeApplier) {
      soloModeApplier.applySoloModeWithDelay()
    }
  },
})

const {
  playerId,
  videoId,
  currentVideoId,
  title,
  description,
  videoInfo,
  isMuted,
  volume,
  isLooping,
  playerState,
  errorCode,
  errorMessage,
  initPlayer,
  loadVideo,
  play,
  pause,
  stop,
  seekToLive,
  toggleMute,
  changeVolume,
  toggleLoop,
  destroyPlayer,
  fetchDescription,
  getPlayer,
  isReady,
} = playerInstance

const emitShowControls = () => {
  if (props.isActive) {
    emit('close-controls')
  } else {
    emit(EVENTS.SHOW_CONTROLS, playerInstance)
  }
}

defineExpose({
  videoId,
  currentVideoId,
  isMuted,
  volume,
  isLooping,
  playerState,
  loadVideo,
  play,
  pause,
  stop,
  seekToLive,
  toggleMute,
  changeVolume,
  toggleLoop,
})

watch(currentVideoId, (newVideoId, oldVideoId) => {
  if (newVideoId) {
    if (oldVideoId === undefined || newVideoId !== oldVideoId) {
      emit(EVENTS.UPDATE_CURRENT_VIDEO_ID, newVideoId)
    }
  }
})

soloModeApplier = useSoloMode(props, getPlayer, { isMuted, volume })

const { applyNow } = soloModeApplier

const businessLogic = usePlayerBusinessLogic(
  { videoId, currentVideoId },
  { loadVideo, fetchDescription, stop },
  {
    showVideoInfo: () => {
      emit('show-video-info', {
        title: title.value,
        videoInfo: videoInfo.value,
        description: description.value,
      })
    },
  }
)

useYouTubeAPIInit(() => {
  initPlayer()
})

onBeforeUnmount(() => {
  destroyPlayer()
})

watch(
  [() => props.isSolo, () => props.soloActive],
  () => {
    if (isReady()) {
      applyNow()
    }
  },
  { immediate: true }
)

watch(
  () => store.state.playerSize,
  newSize => {
    const player = getPlayer()
    if (player && isReady()) {
      const size = PLAYER_SIZES[newSize]
      player.setSize(size.width, size.height)

      // 画質変更は動画が再生中の場合のみ有効
      const playerState = player.getPlayerState()
      const isPlaying = playerState === 1 || playerState === 2 || playerState === 3 // playing, paused, buffering

      if (isPlaying) {
        const availableQualities = player.getAvailableQualityLevels()
        if (availableQualities && availableQualities.length > 0) {
          // サイズに応じた推奨画質を決定
          // YouTube画質レベル: hd2160(2160p), hd1440(1440p), hd1080(1080p), hd720(720p),
          //                   large(480p), medium(360p), small(240p), tiny(144p)
          let preferredQuality: string

          if (size.height >= 720) {
            // LARGE (720p): HD画質を優先
            preferredQuality =
              availableQualities.find(q => q === 'hd1080' || q === 'hd720') ??
              availableQualities.find(q => q === 'large') ??
              availableQualities[0]!
          } else if (size.height >= 480) {
            // MEDIUM (480p): 720p〜480pを推奨
            preferredQuality =
              availableQualities.find(q => q === 'hd720' || q === 'large') ??
              availableQualities.find(q => q === 'medium') ??
              availableQualities[0]!
          } else if (size.height >= 360) {
            // NORMAL (360p): 480p〜360pを推奨
            preferredQuality =
              availableQualities.find(q => q === 'large' || q === 'medium') ??
              availableQualities.find(q => q === 'small') ??
              availableQualities[0]!
          } else if (size.height >= 240) {
            // SMALL (240p): 360p〜240pを推奨
            preferredQuality =
              availableQualities.find(q => q === 'medium' || q === 'small') ??
              availableQualities.find(q => q === 'tiny') ??
              availableQualities[availableQualities.length - 1]!
          } else {
            // TINY (180p以下): 最低画質を優先
            preferredQuality =
              availableQualities.find(q => q === 'tiny' || q === 'small') ??
              availableQualities[availableQualities.length - 1]!
          }

          player.setPlaybackQuality(preferredQuality)
        }
      }
    }
  }
)
</script>

<style scoped>
.player-wrapper {
  position: relative;
  width: calc(v-bind('currentSize.width + "px"') + v-bind('LAYOUT.BORDER_WIDTH * 2 + "px"'));
  height: calc(
    v-bind('currentSize.height + "px"') +
      v-bind(
        'LAYOUT.PLAYER_HEADER_PADDING * 2 + LAYOUT.HEADER_CONTENT_HEIGHT + 2 + LAYOUT.BORDER_WIDTH * 2 + "px"'
      )
  );
}

.youtube-player {
  position: relative;
  border: v-bind('LAYOUT.BORDER_WIDTH + "px"') solid v-bind('COLORS.BORDER_PRIMARY');
  border-radius: v-bind('LAYOUT.BORDER_RADIUS + "px"');
  background: v-bind('COLORS.BG_PRIMARY');
  overflow: hidden;
  width: calc(v-bind('currentSize.width + "px"') + v-bind('LAYOUT.BORDER_WIDTH * 2 + "px"'));
  height: calc(
    v-bind('currentSize.height + "px"') +
      v-bind(
        'LAYOUT.PLAYER_HEADER_PADDING * 2 + LAYOUT.HEADER_CONTENT_HEIGHT + 2 + LAYOUT.BORDER_WIDTH * 2 + "px"'
      )
  );
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  z-index: 1;
  box-shadow: 0 4px 6px v-bind('COLORS.SHADOW');
  transition: all 0.3s ease;
}

.youtube-player.active {
  border-color: v-bind('COLORS.PRIMARY');
  border-width: 3px;
  box-shadow:
    0 0 0 3px v-bind('COLORS.PRIMARY_TRANSPARENT'),
    0 8px 16px v-bind('COLORS.SHADOW');
  transform: scale(1.02);
  z-index: 2;
}

.player-header {
  flex-shrink: 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: v-bind('LAYOUT.PLAYER_HEADER_PADDING + "px"') 15px;
  background: linear-gradient(
    135deg,
    v-bind('COLORS.BG_PRIMARY') 0%,
    v-bind('COLORS.BG_SECONDARY') 100%
  );
  border-bottom: 2px solid v-bind('COLORS.BORDER_PRIMARY');
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
  overflow: hidden;
}

.player-container-wrapper {
  position: relative;
  width: v-bind('currentSize.width + "px"');
  height: v-bind('currentSize.height + "px"');
  flex-shrink: 0;
  display: flex;
  overflow: hidden;
}

.player-container {
  width: v-bind('currentSize.width + "px"');
  height: v-bind('currentSize.height + "px"');
  display: flex;
  justify-content: center;
  align-items: center;
  background: v-bind('COLORS.BG_BLACK');
  overflow: hidden;
}

.player-title {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  margin: 0 8px 0 0;
  font-weight: 500;
  font-size: 15px;
  color: v-bind('COLORS.TEXT_PRIMARY');
  text-align: left;
  transition: all 0.2s ease;
  line-height: 1.4;
}

.player-title.clickable {
  cursor: pointer;
}

.player-title.clickable:hover {
  color: v-bind('COLORS.PRIMARY');
  transform: translateX(2px);
}

.remove-btn {
  padding: 6px 10px;
  border: 1px solid transparent;
  border-radius: v-bind('BUTTON_STYLES.BORDER_RADIUS');
  background: transparent;
  color: v-bind('COLORS.TEXT_SECONDARY');
  cursor: pointer;
  font-size: 20px;
  transition: all 0.2s ease;
  font-weight: v-bind('BUTTON_STYLES.FONT_WEIGHT');
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
}

.remove-btn:hover {
  background: v-bind('COLORS.DANGER');
  color: white;
  transform: scale(1.05);
}

.remove-btn:active {
  transform: scale(0.95);
}

.info-btn {
  padding: 6px 10px;
  border: 1px solid transparent;
  border-radius: v-bind('BUTTON_STYLES.BORDER_RADIUS');
  background: transparent;
  color: v-bind('COLORS.TEXT_SECONDARY');
  cursor: pointer;
  font-size: 20px;
  transition: all 0.2s ease;
  font-weight: v-bind('BUTTON_STYLES.FONT_WEIGHT');
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  margin-right: 8px;
}

.info-btn:hover {
  background: v-bind('COLORS.PRIMARY');
  color: white;
  transform: scale(1.05);
}

.info-btn:active {
  transform: scale(0.95);
}

.toggle-chat-btn {
  padding: 6px 10px;
  border: 1px solid transparent;
  border-radius: v-bind('BUTTON_STYLES.BORDER_RADIUS');
  background: transparent;
  color: v-bind('COLORS.TEXT_SECONDARY');
  cursor: pointer;
  font-size: 20px;
  transition: all 0.2s ease;
  font-weight: v-bind('BUTTON_STYLES.FONT_WEIGHT');
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  margin-right: 8px;
}

.toggle-chat-btn:hover {
  background: v-bind('COLORS.SECONDARY');
  color: white;
  transform: scale(1.05);
}

.toggle-chat-btn.active {
  background: v-bind('COLORS.SECONDARY');
  color: white;
}

.toggle-chat-btn:active {
  transform: scale(0.95);
}

.toggle-solo-btn {
  padding: 6px 10px;
  border: 1px solid transparent;
  border-radius: v-bind('BUTTON_STYLES.BORDER_RADIUS');
  background: transparent;
  color: v-bind('COLORS.TEXT_SECONDARY');
  cursor: pointer;
  font-size: 20px;
  transition: all 0.2s ease;
  font-weight: v-bind('BUTTON_STYLES.FONT_WEIGHT');
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  margin-right: 8px;
}

.toggle-solo-btn:hover {
  background: v-bind('COLORS.SUCCESS');
  color: white;
  transform: scale(1.05);
}

.toggle-solo-btn.active {
  background: v-bind('COLORS.SUCCESS');
  color: white;
}

.toggle-solo-btn:active {
  transform: scale(0.95);
}
.toggle-solo-btn {
  padding: 6px 10px;
  border: 1px solid transparent;
  border-radius: v-bind('BUTTON_STYLES.BORDER_RADIUS');
  background: transparent;
  color: v-bind('COLORS.TEXT_SECONDARY');
  cursor: pointer;
  font-size: 20px;
  transition: all 0.2s ease;
  font-weight: v-bind('BUTTON_STYLES.FONT_WEIGHT');
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  margin-right: 8px;
}

.toggle-solo-btn:active {
  transform: scale(0.95);
}
.load-area {
  display: flex;
  gap: 10px;
  padding: 10px 15px;
  flex: 1;
}

.video-input {
  flex: 1;
  padding: v-bind('INPUT_STYLES.PADDING');
  border: v-bind('INPUT_STYLES.BORDER_WIDTH') solid v-bind('COLORS.BORDER_SECONDARY');
  border-radius: v-bind('INPUT_STYLES.BORDER_RADIUS');
  background: v-bind('COLORS.BG_SECONDARY');
  color: v-bind('COLORS.TEXT_PRIMARY');
  font-size: v-bind('INPUT_STYLES.FONT_SIZE');
  transition: v-bind('INPUT_STYLES.TRANSITION');
}

.video-input:focus {
  outline: none;
  border-color: v-bind('COLORS.PRIMARY');
  box-shadow: 0 0 0 3px v-bind('COLORS.PRIMARY_TRANSPARENT');
}

.btn-load {
  padding: v-bind('BUTTON_STYLES.PADDING');
  border: v-bind('BUTTON_STYLES.BORDER_WIDTH') solid v-bind('COLORS.PRIMARY');
  border-radius: v-bind('BUTTON_STYLES.BORDER_RADIUS');
  background: v-bind('COLORS.PRIMARY');
  color: white;
  cursor: pointer;
  font-size: v-bind('BUTTON_STYLES.FONT_SIZE');
  font-weight: v-bind('BUTTON_STYLES.FONT_WEIGHT');
  transition: v-bind('BUTTON_STYLES.TRANSITION');
  white-space: nowrap;
  display: flex;
  align-items: center;
  gap: 6px;
}

.btn-load:hover {
  background: v-bind('COLORS.PRIMARY_HOVER');
  border-color: v-bind('COLORS.PRIMARY_HOVER');
}

.btn-load:active {
  transform: v-bind('BUTTON_STYLES.ACTIVE_TRANSFORM');
}

/* ========================================
 * エラー表示
 * ======================================== */
.error-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.85);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10;
  border-radius: 8px;
}

.error-content {
  text-align: center;
  padding: clamp(8px, 3%, 30px);
  max-width: min(85%, 400px);
  max-height: 90%;
  width: 100%;
  box-sizing: border-box;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.error-icon {
  font-size: clamp(20px, 8vw, 64px);
  color: v-bind('COLORS.DANGER');
  margin-bottom: clamp(4px, 1.5%, 12px);
  animation: pulse 2s ease-in-out infinite;
  flex-shrink: 0;
}

.error-message {
  color: white;
  font-size: clamp(10px, 2.5vw, 16px);
  line-height: 1.4;
  margin: 0 0 clamp(8px, 2%, 16px) 0;
  word-wrap: break-word;
  overflow-wrap: break-word;
  hyphens: auto;
  flex-shrink: 1;
}

.error-actions {
  display: flex;
  gap: clamp(6px, 1.5%, 12px);
  flex-shrink: 0;
  justify-content: center;
  flex-wrap: wrap;
}

.btn-youtube {
  display: inline-flex;
  align-items: center;
  gap: clamp(3px, 1%, 8px);
  padding: clamp(4px, 1.5%, 10px) clamp(8px, 2.5%, 20px);
  background: #ff0000;
  color: white;
  text-decoration: none;
  border-radius: 4px;
  font-weight: 600;
  font-size: clamp(10px, 2vw, 14px);
  transition: all 0.2s ease;
  white-space: nowrap;
}

.btn-youtube:hover {
  background: #cc0000;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(255, 0, 0, 0.3);
}

.btn-youtube i {
  font-size: clamp(14px, 2.5vw, 20px);
}

@keyframes pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.6;
  }
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
</style>
