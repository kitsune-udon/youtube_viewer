import { watch, type Ref } from 'vue'
import { cleanupExpiredPositions } from '../services/playbackPositionService'
import { STORAGE_CONFIG } from '../config/app'
import { tryCatch } from '../utils/errorHandler'
import { info } from '../services/logger'

interface UseLocalStorageOptions {
  debounce?: number
}

/**
 * LocalStorage管理のコンポジション関数
 * @param {string} key - LocalStorageのキー
 * @param {Ref} ref - 監視するリアクティブな参照
 * @param {Object} options - オプション設定
 */
export function useLocalStorage<T>(key: string, ref: Ref<T>, options: UseLocalStorageOptions = {}) {
  const { debounce = STORAGE_CONFIG.saveDebounceDelayMs } = options

  const loadFromStorage = () => {
    tryCatch(
      () => {
        const stored = localStorage.getItem(key)
        if (stored) {
          const parsed = JSON.parse(stored)
          ref.value = parsed
          info(`Loaded from localStorage [${key}]`, parsed)
        }
      },
      null,
      `loadFromStorage:${key}`
    )
  }

  const saveToStorage = () => {
    tryCatch(
      () => {
        const value = JSON.stringify(ref.value)
        localStorage.setItem(key, value)
        info(`Saved to localStorage [${key}]`, ref.value)
      },
      null,
      `saveToStorage:${key}`
    )
  }

  let timeoutId: NodeJS.Timeout | null = null
  const debouncedSave = () => {
    if (timeoutId) clearTimeout(timeoutId)
    timeoutId = setTimeout(saveToStorage, debounce)
  }

  watch(
    ref,
    () => {
      debouncedSave()
    },
    { deep: true }
  )

  return {
    loadFromStorage,
    saveToStorage,
  }
}

/**
 * 複数の状態をまとめて管理
 */
export function useAppStorage() {
  const STORAGE_KEYS = {
    PLAYERS: STORAGE_CONFIG.keyPrefix + STORAGE_CONFIG.keys.PLAYERS,
    SOLO_PLAYER_ID: STORAGE_CONFIG.keyPrefix + STORAGE_CONFIG.keys.SOLO_PLAYER_ID,
    PLAYBACK_POSITIONS: STORAGE_CONFIG.keyPrefix + STORAGE_CONFIG.keys.PLAYBACK_POSITIONS,
    PLAYER_SIZE: STORAGE_CONFIG.keyPrefix + 'player-size',
  }

  return {
    STORAGE_KEYS,
    clearAll() {
      tryCatch(
        () => {
          Object.values(STORAGE_KEYS).forEach(key => {
            localStorage.removeItem(key)
          })
          info('Cleared all localStorage data')
        },
        null,
        'clearAll'
      )
    },
    cleanup() {
      const deletedCount = cleanupExpiredPositions()
      info(`Cleaned up ${deletedCount} expired playback positions`)
      return deletedCount
    },
  }
}
