// レイアウト定数
export const PLAYER_SIZES = {
  LARGE: { width: 1280, height: 720, label: '大 (1280x720)' },
  MEDIUM: { width: 853, height: 480, label: '中 (853x480)' },
  NORMAL: { width: 640, height: 360, label: '標準 (640x360)' },
  SMALL: { width: 426, height: 240, label: '小 (426x240)' },
  TINY: { width: 320, height: 180, label: '極小 (320x180)' },
} as const

export type PlayerSize = keyof typeof PLAYER_SIZES

export const LAYOUT = {
  // 高さ関連
  PLAYER_HEADER_PADDING: 6, // ヘッダー上下パディング
  HEADER_CONTENT_HEIGHT: 36, // タイトル/ボタンの高さ

  // ボーダー
  BORDER_WIDTH: 2,
  BORDER_RADIUS: 8,
  CONTROL_BORDER_RADIUS: 6,
}
