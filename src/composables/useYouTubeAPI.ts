/**
 * YouTube API初期化コンポジション関数
 */

import { ref, onMounted } from 'vue'
import { POLLING_CONFIG } from '../config/app'
import { debug, error as logError } from '../services/logger'

/**
 * YouTube IFrame APIの読み込みと初期化を管理
 * @param {Function} onReady - API準備完了時のコールバック
 * @returns {Object}
 */
export function useYouTubeAPI(onReady?: () => void) {
  const isAPIReady = ref(false)
  const isLoading = ref(false)
  const loadError = ref<string | null>(null)

  /**
   * APIが読み込まれているか確認
   * @returns {boolean}
   */
  const checkAPIAvailable = () => {
    const YT = window.YT
    return typeof YT !== 'undefined' && typeof YT.Player !== 'undefined'
  }

  /**
   * APIの読み込みを待機
   * @param {number} maxAttempts - 最大試行回数
   * @param {number} currentAttempt - 現在の試行回数
   */
  const waitForAPI = (maxAttempts = 100, currentAttempt = 0) => {
    if (checkAPIAvailable()) {
      isAPIReady.value = true
      isLoading.value = false
      debug('YouTube API is ready')

      if (onReady) {
        onReady()
      }
      return
    }

    if (currentAttempt >= maxAttempts) {
      loadError.value = 'YouTube API failed to load after maximum attempts'
      isLoading.value = false
      logError(loadError.value)
      return
    }

    setTimeout(() => {
      waitForAPI(maxAttempts, currentAttempt + 1)
    }, POLLING_CONFIG.apiCheckIntervalMs)
  }

  /**
   * APIの読み込みを開始
   */
  const loadAPI = () => {
    if (isAPIReady.value || isLoading.value) {
      return
    }

    isLoading.value = true
    debug('Waiting for YouTube API...')
    waitForAPI()
  }

  /**
   * グローバルスクリプトとして読み込む
   */
  const loadAPIScript = () => {
    return new Promise<void>((resolve, reject) => {
      if (checkAPIAvailable()) {
        isAPIReady.value = true
        resolve()
        return
      }

      const existingScript = document.querySelector('script[src*="youtube.com/iframe_api"]')
      if (existingScript) {
        waitForAPI()
        resolve()
        return
      }

      const script = document.createElement('script')
      script.src = 'https://www.youtube.com/iframe_api'
      script.async = true

      script.onload = () => {
        debug('YouTube API script loaded')
        waitForAPI()
        resolve()
      }

      script.onerror = () => {
        const error = 'Failed to load YouTube API script'
        loadError.value = error
        logError(error)
        reject(new Error(error))
      }

      document.head.appendChild(script)
    })
  }

  return {
    isAPIReady,
    isLoading,
    loadError,
    checkAPIAvailable,
    waitForAPI,
    loadAPI,
    loadAPIScript,
  }
}

/**
 * コンポーネント用のシンプルなラッパー
 * @param {Function} initPlayer - プレイヤー初期化関数
 */
export function useYouTubeAPIInit(initPlayer: () => void) {
  const { loadAPI } = useYouTubeAPI(initPlayer)

  onMounted(() => {
    loadAPI()
  })

  return { loadAPI }
}
