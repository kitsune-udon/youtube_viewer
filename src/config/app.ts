/**
 * アプリケーション設定
 */

import { LOG_LEVEL } from '../services/logger'

/// <reference types="vite/client" />

/**
 * 環境設定
 */
export const ENV = {
  isDevelopment: import.meta.env.DEV,
  isProduction: import.meta.env.PROD,
  mode: import.meta.env.MODE,
}

/**
 * ログ設定
 */
export const LOG_CONFIG = {
  level: ENV.isDevelopment ? LOG_LEVEL.DEBUG : LOG_LEVEL.INFO,
  enableConsole: true,
  enableTimestamp: true,
}

/**
 * ストレージ設定
 */
export const STORAGE_CONFIG = {
  keyPrefix: 'youtube_viewer_',
  keys: {
    PLAYERS: 'players',
    SOLO_PLAYER_ID: 'solo_player_id',
    PLAYBACK_POSITIONS: 'playback_positions',
    USER_PREFERENCES: 'user_preferences',
  },
  saveDebounceDelayMs: 500,
}

/**
 * 再生位置設定
 */
export const PLAYBACK_CONFIG = {
  positionExpiryDays: 7,
  videoEndBufferSeconds: 5,
  positionSaveIntervalMs: 5000,
  videoLoadDelayMs: 1000,
}

/**
 * ポーリング設定
 */
export const POLLING_CONFIG = {
  titleUpdateIntervalMs: 10000,
  apiCheckIntervalMs: 100,
  soloModeDelayMs: 100,
}

/**
 * YouTube Player設定
 */
export const PLAYER_CONFIG = {
  width: 640,
  height: 360,
  defaultVolume: 100,
  defaultMuted: false,
  defaultLooping: false,
  autoplay: true,
  controls: true,
  rel: 0,
}

/**
 * UI設定
 */
export const UI_CONFIG = {
  toolbarHeightPx: 70,
  playerGapPx: 20,
  transitionDurationMs: 300,
}

/**
 * フィーチャーフラグ
 */
export const FEATURES = {
  enableChat: true,
  enableVideoInfo: true,
  enablePlaybackSave: true,
  enableAutoCleanup: true,
  enableSoloMode: true,
}

/**
 * 設定を取得
 * @returns {Object}
 */
export function getConfig() {
  return {
    ENV,
    LOG_CONFIG,
    STORAGE_CONFIG,
    PLAYBACK_CONFIG,
    POLLING_CONFIG,
    PLAYER_CONFIG,
    UI_CONFIG,
    FEATURES,
  }
}
