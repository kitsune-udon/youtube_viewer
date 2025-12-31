/**
 * YouTube Player状態定数
 * YouTube IFrame APIの状態コード
 */

export const PLAYER_STATE = {
  UNSTARTED: -1,
  ENDED: 0,
  PLAYING: 1,
  PAUSED: 2,
  BUFFERING: 3,
  CUED: 5,
}

/**
 * プレイヤー設定のデフォルト値
 */
export const PLAYER_DEFAULTS = {
  VOLUME: 100,
  MUTED: false,
  LOOPING: false,
  TITLE: '' as string,
  AUTO_PLAY: 1 as const,
  CONTROLS: 1 as const,
  REL: 0 as const,
}

/**
 * プレイヤーエラーコード
 * YouTube IFrame APIのエラーコード
 */
export const PLAYER_ERROR = {
  INVALID_PARAM: 2,
  HTML5_ERROR: 5,
  NOT_FOUND: 100,
  NOT_ALLOWED_EMBEDDED: 101,
  NOT_ALLOWED_DISGUISED: 150,
}
