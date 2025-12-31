/**
 * YouTube Player API管理コンポジション関数
 * プレイヤーのライフサイクルと基本操作を管理
 */

import { ref, type Ref } from 'vue'
import { PLAYER_DEFAULTS } from '../constants/player'
import { PLAYER_SIZES } from '../constants/layout'
import { createPlayerLogger } from '../services/logger'
import type { YTPlayer, YTEvent, YTPlayerOptions } from '../types'
import { useStore } from '../stores/useStore'

interface PlayerAPIProps {
  playerIndex: number
}

interface PlayerAPICallbacks {
  onReady?: (event: YTEvent) => void
  onStateChange?: (event: YTEvent) => void
  onError?: (event: YTEvent) => void
}

/**
 * YouTube Player APIの管理
 * @param props - コンポーネントのprops
 * @param emit - イベント発行関数
 * @param playerId - プレイヤーDOM要素のID
 * @param callbacks - コールバック関数
 * @returns Player API管理用の関数群
 */
export function usePlayerAPI(
  props: PlayerAPIProps,
  playerId: string,
  callbacks: PlayerAPICallbacks = {}
) {
  const logger = createPlayerLogger(props.playerIndex)

  let player: YTPlayer | null = null
  const isPlayerReady: Ref<boolean> = ref(false)

  /**
   * プレイヤーを初期化
   * @param videoId - 初期動画ID
   */
  const initPlayer = (videoId?: string): void => {
    if (typeof window.YT === 'undefined' || typeof window.YT.Player === 'undefined') {
      logger.error('YouTube IFrame API is not loaded')
      return
    }

    const store = useStore()
    const currentSize = PLAYER_SIZES[store.state.playerSize]

    const playerConfig: YTPlayerOptions = {
      height: currentSize.height.toString(),
      width: currentSize.width.toString(),
      playerVars: {
        autoplay: 0, // 自動再生は復元処理で制御
        controls: PLAYER_DEFAULTS.CONTROLS,
        rel: PLAYER_DEFAULTS.REL, // 関連動画を表示しない
        enablejsapi: 1, // JavaScript API有効化
        origin: window.location.origin, // セキュリティのため現在のオリジンを指定
        modestbranding: 1, // YouTubeロゴを控えめに表示
        iv_load_policy: 3, // アノテーションを表示しない
      },
      events: {
        onReady: callbacks.onReady || (() => {}),
        onStateChange: callbacks.onStateChange || (() => {}),
        onError: callbacks.onError || (() => {}),
      },
    }

    if (videoId) {
      playerConfig.videoId = videoId
      logger.debug('Initial video ID set:', videoId)
    }

    player = new window.YT.Player(playerId, playerConfig)
    logger.info('Player initialized with size:', currentSize)
  }

  /**
   * プレイヤー準備完了を設定
   */
  const setReady = (): void => {
    isPlayerReady.value = true
  }

  /**
   * プレイヤーを破棄
   */
  const destroyPlayer = (): void => {
    if (player) {
      player.destroy()
      player = null
      isPlayerReady.value = false
      logger.info('Player destroyed')
    }
  }

  /**
   * プレイヤーインスタンスを取得
   * @returns YTPlayerインスタンス
   */
  const getPlayer = (): YTPlayer | null => player

  /**
   * プレイヤーが準備完了か確認
   * @returns 準備完了かどうか
   */
  const isReady = (): boolean => isPlayerReady.value

  return {
    isPlayerReady,
    initPlayer,
    setReady,
    destroyPlayer,
    getPlayer,
    isReady,
  }
}
