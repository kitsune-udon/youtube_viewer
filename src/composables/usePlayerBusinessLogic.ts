import type { Ref } from 'vue'
import { openChatInNewWindow } from '../utils/youtube'

interface PlayerBusinessLogicState {
  videoId?: Ref<string>
  currentVideoId: Ref<string>
  reset?: () => void
}

interface PlayerBusinessLogicPlayer {
  fetchDescription: () => Promise<void>
  loadVideo: () => void
  stop: () => void
}

interface PlayerBusinessLogicModal {
  showVideoInfo: () => void
}

/**
 * プレイヤービジネスロジック
 * @param {Object} state - プレイヤー状態
 * @param {Object} player - プレイヤーAPI
 * @param {Object} modal - モーダル管理（showVideoInfo関数を含む）
 * @returns {Object}
 */
export function usePlayerBusinessLogic(
  state: PlayerBusinessLogicState,
  player: PlayerBusinessLogicPlayer,
  modal: PlayerBusinessLogicModal
) {
  /**
   * 動画情報を表示
   */
  const showVideoInfo = async () => {
    await player.fetchDescription()
    modal.showVideoInfo()
  }

  /**
   * チャットを新しいウィンドウで開く
   */
  const openChatWindow = () => {
    if (state.currentVideoId.value) {
      openChatInNewWindow(state.currentVideoId.value)
    }
  }

  /**
   * 動画をロードして関連情報を更新
   */
  const loadVideoWithUpdates = () => {
    player.loadVideo()
  }

  return {
    showVideoInfo,
    openChatWindow,
    loadVideoWithUpdates,
  }
}
