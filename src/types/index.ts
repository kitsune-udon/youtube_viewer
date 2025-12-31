/**
 * 型定義ファイル
 */

/**
 * YouTube Player関連の型
 */
export interface Player {
  id: number
  defaultVideoId: string
  currentVideoId?: string // 現在読み込まれている動画ID（リロード時の復元用）
  videoUrl?: string // 元のURL/入力値（表示用）
  title: string
  volume: number
  muted: boolean
  looping: boolean
  playbackPositions?: Record<string, PlaybackPositionData> // 動画IDごとの再生位置
}

export interface VideoInfo {
  videoId: string
  author: string
  title?: string
  viewCount?: string
  likeCount?: string
  commentCount?: string
  concurrentViewers?: string
  publishedAt?: string
  thumbnails?: {
    default: { url: string; width: number; height: number }
    medium: { url: string; width: number; height: number }
    high: { url: string; width: number; height: number }
    standard?: { url: string; width: number; height: number }
    maxres?: { url: string; width: number; height: number }
  }
  tags?: string[]
  categoryId?: string
  duration?: string
  scheduledStartTime?: string
  actualStartTime?: string
  actualEndTime?: string
  privacyStatus?: string
}

export interface PlaybackPositionData {
  time: number
  savedAt: number
  isPlaying: boolean
}

export interface PlaybackPosition {
  time: number
  savedAt: number
}

/**
 * Storage関連の型
 */
export interface StorageKeys {
  PLAYERS: string
  SOLO_PLAYER_ID: string
  PLAYBACK_POSITION: string
}

export interface StorageConfig {
  EXPIRATION_DAYS: number
}

/**
 * API関連の型
 */
export interface YouTubeAPIConfig {
  LIVE_CHAT_BASE: string
  OG_DESCRIPTION_BASE: string
}

/**
 * Player設定関連の型
 */
export interface PlayerDefaults {
  TITLE: string
  VOLUME: number
  MUTED: boolean
  LOOPING: boolean
}

export interface PlayerState {
  UNSTARTED: -1
  ENDED: 0
  PLAYING: 1
  PAUSED: 2
  BUFFERING: 3
  CUED: 5
}

export interface PlayerError {
  INVALID_PARAM: 2
  HTML5_ERROR: 5
  NOT_FOUND: 100
  NOT_EMBEDDABLE: 101 | 150
}

/**
 * Event関連の型
 */
export type EventName =
  | 'update:title'
  | 'update:volume'
  | 'update:muted'
  | 'update:looping'
  | 'update:video-id'
  | 'load'
  | 'play'
  | 'pause'
  | 'stop'
  | 'remove'
  | 'toggle-mute'
  | 'toggle-loop'
  | 'toggle-solo'
  | 'toggle-chat'
  | 'open-chat-window'
  | 'player-ready'
  | 'close'
  | 'add'

/**
 * Utility型
 */
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P]
}

export type DeepReadonly<T> = {
  readonly [P in keyof T]: T[P] extends object ? DeepReadonly<T[P]> : T[P]
}

/**
 * YouTube IFrame Player APIの型
 */
export interface YTPlayer {
  playVideo(): void
  pauseVideo(): void
  stopVideo(): void
  seekTo(seconds: number, allowSeekAhead: boolean): void
  mute(): void
  unMute(): void
  setVolume(volume: number): void
  getVolume(): number
  getCurrentTime(): number
  getDuration(): number
  getVideoData(): YTVideoData
  getPlayerState(): number
  loadVideoById(videoId: string | { videoId: string; startSeconds?: number; endSeconds?: number }): void
  setSize(width: number, height: number): void
  setPlaybackQuality(suggestedQuality: string): void
  getAvailableQualityLevels(): string[]
  destroy(): void
}

export interface YTVideoData {
  video_id: string
  author: string
  title: string
  viewCount?: string
  likeCount?: string
  commentCount?: string
  concurrentViewers?: string
  publishedAt?: string
  thumbnails?: {
    default: { url: string; width: number; height: number }
    medium: { url: string; width: number; height: number }
    high: { url: string; width: number; height: number }
    standard?: { url: string; width: number; height: number }
    maxres?: { url: string; width: number; height: number }
  }
  tags?: string[]
  categoryId?: string
  duration?: string
  scheduledStartTime?: string
  actualStartTime?: string
  actualEndTime?: string
  privacyStatus?: string
}

export interface YTPlayerOptions {
  height?: string | number
  width?: string | number
  videoId?: string
  playerVars?: YTPlayerVars
  events?: YTEvents
}

export interface YTPlayerVars {
  autoplay?: 0 | 1
  controls?: 0 | 1
  rel?: 0 | 1
  enablejsapi?: 0 | 1
  origin?: string
  playsinline?: 0 | 1
  [key: string]: string | number | undefined
}

export interface YTEvents {
  onReady?: (event: YTEvent) => void
  onStateChange?: (event: YTEvent) => void
  onError?: (event: YTEvent) => void
}

export interface YTEvent {
  target: YTPlayer
  data: number
}

/**
 * Composable関連の型
 */
export interface UsePlayerStateReturn {
  videoId: Ref<string>
  currentVideoId: Ref<string>
  title: Ref<string>
  description: Ref<string>
  videoInfo: Ref<VideoInfo>
  isLooping: Ref<boolean>
  hasVideo: ComputedRef<boolean>
  setVideoId: (newVideoId: string) => void
  updateTitle: (newTitle: string) => boolean
  updateVideoInfo: (data: YTVideoData) => void
  setDescription: (newDescription: string) => void
  toggleChat: () => void
  toggleModal: () => void
  toggleLoop: () => boolean
  reset: () => void
}

export interface UseIntervalReturn {
  start: (key: string, callback: () => void, delay: number) => void
  stop: (key: string) => void
  stopAll: () => void
  restart: (key: string, callback: () => void, delay: number) => void
  isRunning: (key: string) => boolean
}

export interface UseTimeoutReturn {
  set: (key: string, callback: () => void, delay: number) => void
  clear: (key: string) => void
  clearAll: () => void
  isPending: (key: string) => boolean
}

/**
 * Logger関連の型
 */
export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
  NONE = 4,
}

export interface Logger {
  debug: (message: string, ...args: unknown[]) => void
  info: (message: string, ...args: unknown[]) => void
  warn: (message: string, ...args: unknown[]) => void
  error: (message: string, ...args: unknown[]) => void
}

/**
 * Vue関連の型補完
 */
import type { Ref, ComputedRef } from 'vue'

declare module 'vue' {
  export interface ComponentCustomProperties {
    // Vue's internal $emit type requires any for maximum flexibility
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    $emit: (event: string, ...args: any[]) => void
  }
}

/**
 * グローバル型宣言
 */
declare global {
  interface Window {
    YT: {
      Player: new (elementId: string, options: YTPlayerOptions) => YTPlayer
      PlayerState: {
        UNSTARTED: -1
        ENDED: 0
        PLAYING: 1
        PAUSED: 2
        BUFFERING: 3
        CUED: 5
      }
    }
    onYouTubeIframeAPIReady?: () => void
  }
}

export {}
