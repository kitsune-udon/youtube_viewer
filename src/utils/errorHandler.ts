/**
 * エラー処理ユーティリティ
 */

import { error as logError } from '../services/logger'

/**
 * エラーの種類
 */
export const ERROR_TYPE = {
  API_NOT_LOADED: 'API_NOT_LOADED',
  PLAYER_NOT_READY: 'PLAYER_NOT_READY',
  INVALID_VIDEO_ID: 'INVALID_VIDEO_ID',
  STORAGE_ERROR: 'STORAGE_ERROR',
  NETWORK_ERROR: 'NETWORK_ERROR',
  UNKNOWN: 'UNKNOWN',
}

/**
 * エラーメッセージ
 */
const ERROR_MESSAGES = {
  [ERROR_TYPE.API_NOT_LOADED]: 'YouTube IFrame API is not loaded',
  [ERROR_TYPE.PLAYER_NOT_READY]: 'Player is not ready',
  [ERROR_TYPE.INVALID_VIDEO_ID]: 'Invalid video ID',
  [ERROR_TYPE.STORAGE_ERROR]: 'LocalStorage operation failed',
  [ERROR_TYPE.NETWORK_ERROR]: 'Network request failed',
  [ERROR_TYPE.UNKNOWN]: 'Unknown error occurred',
}

/**
 * カスタムエラークラス
 */
export class AppError extends Error {
  type: string
  details: Record<string, unknown>
  timestamp: string

  constructor(type: string, details: Record<string, unknown> = {}) {
    super(ERROR_MESSAGES[type] || ERROR_MESSAGES[ERROR_TYPE.UNKNOWN])
    this.name = 'AppError'
    this.type = type
    this.details = details
    this.timestamp = new Date().toISOString()

    // スタックトレースを保持
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, AppError)
    }
  }

  /**
   * エラー情報をJSON形式で取得
   */
  toJSON() {
    return {
      name: this.name,
      type: this.type,
      message: this.message,
      details: this.details,
      timestamp: this.timestamp,
      stack: this.stack,
    }
  }
}

/**
 * エラー情報型
 */
export interface ErrorInfo {
  message: string
  type: string
  context: string
  timestamp: string
  details: Record<string, unknown>
}

/**
 * エラーハンドラー
 * @param {Error} error - エラーオブジェクト
 * @param {string} context - エラー発生箇所
 * @param {Function} callback - エラー後のコールバック
 */
export function handleError(
  error: unknown,
  context: string = '',
  callback: ((info: ErrorInfo) => void) | null = null
) {
  const err = error instanceof Error ? error : new Error(String(error))
  const appError = error instanceof AppError ? error : null

  const errorInfo = {
    message: err.message,
    type: appError?.type || ERROR_TYPE.UNKNOWN,
    context,
    timestamp: appError?.timestamp || new Date().toISOString(),
    details: appError?.details || {},
  }

  logError(`Error in ${context}:`, errorInfo)

  if (callback) {
    callback(errorInfo)
  }

  return errorInfo
}

/**
 * 安全な関数実行
 * @param {Function} fn - 実行する関数
 * @param {any} fallback - エラー時の戻り値
 * @param {string} context - コンテキスト
 * @returns {any}
 */
export function tryCatch<T>(
  fn: () => T,
  fallback: T | (() => T) | null = null,
  context: string = 'unknown'
): T | null {
  try {
    return fn()
  } catch (error) {
    handleError(error, context)
    return typeof fallback === 'function' ? (fallback as () => T)() : fallback
  }
}

/**
 * 非同期関数の安全な実行
 * @param {Function} fn - 実行する非同期関数
 * @param {T | (() => T) | null} fallback - エラー時の戻り値
 * @param {string} context - コンテキスト
 * @returns {Promise<T | null>}
 */
export async function tryCatchAsync<T>(
  fn: () => Promise<T>,
  fallback: T | (() => T) | null = null,
  context: string = 'unknown'
): Promise<T | null> {
  try {
    return await fn()
  } catch (error) {
    handleError(error, context)
    if (fallback === null) return null
    return typeof fallback === 'function' ? (fallback as () => T)() : fallback
  }
}
