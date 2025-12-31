/**
 * API定数
 * YouTube IFrame APIとアプリケーション固有のAPI定数
 */

/**
 * YouTube IFrame API URL
 */
export const YOUTUBE_API = {
  IFRAME_URL: 'https://www.youtube.com/iframe_api',
  EMBED_BASE: 'https://www.youtube.com/embed/',
  WATCH_BASE: 'https://www.youtube.com/watch?v=',
  LIVE_CHAT_BASE: 'https://www.youtube.com/live_chat',
  DATA_API_BASE: 'https://www.googleapis.com/youtube/v3',
}

/**
 * YouTube Data API Key
 * 環境変数から読み込み、なければ空文字列
 */
export const YOUTUBE_DATA_API_KEY = import.meta.env.VITE_YOUTUBE_API_KEY || ''
