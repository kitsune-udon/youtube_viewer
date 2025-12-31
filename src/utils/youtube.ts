/**
 * YouTube Video IDをURLまたは文字列から抽出
 * @param {string} input - YouTube URL または Video ID
 * @returns {string} - 抽出されたVideo ID、無効な場合は空文字列
 */

import { YOUTUBE_API, YOUTUBE_DATA_API_KEY } from '../constants/api'
import { YOUTUBE_PATTERNS } from '../constants/patterns'

/**
 * YouTube Data APIから動画情報を取得する型定義
 */
export interface YouTubeVideoDetails {
  id: string
  title: string
  description: string
  channelTitle: string
  publishedAt: string
  thumbnails: {
    default: { url: string; width: number; height: number }
    medium: { url: string; width: number; height: number }
    high: { url: string; width: number; height: number }
    standard?: { url: string; width: number; height: number }
    maxres?: { url: string; width: number; height: number }
  }
  tags?: string[]
  categoryId: string
  duration: string
  viewCount: string
  likeCount: string
  commentCount: string
  concurrentViewers?: string
  scheduledStartTime?: string
  actualStartTime?: string
  actualEndTime?: string
  privacyStatus?: string
}

/**
 * YouTube Data APIを使用して動画の詳細情報を取得
 * @param videoId - YouTube Video ID
 * @returns 動画の詳細情報、またはエラー時はnull
 */
export async function fetchVideoDetails(videoId: string): Promise<YouTubeVideoDetails | null> {
  if (!videoId) {
    return null
  }

  if (!YOUTUBE_DATA_API_KEY) {
    return null
  }

  try {
    const url = `${YOUTUBE_API.DATA_API_BASE}/videos?part=snippet,contentDetails,statistics,liveStreamingDetails&id=${videoId}&key=${YOUTUBE_DATA_API_KEY}`

    const response = await fetch(url)

    if (!response.ok) {
      return null
    }

    const data = await response.json()

    if (!data.items || data.items.length === 0) {
      return null
    }

    const item = data.items[0]
    const snippet = item.snippet
    const contentDetails = item.contentDetails
    const statistics = item.statistics
    const liveStreamingDetails = item.liveStreamingDetails
    const status = item.status

    return {
      id: item.id,
      title: snippet.title,
      description: snippet.description,
      channelTitle: snippet.channelTitle,
      publishedAt: snippet.publishedAt,
      thumbnails: snippet.thumbnails,
      tags: snippet.tags || [],
      categoryId: snippet.categoryId,
      duration: contentDetails.duration,
      viewCount: statistics.viewCount || '0',
      likeCount: statistics.likeCount || '0',
      commentCount: statistics.commentCount || '0',
      concurrentViewers: liveStreamingDetails?.concurrentViewers,
      scheduledStartTime: liveStreamingDetails?.scheduledStartTime,
      actualStartTime: liveStreamingDetails?.actualStartTime,
      actualEndTime: liveStreamingDetails?.actualEndTime,
      privacyStatus: status?.privacyStatus,
    }
  } catch {
    return null
  }
}

/**
 * @param {string} input - YouTube URL または Video ID
 * @returns {string} - 抽出されたVideo ID、無効な場合は空文字列
 */
export function extractVideoId(input: string): string {
  if (!input) {
    return ''
  }

  // 入力値をトリム
  const trimmedInput = input.trim()

  // Googleログイン URLなど、YouTube以外のURLを除外
  if (
    trimmedInput.includes('accounts.google.com') ||
    trimmedInput.includes('google.com/ServiceLogin')
  ) {
    return ''
  }

  // URLパターンマッチング
  const match = trimmedInput.match(YOUTUBE_PATTERNS.ANY_URL)
  if (match && match[1]) {
    return match[1]
  }

  // Video IDパターンマッチング
  if (YOUTUBE_PATTERNS.VIDEO_ID.test(trimmedInput)) {
    return trimmedInput
  }

  return ''
}

/**
 * YouTube Chat URLを生成
 * @param {string} videoId - YouTube Video ID
 * @returns {string} - Chat用のiframe URL
 */
export function getChatUrl(videoId: string): string {
  const domain = window.location.hostname
  return `${YOUTUBE_API.LIVE_CHAT_BASE}?v=${videoId}&embed_domain=${domain}`
}

/**
 * 新しいウィンドウでチャットを開く
 * @param {string} videoId - YouTube Video ID
 */
export function openChatInNewWindow(videoId: string): void {
  const chatUrl = getChatUrl(videoId)
  window.open(chatUrl, '_blank', 'width=400,height=600')
}
