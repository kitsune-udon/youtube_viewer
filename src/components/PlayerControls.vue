<template>
  <div
    class="controls"
    :class="{ closing: isClosing }"
    role="toolbar"
    aria-label="プレイヤーコントロール"
  >
    <!-- 閉じるボタン -->
    <button
      v-tooltip="'コントロールを閉じる'"
      class="btn btn-close"
      aria-label="コントロールを閉じる"
      @click="$emit('close')"
    >
      <i class="mdi mdi-close" aria-hidden="true"></i>
    </button>

    <!-- チャットボタン -->
    <button
      v-if="hasVideo"
      v-tooltip="'チャットを新しいウィンドウで開く'"
      class="btn btn-chat"
      aria-label="チャットを新しいウィンドウで開く"
      @click="$emit('open-chat-window')"
    >
      <i class="mdi mdi-message-text-outline" aria-hidden="true"></i>
    </button>

    <!-- 再生制御 -->
    <div class="control-group playback-group" role="group" aria-label="再生制御">
      <!-- 再生状態表示 -->
      <div v-if="hasVideo && playerState !== undefined" class="play-state-display">
        <div class="play-state-indicator" :class="getStateClass(playerState)">
          <i :class="getStateIcon(playerState)" aria-hidden="true"></i>
        </div>
        <span class="state-label">{{ getStateLabel(playerState) }}</span>
      </div>

      <!-- 再生ボタン -->
      <button v-tooltip="'再生'" class="btn" aria-label="再生" @click="$emit('play')">
        <i class="mdi mdi-play" aria-hidden="true"></i>
      </button>
      <button v-tooltip="'一時停止'" class="btn" aria-label="一時停止" @click="$emit('pause')">
        <i class="mdi mdi-pause" aria-hidden="true"></i>
      </button>
      <button v-tooltip="'停止'" class="btn" aria-label="停止" @click="$emit('stop')">
        <i class="mdi mdi-stop" aria-hidden="true"></i>
      </button>
      <button
        v-if="hasVideo"
        v-tooltip="'ライブの最新位置に移動'"
        class="btn btn-live"
        aria-label="ライブに移動"
        @click="$emit('seek-to-live')"
      >
        <i class="mdi mdi-skip-forward" aria-hidden="true"></i>
      </button>

      <!-- ループボタン -->
      <button
        v-tooltip="isLooping ? 'ループ解除' : 'ループ再生'"
        :class="['btn', 'btn-loop', { active: isLooping }]"
        :aria-pressed="isLooping"
        aria-label="ループ再生"
        @click="$emit('toggle-loop')"
      >
        <i class="mdi mdi-repeat" aria-hidden="true"></i>
      </button>
    </div>

    <!-- 音声制御 -->
    <div class="control-group audio-group" role="group" aria-label="音声制御">
      <div class="audio-buttons">
        <button
          v-tooltip="isSolo ? 'ソロ解除' : 'ソロ再生'"
          :class="['btn', 'btn-solo', { active: isSolo }]"
          :aria-pressed="isSolo"
          aria-label="ソロ再生"
          @click="$emit('toggle-solo')"
        >
          <i class="mdi mdi-headphones" aria-hidden="true"></i>
        </button>
        <button
          v-tooltip="isMuted ? 'ミュート解除' : 'ミュート'"
          :class="['btn', 'btn-mute', { active: isMuted }]"
          :aria-pressed="isMuted"
          :aria-label="isMuted ? 'ミュート解除' : 'ミュート'"
          @click="$emit('toggle-mute')"
        >
          <i :class="isMuted ? 'mdi mdi-volume-off' : 'mdi mdi-volume-high'" aria-hidden="true"></i>
        </button>
      </div>
      <div class="audio-slider">
        <label for="volume-slider-{{ videoId }}" class="visually-hidden">音量</label>
        <input
          :id="'volume-slider-' + videoId"
          type="range"
          min="0"
          max="100"
          :value="volume"
          class="volume-slider"
          :disabled="isMuted"
          :aria-label="`音量: ${volume}%`"
          aria-valuemin="0"
          aria-valuemax="100"
          :aria-valuenow="volume"
          @input="$emit('update:volume', ($event.target as HTMLInputElement).value)"
        />
        <span class="volume-label" aria-live="polite">{{ volume }}</span>
      </div>
    </div>

    <!-- 動画読み込み -->
    <div class="control-group load-group" role="group" aria-label="動画読み込み">
      <label :for="'video-input-' + videoId" class="visually-hidden">
        YouTube Video IDまたはURL
      </label>
      <input
        :id="'video-input-' + videoId"
        :value="videoId"
        placeholder="YouTube Video ID or URL"
        class="video-input"
        aria-label="YouTube Video IDまたはURL"
        @input="$emit('update:videoId', ($event.target as HTMLInputElement).value)"
        @keyup.enter="$emit('load')"
      />
      <button
        v-tooltip="'動画を読み込む'"
        class="btn btn-load"
        aria-label="動画を読み込む"
        @click="$emit('load')"
      >
        <i class="mdi mdi-reload" aria-hidden="true"></i>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { COLORS } from '../constants/colors'
import { EVENTS } from '../constants/events'

interface Props {
  videoId?: string
  isMuted?: boolean
  volume?: number
  isSolo?: boolean
  showChat?: boolean
  hasVideo?: boolean
  isLooping?: boolean
  playerState?: number
  playerIndex?: number
  isClosing?: boolean
}

defineProps<Props>()

const getStateClass = (state: number): string => {
  switch (state) {
    case 1:
      return 'playing'
    case 2:
      return 'paused'
    case 3:
      return 'buffering'
    case 0:
      return 'ended'
    case 5:
      return 'cued'
    default:
      return 'unstarted'
  }
}

const getStateIcon = (state: number): string => {
  switch (state) {
    case 1:
      return 'mdi mdi-play'
    case 2:
      return 'mdi mdi-pause'
    case 3:
      return 'mdi mdi-loading mdi-spin'
    case 0:
      return 'mdi mdi-stop'
    case 5:
      return 'mdi mdi-playlist-check'
    default:
      return 'mdi mdi-circle-outline'
  }
}

const getStateLabel = (state: number): string => {
  switch (state) {
    case 1:
      return '再生中'
    case 2:
      return '一時停止'
    case 3:
      return '読み込み中'
    case 0:
      return '終了'
    case 5:
      return 'キュー済み'
    default:
      return '未開始'
  }
}

interface Emits {
  (_e: 'update:videoId', value: string): void
  (_e: typeof EVENTS.UPDATE_VIDEO_ID, value: string): void
  (_e: typeof EVENTS.UPDATE_VOLUME, value: number): void
  (_e: typeof EVENTS.LOAD): void
  (_e: typeof EVENTS.PLAY): void
  (_e: typeof EVENTS.PAUSE): void
  (_e: typeof EVENTS.STOP): void
  (_e: 'seek-to-live'): void
  (_e: typeof EVENTS.TOGGLE_MUTE): void
  (_e: typeof EVENTS.TOGGLE_LOOP): void
  (_e: typeof EVENTS.TOGGLE_SOLO): void
  (_e: typeof EVENTS.TOGGLE_CHAT): void
  (_e: typeof EVENTS.OPEN_CHAT_WINDOW): void
  (_e: typeof EVENTS.CLOSE): void
}

defineEmits<Emits>()
</script>

<style scoped>
.controls {
  position: fixed;
  bottom: 16px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 1000;
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 12px;
  padding: 12px 20px;
  max-width: 1200px;
  width: calc(100% - 32px);
  background: linear-gradient(
    135deg,
    v-bind('COLORS.BG_PRIMARY') 0%,
    v-bind('COLORS.BG_SECONDARY') 100%
  );
  border: 2px solid v-bind('COLORS.BORDER_PRIMARY');
  border-radius: 8px;
  box-sizing: border-box;
  box-shadow: 0 4px 6px v-bind('COLORS.SHADOW');
  animation: slideUp 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.controls.closing {
  animation: slideDown 0.2s cubic-bezier(0.4, 0, 1, 1) forwards;
}

@keyframes slideUp {
  from {
    transform: translate(-50%, calc(100% + 20px));
    opacity: 0;
  }
  to {
    transform: translate(-50%, 0);
    opacity: 1;
  }
}

@keyframes slideDown {
  from {
    transform: translate(-50%, 0);
    opacity: 1;
  }
  to {
    transform: translate(-50%, calc(100% + 20px));
    opacity: 0;
  }
}

.btn-close {
  padding: 6px;
  background: transparent;
  color: v-bind('COLORS.TEXT_SECONDARY');
  border: 1px solid transparent;
  border-radius: 4px;
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
  cursor: pointer;
}

.btn-close:hover {
  background: v-bind('COLORS.DANGER');
  color: white;
  transform: scale(1.05);
}

.btn-close:active {
  transform: scale(0.95);
}

.control-group {
  display: flex;
  gap: 6px;
  align-items: center;
  padding: 0;
  background: transparent;
  border: none;
  border-radius: 0;
  flex: 0 1 auto;
  min-width: auto;
}

.playback-group {
  display: flex;
  gap: 6px;
  padding-left: 12px;
  padding-right: 12px;
  border-left: 1px solid v-bind('COLORS.BORDER_PRIMARY');
  border-right: 1px solid v-bind('COLORS.BORDER_PRIMARY');
  flex-wrap: nowrap;
  background: transparent;
  border-radius: 0;
}

.play-state-display {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  background: rgba(33, 150, 243, 0.08);
  border-radius: 4px;
  margin-right: 8px;
}

.play-state-indicator {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  transition: all 0.3s ease;
}

.play-state-indicator.playing {
  background: v-bind('COLORS.SUCCESS');
  color: white;
  animation: pulse 2s infinite;
}

.play-state-indicator.paused {
  background: v-bind('COLORS.WARNING');
  color: white;
}

.play-state-indicator.buffering {
  background: v-bind('COLORS.PRIMARY');
  color: white;
}

.play-state-indicator.ended {
  background: v-bind('COLORS.BORDER_PRIMARY');
  color: v-bind('COLORS.TEXT_SECONDARY');
}

.play-state-indicator.cued {
  background: v-bind('COLORS.PRIMARY');
  color: white;
}

.play-state-indicator.unstarted {
  background: v-bind('COLORS.BG_DARK');
  color: v-bind('COLORS.TEXT_SECONDARY');
  border: 1px solid v-bind('COLORS.BORDER_PRIMARY');
}

.state-label {
  font-size: 11px;
  font-weight: 600;
  color: v-bind('COLORS.PRIMARY');
  white-space: nowrap;
}

@keyframes pulse {
  0%,
  100% {
    box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.7);
  }
  50% {
    box-shadow: 0 0 0 6px rgba(16, 185, 129, 0);
  }
}

.playback-group .btn {
  flex: 0 0 auto;
  min-width: 36px;
  height: 36px;
  padding: 0;
  background: transparent;
  color: v-bind('COLORS.TEXT_PRIMARY');
  border: 1px solid transparent;
  border-radius: 4px;
}

.playback-group .btn:hover {
  background: v-bind('COLORS.PRIMARY');
  color: white;
  transform: scale(1.05);
}

.playback-group .btn.active {
  background: v-bind('COLORS.PRIMARY');
  color: white;
}

.btn-live {
  background: transparent !important;
  color: v-bind('COLORS.DANGER') !important;
}

.btn-live:hover {
  background: v-bind('COLORS.DANGER') !important;
  color: white !important;
}

.loop-group {
  border-color: v-bind('COLORS.PRIMARY');
  background: linear-gradient(
    135deg,
    v-bind('COLORS.BG_DARK') 0%,
    v-bind('COLORS.PRIMARY_TRANSPARENT') 100%
  );
}

.loop-group .btn {
  flex: 1 1 0;
}

.audio-group {
  display: flex;
  flex-direction: row;
  gap: 8px;
  border-left: 1px solid v-bind('COLORS.BORDER_PRIMARY');
  border-right: 1px solid v-bind('COLORS.BORDER_PRIMARY');
  padding-left: 12px;
  padding-right: 12px;
  background: transparent;
  border-radius: 0;
  align-items: center;
  flex: 0 1 auto;
  max-width: 280px;
}

.audio-buttons {
  display: flex;
  gap: 6px;
}

.audio-buttons .btn {
  flex: 0 0 auto;
  min-width: 36px;
  height: 36px;
  padding: 0;
  background: transparent;
  color: v-bind('COLORS.TEXT_SECONDARY');
  border: 1px solid transparent;
  border-radius: 4px;
}

.audio-buttons .btn:hover {
  transform: scale(1.05);
}

.audio-buttons .btn.active {
  color: white;
}

.audio-slider {
  display: flex;
  gap: 8px;
  align-items: center;
  min-width: 120px;
}

.btn {
  padding: 0;
  width: 36px;
  height: 36px;
  border: 1px solid transparent;
  border-radius: 4px;
  background: transparent;
  cursor: pointer;
  font-size: 18px;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  color: v-bind('COLORS.TEXT_PRIMARY');
}

.btn:hover {
  transform: scale(1.05);
}

.btn:active {
  transform: scale(0.95);
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.load-group {
  display: flex;
  gap: 8px;
  border-left: 1px solid v-bind('COLORS.BORDER_PRIMARY');
  padding-left: 12px;
  background: transparent;
  flex: 1 1 auto;
  max-width: 350px;
}

.video-input {
  flex: 1;
  padding: 8px 12px;
  border: 1px solid v-bind('COLORS.BORDER_SECONDARY');
  border-radius: 4px;
  background: v-bind('COLORS.BG_SECONDARY');
  color: v-bind('COLORS.TEXT_PRIMARY');
  font-size: 13px;
  transition: all 0.2s ease;
}

.video-input:focus {
  outline: none;
  border-color: v-bind('COLORS.PRIMARY');
  box-shadow: 0 0 0 2px v-bind('COLORS.PRIMARY_TRANSPARENT');
}

.btn-load {
  flex-shrink: 0;
  background: v-bind('COLORS.PRIMARY');
  color: white;
  border: none;
}

.btn-load:hover {
  background: v-bind('COLORS.PRIMARY_HOVER');
  transform: scale(1.05);
}

.btn-mute {
  background: transparent;
  color: v-bind('COLORS.TEXT_SECONDARY');
}

.btn-mute:hover {
  background: v-bind('COLORS.PRIMARY');
  color: white;
  transform: scale(1.05);
}

.btn-mute.active {
  background: v-bind('COLORS.DANGER');
  color: white;
}

.btn-solo {
  background: transparent;
  color: v-bind('COLORS.TEXT_SECONDARY');
}

.btn-solo:hover {
  background: v-bind('COLORS.SECONDARY');
  color: white;
  transform: scale(1.05);
}

.btn-solo.active {
  background: v-bind('COLORS.SECONDARY');
  color: white;
}

.btn-loop {
  background: transparent;
  color: v-bind('COLORS.TEXT_SECONDARY');
}

.btn-loop:hover {
  background: v-bind('COLORS.PRIMARY');
  color: white;
  transform: scale(1.05);
}

.btn-loop.active {
  background: v-bind('COLORS.PRIMARY');
  color: white;
}

.volume-slider {
  flex: 1 1 auto;
  min-width: 0;
  height: 6px;
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.1);
  outline: none;
  cursor: pointer;
  -webkit-appearance: none;
  appearance: none;
}

.volume-slider::-webkit-slider-runnable-track {
  width: 100%;
  height: 6px;
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.1);
  cursor: pointer;
}

.volume-slider::-webkit-slider-thumb {
  appearance: none;
  -webkit-appearance: none;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: v-bind('COLORS.SECONDARY');
  cursor: pointer;
  transition: all 0.2s ease;
  margin-top: -5px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

.volume-slider::-webkit-slider-thumb:hover {
  transform: scale(1.2);
  box-shadow: 0 0 0 4px v-bind('COLORS.SECONDARY_TRANSPARENT');
}

.volume-slider::-moz-range-track {
  width: 100%;
  height: 6px;
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.1);
  cursor: pointer;
  border: none;
}

.volume-slider::-moz-range-thumb {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: v-bind('COLORS.SECONDARY');
  cursor: pointer;
  border: none;
  transition: all 0.2s ease;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

.volume-slider::-moz-range-thumb:hover {
  transform: scale(1.2);
  box-shadow: 0 0 0 4px v-bind('COLORS.SECONDARY_TRANSPARENT');
}

.volume-slider:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.volume-label {
  min-width: 32px;
  color: v-bind('COLORS.TEXT_PRIMARY');
  font-size: 12px;
  font-weight: 600;
  text-align: center;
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
