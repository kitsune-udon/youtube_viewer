/**
 * プレイヤー制御コンポジション関数
 * 再生、一時停止、停止などの基本操作を提供
 */

import type { YTPlayer } from '../types'

/**
 * プレイヤー制御機能
 * @param {Function} getPlayer - プレイヤーインスタンス取得関数
 * @param {Function} isReady - プレイヤー準備確認関数
 * @returns {Object} プレイヤー制御用の関数群
 * @property {Function} play - 動画を再生
 * @property {Function} pause - 動画を一時停止
 * @property {Function} stop - 動画を停止
 * @property {Function} loadVideoById - 動画をロード
 * @property {Function} seekTo - 再生位置を変更
 * @property {Function} getCurrentTime - 現在の再生位置を取得
 * @property {Function} getDuration - 動画の長さを取得
 * @property {Function} getVideoData - 動画データを取得
 */
export function usePlayerControls(getPlayer: () => YTPlayer | null, isReady: () => boolean) {
  /**
   * 動画を再生
   */
  const play = () => {
    const player = getPlayer()
    if (player && isReady()) {
      player.playVideo()
    }
  }

  /**
   * 動画を一時停止
   */
  const pause = () => {
    const player = getPlayer()
    if (player && isReady()) {
      player.pauseVideo()
    }
  }

  /**
   * 動画を停止
   */
  const stop = () => {
    const player = getPlayer()
    if (player && isReady()) {
      player.seekTo(0, true) // 最初に戻す
      player.pauseVideo() // 一時停止
    }
  }

  /**
   * 動画をロード
   * @param {string} videoId - 動画ID
   */
  const loadVideoById = (videoId: string) => {
    const player = getPlayer()

    if (player && isReady() && videoId) {
      player.loadVideoById({
        videoId,
        startSeconds: 0,
      })
      return true
    }

    return false
  }

  /**
   * 再生位置を変更
   * @param {number} seconds - 秒数
   * @param {boolean} allowSeekAhead - 先読みを許可
   */
  const seekTo = (seconds: number, allowSeekAhead = true) => {
    const player = getPlayer()
    if (player && isReady()) {
      player.seekTo(seconds, allowSeekAhead)
    }
  }

  /**
   * ライブ配信の最新位置に移動
   * 動画の長さの位置にシークすることでライブの現在位置に移動
   */
  const seekToLive = () => {
    const player = getPlayer()
    if (player && isReady()) {
      const duration = player.getDuration()
      if (duration > 0) {
        // durationにシークすることでライブの最新位置に移動
        player.seekTo(duration, true)
      }
    }
  }

  /**
   * 現在の再生位置を取得
   * @returns {number|null}
   */
  const getCurrentTime = () => {
    const player = getPlayer()
    if (player && isReady()) {
      return player.getCurrentTime()
    }
    return null
  }

  /**
   * 動画の長さを取得
   * @returns {number|null}
   */
  const getDuration = () => {
    const player = getPlayer()
    if (player && isReady()) {
      return player.getDuration()
    }
    return null
  }

  /**
   * 動画データを取得
   * @returns {Object|null}
   */
  const getVideoData = () => {
    const player = getPlayer()
    if (player && isReady()) {
      return player.getVideoData()
    }
    return null
  }

  /**
   * プレイヤーの状態を取得
   * @returns {number|null} PlayerState (PLAYING=1, PAUSED=2, etc.)
   */
  const getPlayerState = () => {
    const player = getPlayer()
    if (player && isReady() && typeof player.getPlayerState === 'function') {
      return player.getPlayerState()
    }
    return null
  }

  return {
    play,
    pause,
    stop,
    loadVideoById,
    seekTo,
    seekToLive,
    getCurrentTime,
    getDuration,
    getVideoData,
    getPlayerState,
  }
}
