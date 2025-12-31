/**
 * 正規表現パターン定数
 */

/**
 * YouTube関連の正規表現
 */
export const YOUTUBE_PATTERNS = {
  // YouTube Video ID（11文字）
  VIDEO_ID: /^[a-zA-Z0-9_-]{11}$/,

  // YouTube URL（各種形式）
  STANDARD_URL: /(?:youtube\.com\/watch\?v=)([^&?/\s]+)/,
  SHORT_URL: /(?:youtu\.be\/)([^&?/\s]+)/,
  EMBED_URL: /(?:youtube\.com\/embed\/)([^&?/\s]+)/,
  SHORTS_URL: /(?:youtube\.com\/shorts\/)([^&?/\s]+)/,
  LIVE_URL: /(?:youtube\.com\/live\/)([^&?/\s]+)/,

  // 全てのYouTube URL形式をマッチ
  ANY_URL:
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/|youtube\.com\/live\/)([^&?/\s]+)/,
}

/**
 * 一般的なバリデーションパターン
 */
export const VALIDATION_PATTERNS = {
  // 英数字のみ
  ALPHANUMERIC: /^[a-zA-Z0-9]+$/,

  // 英数字とハイフン、アンダースコア
  SLUG: /^[a-zA-Z0-9_-]+$/,

  // 数字のみ
  NUMERIC: /^\d+$/,

  // URL
  URL: /^https?:\/\/.+/,

  // メールアドレス（簡易版）
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
}
