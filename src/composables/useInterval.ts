/**
 * インターバル管理コンポジション関数
 * 複数のインターバルを安全に管理する
 */

import { onBeforeUnmount } from 'vue'
import { debug } from '../services/logger'
import type { UseIntervalReturn, UseTimeoutReturn } from '../types'

/**
 * インターバル管理
 * @param name - インターバルの名前（デバッグ用）
 * @returns インターバル管理用のメソッド
 */
export function useInterval(name = 'interval'): UseIntervalReturn {
  const intervals = new Map<string, NodeJS.Timeout>()

  /**
   * インターバルを開始
   * @param key - インターバルのキー
   * @param callback - 実行する関数
   * @param delay - 間隔（ミリ秒）
   */
  const start = (key: string, callback: () => void, delay: number): void => {
    stop(key)

    const intervalId = setInterval(callback, delay)
    intervals.set(key, intervalId)
    debug(`${name}: Started interval [${key}] with delay ${delay}ms`)
  }

  /**
   * 特定のインターバルを停止
   * @param key - インターバルのキー
   */
  const stop = (key: string): void => {
    const intervalId = intervals.get(key)
    if (intervalId) {
      clearInterval(intervalId)
      intervals.delete(key)
      debug(`${name}: Stopped interval [${key}]`)
    }
  }

  /**
   * 全てのインターバルを停止
   */
  const stopAll = (): void => {
    intervals.forEach((intervalId, key) => {
      clearInterval(intervalId)
      debug(`${name}: Stopped interval [${key}]`)
    })
    intervals.clear()
  }

  /**
   * インターバルが実行中か確認
   * @param key - インターバルのキー
   * @returns 実行中かどうか
   */
  const isRunning = (key: string): boolean => {
    return intervals.has(key)
  }

  /**
   * インターバルを再起動
   * @param key - インターバルのキー
   * @param callback - 実行する関数
   * @param delay - 間隔（ミリ秒）
   */
  const restart = (key: string, callback: () => void, delay: number): void => {
    stop(key)
    start(key, callback, delay)
  }

  onBeforeUnmount(() => {
    stopAll()
  })

  return {
    start,
    stop,
    stopAll,
    restart,
    isRunning,
  }
}

/**
 * タイムアウト管理
 * @param name - タイムアウトの名前（デバッグ用）
 * @returns タイムアウト管理用のメソッド
 */
export function useTimeout(name = 'timeout'): UseTimeoutReturn {
  const timeouts = new Map<string, NodeJS.Timeout>()

  /**
   * タイムアウトを設定
   * @param key - タイムアウトのキー
   * @param callback - 実行する関数
   * @param delay - 遅延時間（ミリ秒）
   */
  const set = (key: string, callback: () => void, delay: number): void => {
    clear(key)

    const timeoutId = setTimeout(() => {
      callback()
      timeouts.delete(key)
    }, delay)

    timeouts.set(key, timeoutId)
    debug(`${name}: Set timeout [${key}] with delay ${delay}ms`)
  }

  /**
   * 特定のタイムアウトをキャンセル
   * @param key - タイムアウトのキー
   */
  const clear = (key: string): void => {
    const timeoutId = timeouts.get(key)
    if (timeoutId) {
      clearTimeout(timeoutId)
      timeouts.delete(key)
      debug(`${name}: Cleared timeout [${key}]`)
    }
  }

  /**
   * 全てのタイムアウトをキャンセル
   */
  const clearAll = (): void => {
    timeouts.forEach((timeoutId, key) => {
      clearTimeout(timeoutId)
      debug(`${name}: Cleared timeout [${key}]`)
    })
    timeouts.clear()
  }

  /**
   * タイムアウトが設定されているか確認
   * @param key - タイムアウトのキー
   * @returns 設定されているかどうか
   */
  const isPending = (key: string): boolean => {
    return timeouts.has(key)
  }

  onBeforeUnmount(() => {
    clearAll()
  })

  return {
    set,
    clear,
    clearAll,
    isPending,
  }
}
