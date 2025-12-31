/**
 * 再生位置管理サービス
 * プレイヤーデータ内に動画の再生位置を保存・復元する
 */

import { PLAYBACK_CONFIG } from '../config/app'
import { tryCatch } from '../utils/errorHandler'

const POSITION_EXPIRY_DAYS = PLAYBACK_CONFIG.positionExpiryDays
const VIDEO_END_BUFFER_SECONDS = PLAYBACK_CONFIG.videoEndBufferSeconds

interface PlaybackPosition {
  time: number
  savedAt: number
  isPlaying: boolean
}

interface PlayerWithPositions {
  id: number
  playbackPositions?: Record<string, PlaybackPosition>
}

interface StoreInstance {
  state: {
    players: PlayerWithPositions[]
  }
  updatePlaybackPosition: (playerId: number, videoId: string, position: PlaybackPosition) => boolean
  deletePlaybackPosition: (playerId: number, videoId: string) => boolean
}

let storeInstance: StoreInstance | null = null

export function setStoreInstance(store: StoreInstance) {
  storeInstance = store
}

/**
 * ストアが初期化されているか確認
 */
function ensureStore(): boolean {
  return storeInstance !== null
}

/**
 * 再生位置を保存
 * @param {number} playerId - プレイヤーID
 * @param {string} videoId - 動画ID
 * @param {number} currentTime - 現在の再生位置（秒）
 * @param {number} duration - 動画の長さ（秒）
 * @param {boolean} isPlaying - 再生中かどうか
 * @returns {boolean} - 保存成功時true
 */
export function savePosition(
  playerId: number,
  videoId: string,
  currentTime: number,
  duration: number,
  isPlaying: boolean = false
): boolean {
  if (
    !ensureStore() ||
    !storeInstance ||
    playerId === undefined ||
    !videoId ||
    !isValidPosition(currentTime, duration)
  ) {
    return false
  }

  return (
    tryCatch(
      () => {
        if (!storeInstance) return false
        return storeInstance.updatePlaybackPosition(playerId, videoId, {
          time: currentTime,
          savedAt: Date.now(),
          isPlaying,
        })
      },
      () => false,
      'savePosition'
    ) ?? false
  )
}

/**
 * 再生位置を読み込み
 * @param {number} playerId - プレイヤーID
 * @param {string} videoId - 動画ID
 * @returns {object|null} - 保存された再生位置と状態、なければnull
 */
export function loadPosition(
  playerId: number,
  videoId: string
): { time: number; isPlaying: boolean } | null {
  if (!ensureStore() || playerId === undefined || !videoId) return null

  if (!storeInstance) return null

  return tryCatch(
    () => {
      if (!storeInstance) return null
      const player = storeInstance.state.players.find(p => p.id === playerId)
      if (!player || !player.playbackPositions) return null

      const saved = player.playbackPositions[videoId]
      if (!saved || saved.time < 0) return null

      if (isExpired(saved.savedAt)) {
        deletePosition(playerId, videoId)
        return null
      }

      return {
        time: saved.time,
        isPlaying: saved.isPlaying || false,
      }
    },
    null,
    'loadPosition'
  )
}

/**
 * 指定されたプレイヤーの動画の再生位置を削除
 * @param {number} playerId - プレイヤーID
 * @param {string} videoId - 動画ID
 */
export function deletePosition(playerId: number, videoId: string): void {
  if (!ensureStore() || !storeInstance) return

  tryCatch(
    () => {
      if (!storeInstance) return
      storeInstance.deletePlaybackPosition(playerId, videoId)
    },
    null,
    'deletePosition'
  )
}

/**
 * 指定されたプレイヤーの全ての再生位置を削除
 * @param {number} playerId - プレイヤーID
 */
export function deletePlayerPositions(playerId: number): void {
  if (!ensureStore() || !storeInstance) return

  tryCatch(
    () => {
      if (!storeInstance) return
      const player = storeInstance.state.players.find(p => p.id === playerId)
      if (player && player.playbackPositions) {
        Object.keys(player.playbackPositions).forEach(videoId => {
          if (storeInstance) {
            storeInstance.deletePlaybackPosition(playerId, videoId)
          }
        })
      }
    },
    null,
    'deletePlayerPositions'
  )
}

/**
 * 全ての再生位置をクリア
 */
export function clearAllPositions(): void {
  if (!ensureStore() || !storeInstance) return

  tryCatch(
    () => {
      if (!storeInstance) return
      storeInstance.state.players.forEach(player => {
        if (player.playbackPositions) {
          Object.keys(player.playbackPositions).forEach(videoId => {
            if (storeInstance) {
              storeInstance.deletePlaybackPosition(player.id, videoId)
            }
          })
        }
      })
    },
    null,
    'clearAllPositions'
  )
}

/**
 * 期限切れの再生位置を削除
 * @returns {number} - 削除した件数
 */
export function cleanupExpiredPositions(): number {
  if (!ensureStore() || !storeInstance) return 0

  try {
    let deletedCount = 0
    const state = storeInstance.state

    state.players.forEach(player => {
      if (!player.playbackPositions) return

      Object.keys(player.playbackPositions).forEach(videoId => {
        const saved = player.playbackPositions?.[videoId]
        if (saved && isExpired(saved.savedAt) && storeInstance) {
          // storeのアクションを使用してreactivityを保証
          if (storeInstance.deletePlaybackPosition(player.id, videoId)) {
            deletedCount++
          }
        }
      })
    })

    return deletedCount
  } catch {
    return 0
  }
}

// ================== Private Functions ==================

function isValidPosition(currentTime: number, duration: number): boolean {
  return (
    currentTime >= 0 && // 位置0も有効（停止ボタンで0に戻る）
    duration > 0 &&
    currentTime < duration - VIDEO_END_BUFFER_SECONDS
  )
}

function isExpired(savedAt: number): boolean {
  const daysOld = (Date.now() - savedAt) / (1000 * 60 * 60 * 24)
  return daysOld >= POSITION_EXPIRY_DAYS
}
