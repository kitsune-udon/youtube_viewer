/**
 * プレイヤー状態管理コンポジション関数
 * 動画情報、タイトル、説明などの状態を一元管理
 */

import { ref, computed } from 'vue'
import { extractVideoId } from '../utils/youtube'
import { PLAYER_DEFAULTS } from '../constants/player'
import type { VideoInfo, YTVideoData } from '../types'

interface PlayerStateProps {
  playerIndex: number
  defaultVideoId?: string
  videoUrl?: string
  initialLooping?: boolean
}

/**
 * プレイヤー状態管理
 * @param props - コンポーネントのprops
 * @returns プレイヤー状態管理用のメソッド
 */
export function usePlayerState(props: PlayerStateProps) {
  const videoId = ref(props.videoUrl || props.defaultVideoId || '')
  const currentVideoId = ref(props.defaultVideoId ? extractVideoId(props.defaultVideoId) : '')

  const title = ref(PLAYER_DEFAULTS.TITLE)
  const description = ref('')
  const videoInfo = ref<VideoInfo>({
    videoId: '',
    author: '',
    title: '',
  })

  const isLooping = ref(props.initialLooping || PLAYER_DEFAULTS.LOOPING)
  const playerState = ref(-1)
  const errorCode = ref<number | null>(null)
  const errorMessage = ref('')

  const hasVideo = computed(() => !!currentVideoId.value)

  /**
   * 動画IDを設定
   * @param {string} newVideoId - 新しい動画ID
   */
  const setVideoId = (newVideoId: string) => {
    videoId.value = newVideoId
    const extracted = extractVideoId(newVideoId)
    currentVideoId.value = extracted
  }

  /**
   * タイトルを更新
   * @param {string} newTitle - 新しいタイトル
   */
  const updateTitle = (newTitle: string): boolean => {
    if (newTitle && newTitle !== title.value) {
      title.value = newTitle
      return true
    }
    return false
  }

  /**
   * 動画情報を更新
   * @param {Object} data - 動画データ
   */
  const updateVideoInfo = (data: YTVideoData | null): void => {
    if (data) {
      videoInfo.value = {
        videoId: data.video_id || '',
        author: data.author || '',
        title: data.title || '',
        viewCount: data.viewCount,
        likeCount: data.likeCount,
        commentCount: data.commentCount,
        concurrentViewers: data.concurrentViewers,
        publishedAt: data.publishedAt,
        thumbnails: data.thumbnails,
        tags: data.tags,
        categoryId: data.categoryId,
        duration: data.duration,
        scheduledStartTime: data.scheduledStartTime,
        actualStartTime: data.actualStartTime,
        actualEndTime: data.actualEndTime,
        privacyStatus: data.privacyStatus,
      }
    }
  }

  /**
   * 説明を設定
   * @param {string} newDescription - 新しい説明
   */
  const setDescription = (newDescription: string): void => {
    description.value = newDescription
  }

  /**
   * ループを切り替え
   */
  const toggleLoop = () => {
    isLooping.value = !isLooping.value
    return isLooping.value
  }

  /**
   * プレイヤー状態を設定
   */
  const setPlayerState = (state: number): void => {
    playerState.value = state
  }

  /**
   * エラー状態を設定
   */
  const setError = (code: number, message: string): void => {
    errorCode.value = code
    errorMessage.value = message
  }

  /**
   * エラーをクリア
   */
  const clearError = (): void => {
    errorCode.value = null
    errorMessage.value = ''
  }

  /**
   * 状態をリセット
   */
  const reset = (): void => {
    videoId.value = ''
    currentVideoId.value = ''
    title.value = PLAYER_DEFAULTS.TITLE
    description.value = ''
    videoInfo.value = {
      videoId: '',
      author: '',
      title: '',
    }
    playerState.value = -1
    errorCode.value = null
    errorMessage.value = ''
  }

  return {
    videoId,
    currentVideoId,
    title,
    description,
    videoInfo,
    isLooping,
    playerState,
    errorCode,
    errorMessage,
    hasVideo,
    setVideoId,
    updateTitle,
    updateVideoInfo,
    setDescription,
    toggleLoop,
    setPlayerState,
    setError,
    clearError,
    reset,
  }
}
