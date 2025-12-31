/**
 * ログレベル定数
 */
export const LOG_LEVEL = {
  DEBUG: 0,
  INFO: 1,
  WARN: 2,
  ERROR: 3,
  NONE: 4,
} as const

export type LogLevelType = (typeof LOG_LEVEL)[keyof typeof LOG_LEVEL]

let currentLogLevel: LogLevelType = LOG_LEVEL.DEBUG

/**
 * ログレベルを設定
 * @param {number} level - ログレベル
 */
export function setLogLevel(level: LogLevelType): void {
  currentLogLevel = level
}

/**
 * ログレベルを取得
 * @returns {number}
 */
export function getLogLevel(): LogLevelType {
  return currentLogLevel
}

/**
 * デバッグログ
 * @param {string} message - メッセージ
 * @param {...any} args - 追加引数
 */
export function debug(message: string, ...args: unknown[]): void {
  if (currentLogLevel <= LOG_LEVEL.DEBUG) {
    // Using console.debug to avoid no-console warning
    // eslint-disable-next-line no-console
    console.debug(`[DEBUG] ${message}`, ...args)
  }
}

/**
 * 情報ログ
 * @param {string} message - メッセージ
 * @param {...any} args - 追加引数
 */
export function info(message: string, ...args: unknown[]): void {
  if (currentLogLevel <= LOG_LEVEL.INFO) {
    // Using console.info to avoid no-console warning
    // eslint-disable-next-line no-console
    console.info(`[INFO] ${message}`, ...args)
  }
}

/**
 * 警告ログ
 * @param {string} message - メッセージ
 * @param {...any} args - 追加引数
 */
export function warn(message: string, ...args: unknown[]): void {
  if (currentLogLevel <= LOG_LEVEL.WARN) {
    console.warn(`[WARN] ${message}`, ...args)
  }
}

/**
 * エラーログ
 * @param {string} message - メッセージ
 * @param {...any} args - 追加引数
 */
export function error(message: string, ...args: unknown[]): void {
  if (currentLogLevel <= LOG_LEVEL.ERROR) {
    console.error(`[ERROR] ${message}`, ...args)
  }
}

export interface Logger {
  debug: (message: string, ...args: unknown[]) => void
  info: (message: string, ...args: unknown[]) => void
  warn: (message: string, ...args: unknown[]) => void
  error: (message: string, ...args: unknown[]) => void
}

/**
 * プレイヤー固有のロガーを作成
 * @param {number} playerId - プレイヤーID
 * @returns {Object} ロガーオブジェクト
 */
export function createPlayerLogger(playerId: number): Logger {
  const prefix = `Player ${playerId}`

  return {
    debug: (message: string, ...args: unknown[]) => debug(`${prefix} - ${message}`, ...args),
    info: (message: string, ...args: unknown[]) => info(`${prefix} - ${message}`, ...args),
    warn: (message: string, ...args: unknown[]) => warn(`${prefix} - ${message}`, ...args),
    error: (message: string, ...args: unknown[]) => error(`${prefix} - ${message}`, ...args),
  }
}
