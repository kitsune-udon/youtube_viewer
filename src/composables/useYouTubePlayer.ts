/**
 * YouTubeプレイヤー統合コンポジション関数
 * 各composableを統合して完全なプレイヤー機能を提供
 */
import { ref } from 'vue'
import { savePosition, loadPosition } from '../services/playbackPositionService'
import { POLLING_CONFIG, PLAYBACK_CONFIG } from '../config/app'
import { PLAYER_STATE } from '../constants/player'
import { EVENTS } from '../constants/events'
import { createPlayerLogger } from '../services/logger'
import type { YTEvent } from '../types'
import { usePlayerAPI } from './usePlayerAPI'
import { usePlayerControls } from './usePlayerControls'
import { useAudioControls } from './useAudioControls'
import { usePlayerState } from './usePlayerState'
import { useInterval, useTimeout } from './useInterval'
import { fetchVideoDetails } from '../utils/youtube'

interface UseYouTubePlayerProps {
  playerIndex: number
  defaultVideoId?: string
  videoUrl?: string
  initialVolume?: number
  initialMuted?: boolean
  initialLooping?: boolean
}

interface UseYouTubePlayerEmit {
  (event: string, ...args: unknown[]): void
}

interface UseYouTubePlayerOptions {
  onPlayerReady?: () => void
}

/**
 * YouTubeプレイヤー管理のコンポジション関数
 * @param props - コンポーネントのprops
 * @param emit - コンポーネントのemit関数
 * @param options - オプション
 * @returns プレイヤー制御用のリアクティブな状態と関数
 */
export function useYouTubePlayer(
  props: UseYouTubePlayerProps,
  emit: UseYouTubePlayerEmit,
  options: UseYouTubePlayerOptions = {}
) {
  const logger = createPlayerLogger(props.playerIndex)
  const playerId = `youtube-player-${props.playerIndex}`
  const { onPlayerReady } = options

  const state = usePlayerState(props)
  const intervals = useInterval(`Player-${props.playerIndex}`)
  const timeouts = useTimeout(`Player-${props.playerIndex}`)

  const TIMEOUT_KEYS = {
    RESTORE_INITIAL: 'restoreInitialPosition',
    LOAD_VIDEO: 'loadVideo',
    PLAY_VIDEO: 'playVideo', // CUED後のplay()呼び出し用
    FINISH_RESTORATION: 'finishRestoration',
  } as const

  // 状態復元用の定数
  const RESTORATION_DELAYS = {
    PLAY_AFTER_CUED: 300, // CUED状態後のplay()実行までの待機時間
    IMMEDIATE_PLAY: 100, // seekTo後の即座のplay()実行までの待機時間
    FALLBACK_TIMEOUT: 500, // フォールバックのタイムアウト
    TRACKING_START_DELAY: 200, // 復元完了後のトラッキング開始遅延
  } as const

  /**
   * 状態復元戦略
   */
  const RestorationStrategy = {
    AUTO_PLAY: 'auto-play', // 再生中 + 自動再生許可
    PAUSE_AFTER_SEEK: 'pause-after-seek', // 一時停止状態
    NONE: null, // 復元中ではない
  } as const

  type RestorationStrategyType = 'auto-play' | 'pause-after-seek' | null

  /**
   * 復元戦略の状態遷移定義
   */
  interface RestorationStateHandlers {
    onCued?: () => void
    onBuffering?: () => void
    onPlaying?: () => boolean
    onPaused?: () => void
  }

  /**
   * 状態復元管理
   */
  const restorationState = {
    strategy: ref<RestorationStrategyType>(RestorationStrategy.NONE),
    videoId: ref<string | null>(null),
    pauseCalled: ref(false),

    isActive: () => restorationState.strategy.value !== RestorationStrategy.NONE,

    reset: () => {
      restorationState.strategy.value = RestorationStrategy.NONE
      restorationState.videoId.value = null
      restorationState.pauseCalled.value = false
    },

    start: (videoId: string, strategy: 'auto-play' | 'pause-after-seek') => {
      logger.info(
        `[Player ${props.playerIndex}] Starting restoration: ${videoId} with strategy [${strategy}]`
      )
      restorationState.strategy.value = strategy
      restorationState.videoId.value = videoId
      restorationState.pauseCalled.value = false
      clearRestorationTimeouts()
    },
  }

  /**
   * 状態復元関連のタイムアウトをすべてクリア
   */
  const clearRestorationTimeouts = () => {
    timeouts.clear(TIMEOUT_KEYS.PLAY_VIDEO)
    timeouts.clear(TIMEOUT_KEYS.FINISH_RESTORATION)
  }

  /**
   * 状態復元を完了させる
   */
  const completeRestoration = (reason: string) => {
    clearRestorationTimeouts()
    finishStateRestoration(reason)
  }

  /**
   * 状態復元完了処理
   */
  const finishStateRestoration = (reason: string) => {
    const videoId = restorationState.videoId.value
    logger.info(
      `[Player ${props.playerIndex}] State restoration complete: ${reason}`,
      videoId ? `(videoId: ${videoId})` : ''
    )

    const shouldStartTracking = restorationState.isActive() && videoId
    clearRestorationTimeouts()
    restorationState.reset()

    // 復元直後の状態変化で上書きされないよう遅延してからトラッキング開始
    if (shouldStartTracking && !intervals.isRunning('positionSave')) {
      setTimeout(() => {
        // 別の動画がロードされていないか確認
        const currentId = state.currentVideoId.value
        if (currentId === videoId && !intervals.isRunning('positionSave')) {
          startPositionTracking()
          logger.debug(
            `[Player ${props.playerIndex}] Position tracking started after restoration (videoId: ${videoId})`
          )
        } else if (currentId !== videoId) {
          logger.debug(
            `[Player ${props.playerIndex}] Skipping tracking start: video changed from ${videoId} to ${currentId}`
          )
        }
      }, RESTORATION_DELAYS.TRACKING_START_DELAY)
    }
  }

  // Player API
  const playerAPI = usePlayerAPI(props, playerId, {
    onReady: (_event: YTEvent) => {
      playerAPI.setReady()
      logger.info('Player ready')

      // 音声状態を復元
      audio.restoreAudioState()

      // タイトル更新とポーリング開始
      updateTitle()
      startTitlePolling()

      // 初期動画がある場合（initPlayerでロードされた場合）、位置を復元
      const initialVideoId = state.currentVideoId.value
      if (initialVideoId) {
        logger.debug(`Initial video detected: ${initialVideoId}, scheduling position restore`)
        timeouts.set(
          TIMEOUT_KEYS.RESTORE_INITIAL,
          () => {
            // 保存された位置があるかチェック
            const savedPosition = loadPosition(props.playerIndex, initialVideoId)

            // 保存された位置がある = リロード
            // 保存された位置がない = 新規動画
            const isReload = savedPosition !== null && savedPosition.time >= 0

            // リロード時：保存時の再生状態に応じて自動再生を決定
            // 新規動画：自動再生しない（ユーザーが手動で再生）
            const allowAutoPlay = isReload && savedPosition.isPlaying

            const restored = loadPlaybackPosition(initialVideoId, allowAutoPlay)
            if (!restored) {
              logger.debug(`No saved position for initial video: ${initialVideoId}`)
              // 保存する位置がない場合は、即座に保存を開始
              startPositionTracking()
            }
            // restored=trueの場合、trackingは状態復元完了時に開始される
          },
          PLAYBACK_CONFIG.videoLoadDelayMs
        )
      }
      // 初期動画がない場合は、trackingを開始しない（loadVideo時に開始）

      emit(EVENTS.PLAYER_READY)

      // 外部コールバック（ソロモード適用など）
      if (onPlayerReady) {
        onPlayerReady()
      }
    },
    onStateChange: (event: YTEvent) => {
      logger.debug('State changed:', event.data)
      state.setPlayerState(event.data)

      const strategy = restorationState.strategy.value

      // 復元戦略ごとの状態遷移ハンドラー定義
      const strategyHandlers: Record<'auto-play' | 'pause-after-seek', RestorationStateHandlers> = {
        'auto-play': {
          onCued: () => {
            logger.info(`[Player ${props.playerIndex}] Video cued, scheduling play()`)
            timeouts.set(
              TIMEOUT_KEYS.PLAY_VIDEO,
              () => controls.play(),
              RESTORATION_DELAYS.PLAY_AFTER_CUED
            )
          },
          onBuffering: () => {
            if (!timeouts.isPending(TIMEOUT_KEYS.PLAY_VIDEO)) {
              logger.info(`[Player ${props.playerIndex}] Buffering without CUED, scheduling play()`)
              timeouts.set(
                TIMEOUT_KEYS.PLAY_VIDEO,
                () => controls.play(),
                RESTORATION_DELAYS.IMMEDIATE_PLAY
              )
            }
          },
          onPlaying: () => {
            completeRestoration('auto-play started')
            return true
          },
        },
        'pause-after-seek': {
          onBuffering: () => {
            if (
              !restorationState.pauseCalled.value &&
              !timeouts.isPending(TIMEOUT_KEYS.PLAY_VIDEO)
            ) {
              logger.info(`[Player ${props.playerIndex}] Buffering detected, scheduling play()`)
              timeouts.set(
                TIMEOUT_KEYS.PLAY_VIDEO,
                () => controls.play(),
                RESTORATION_DELAYS.IMMEDIATE_PLAY
              )
            }
          },
          onPlaying: () => {
            logger.info(`[Player ${props.playerIndex}] Playing detected, pausing to restore state`)
            timeouts.clear(TIMEOUT_KEYS.PLAY_VIDEO)
            restorationState.pauseCalled.value = true
            controls.pause()
            return true
          },
          onPaused: () => {
            if (restorationState.pauseCalled.value) {
              logger.info(`[Player ${props.playerIndex}] Paused state restored`)
              completeRestoration('paused state achieved')
            }
          },
        },
      }

      // 復元中の状態遷移処理
      if (strategy && strategyHandlers[strategy]) {
        const handlers = strategyHandlers[strategy]
        let shouldReturn = false

        switch (event.data) {
          case PLAYER_STATE.CUED:
            if (handlers.onCued) handlers.onCued()
            break
          case PLAYER_STATE.BUFFERING:
            if (handlers.onBuffering) handlers.onBuffering()
            break
          case PLAYER_STATE.PLAYING:
            state.clearError()
            if (handlers.onPlaying) shouldReturn = handlers.onPlaying()
            break
          case PLAYER_STATE.PAUSED:
            if (handlers.onPaused) handlers.onPaused()
            break
        }

        if (shouldReturn) return
      }

      // 保存スキップ判定
      const shouldSkipSave = (): boolean => {
        if (restorationState.isActive()) return true
        const unstableStates = [
          PLAYER_STATE.CUED,
          PLAYER_STATE.UNSTARTED,
          PLAYER_STATE.BUFFERING,
          PLAYER_STATE.ENDED,
        ]
        return unstableStates.includes(event.data)
      }

      // 保存処理
      if (!shouldSkipSave() && state.currentVideoId.value) {
        savePlaybackPosition(event.data === PLAYER_STATE.PLAYING)
      }

      // ループ処理
      if (event.data === PLAYER_STATE.ENDED && state.isLooping.value) {
        logger.info('Looping video')
        const videoId = state.currentVideoId.value
        const duration = controls.getDuration()

        // ループ時は位置0を明示的に保存
        if (videoId && duration) {
          savePosition(props.playerIndex, videoId, 0, duration, true)
        }

        controls.seekTo(0)
        controls.play()
      }
    },
    onError: (event: YTEvent) => {
      const errorCode = event.data
      logger.error('Player error:', errorCode)

      // エラーメッセージを設定
      let errorMessage = '動画の読み込みに失敗しました'

      switch (errorCode) {
        case 2:
          errorMessage = '無効なパラメータです'
          break
        case 5:
          errorMessage = 'HTML5プレイヤーエラーが発生しました'
          break
        case 100:
          errorMessage = '動画が見つかりませんでした'
          break
        case 101:
        case 150:
          errorMessage =
            'この動画は埋め込み再生が許可されていません（メンバー限定または年齢制限の可能性）'
          break
      }

      state.setError(errorCode, errorMessage)

      // エラー発生時、復元中の場合はキャンセル
      if (restorationState.isActive()) {
        logger.warn(
          `[Player ${props.playerIndex}] Error during restoration, cancelling restoration`
        )
        clearRestorationTimeouts()
        restorationState.reset()

        // エラー後は通常のトラッキングを開始
        if (!intervals.isRunning('positionSave')) {
          setTimeout(() => {
            if (!intervals.isRunning('positionSave')) {
              startPositionTracking()
            }
          }, RESTORATION_DELAYS.FALLBACK_TIMEOUT)
        }
      }
    },
  })

  // Player Controls
  const controls = usePlayerControls(playerAPI.getPlayer, playerAPI.isReady)

  // Audio Controls
  const audio = useAudioControls(props, emit, playerAPI.getPlayer, playerAPI.isReady)

  // タイトル更新
  const updateTitle = () => {
    const videoData = controls.getVideoData()
    if (videoData && videoData.title) {
      const updated = state.updateTitle(videoData.title)
      if (updated) {
        logger.debug(`Title updated: "${videoData.title}"`)
        emit(EVENTS.UPDATE_TITLE, videoData.title)
      }
      // 統計情報を保持したまま基本情報のみ更新
      const currentInfo = state.videoInfo.value
      state.updateVideoInfo({
        ...videoData,
        viewCount: currentInfo.viewCount,
        likeCount: currentInfo.likeCount,
        commentCount: currentInfo.commentCount,
        concurrentViewers: currentInfo.concurrentViewers,
      })
    }
  }

  // タイトルポーリング
  const startTitlePolling = () => {
    intervals.start('titlePolling', updateTitle, POLLING_CONFIG.titleUpdateIntervalMs)
  }

  const stopTitlePolling = () => {
    intervals.stop('titlePolling')
  }

  // 再生位置管理
  const savePlaybackPosition = (isPlaying: boolean | null = null) => {
    // 状態復元中は保存しない
    if (restorationState.isActive()) {
      logger.debug(
        `[Player ${props.playerIndex}] savePlaybackPosition: Skipping during state restoration`
      )
      return
    }

    const videoId = state.currentVideoId.value
    if (!videoId) {
      logger.debug(`[Player ${props.playerIndex}] savePlaybackPosition: No currentVideoId`)
      return
    }

    const currentTime = controls.getCurrentTime()
    const duration = controls.getDuration()

    if (currentTime === null || duration === null) {
      logger.debug('savePlaybackPosition: Invalid time or duration')
      return
    }

    // 再生状態が指定されていない場合は、プレイヤーの状態を確認
    let playing = false
    if (isPlaying !== null) {
      playing = isPlaying
    } else {
      const playerState = controls.getPlayerState()
      playing = playerState === PLAYER_STATE.PLAYING
    }

    const success = savePosition(props.playerIndex, videoId, currentTime, duration, playing)
    if (success) {
      logger.debug(
        `[Player ${props.playerIndex}] Saved position for ${videoId}: ${currentTime.toFixed(1)}s / ${duration.toFixed(1)}s (playing: ${playing})`
      )
    } else {
      logger.warn(`[Player ${props.playerIndex}] Failed to save position for ${videoId}`)
    }
  }

  const loadPlaybackPosition = (videoId: string, allowAutoPlay: boolean = true): boolean => {
    if (!videoId) return false

    const saved = loadPosition(props.playerIndex, videoId)
    if (!saved || saved.time < 0) return false

    // 戦略を決定: 再生中 + 自動再生許可のみAUTO_PLAY、それ以外はPAUSE_AFTER_SEEK
    const strategy = saved.isPlaying && allowAutoPlay ? 'auto-play' : 'pause-after-seek'
    logger.info(
      `[Player ${props.playerIndex}] Restoring position: ${videoId} at ${saved.time.toFixed(1)}s (was playing: ${saved.isPlaying}, allow auto-play: ${allowAutoPlay}, strategy: ${strategy})`
    )

    // 復元開始とフォールバック設定
    restorationState.start(videoId, strategy)
    setupRestorationFallback(strategy, videoId)

    // 位置を復元
    controls.seekTo(saved.time, true)

    // play()をスケジュール（既にロード済みの動画はCUED状態にならないため）
    logger.info(`[Player ${props.playerIndex}] Scheduling immediate play() for ${strategy}`)
    timeouts.set(TIMEOUT_KEYS.PLAY_VIDEO, () => controls.play(), RESTORATION_DELAYS.IMMEDIATE_PLAY)

    return true
  }

  /**
   * 復元戦略のフォールバックタイムアウトを設定
   */
  const setupRestorationFallback = (
    strategy: 'auto-play' | 'pause-after-seek',
    videoId: string
  ) => {
    const timeout =
      strategy === 'auto-play'
        ? RESTORATION_DELAYS.FALLBACK_TIMEOUT + 200 // 700ms（再生開始を待つ）
        : RESTORATION_DELAYS.FALLBACK_TIMEOUT // 500ms（play()->pause()）

    timeouts.set(
      TIMEOUT_KEYS.FINISH_RESTORATION,
      () => {
        if (!restorationState.isActive()) return

        // PAUSE_AFTER_SEEK: まだ一時停止していない場合は明示的にpause()を呼ぶ
        if (strategy === 'pause-after-seek' && !restorationState.pauseCalled.value) {
          logger.info(
            `[Player ${props.playerIndex}] Fallback: Pausing video to restore paused state`
          )
          controls.pause()
          finishStateRestoration('paused via fallback')
          return
        }

        // AUTO_PLAY: 再生が開始されなかった場合、play()を再試行
        if (strategy === 'auto-play') {
          const playerState = controls.getPlayerState()
          if (playerState !== PLAYER_STATE.PLAYING) {
            logger.warn(
              `[Player ${props.playerIndex}] Fallback: AUTO_PLAY timeout, current state: ${playerState}, retrying play()`
            )
            controls.play()
          } else {
            logger.debug(
              `[Player ${props.playerIndex}] AUTO_PLAY already playing on fallback check`
            )
          }
        }

        logger.warn(
          `[Player ${props.playerIndex}] Fallback timeout for ${videoId}, forcing completion`
        )
        finishStateRestoration(`${strategy} fallback timeout`)
      },
      timeout
    )
  }

  const startPositionTracking = () => {
    intervals.start(
      'positionSave',
      () => savePlaybackPosition(),
      PLAYBACK_CONFIG.positionSaveIntervalMs
    )
  }

  const stopPositionTracking = () => {
    // 復元中の場合は最後の保存をスキップ
    if (!restorationState.isActive()) {
      const isPlaying = state.playerState.value === PLAYER_STATE.PLAYING
      savePlaybackPosition(isPlaying)
    }
    intervals.stop('positionSave')
  }

  // 動画読み込み
  const loadVideo = () => {
    const inputVideoId = state.videoId.value
    logger.info('loadVideo called with input:', inputVideoId)

    // 現在の動画の位置を保存（復元中でなければ）
    if (
      !restorationState.isActive() &&
      state.currentVideoId.value &&
      intervals.isRunning('positionSave')
    ) {
      const isPlaying = state.playerState.value === PLAYER_STATE.PLAYING
      savePlaybackPosition(isPlaying)
      logger.debug(`[Player ${props.playerIndex}] Saved position before loading new video`)
    }

    // 既存の位置トラッキングを停止
    intervals.stop('positionSave')

    // 既存の状態復元処理をキャンセル
    timeouts.clear(TIMEOUT_KEYS.RESTORE_INITIAL)
    timeouts.clear(TIMEOUT_KEYS.LOAD_VIDEO)
    clearRestorationTimeouts()

    // 復元中の状態をリセット
    restorationState.reset()

    if (inputVideoId) {
      // 元のURL/IDを保持したまま、抽出されたvideoIdのみを更新
      state.setVideoId(inputVideoId)
    }

    const extractedVideoId = state.currentVideoId.value
    logger.info('Extracted video ID:', extractedVideoId)

    if (!extractedVideoId) {
      logger.warn('No video ID to load')
      return
    }

    const success = controls.loadVideoById(extractedVideoId)

    if (success) {
      logger.debug(`Video ${extractedVideoId} loaded successfully, scheduling position restore`)
      timeouts.set(
        TIMEOUT_KEYS.LOAD_VIDEO,
        () => {
          updateTitle()
          // 再生位置を復元（手動ロードなので自動再生しない）
          const restored = loadPlaybackPosition(extractedVideoId, false)
          if (!restored) {
            logger.debug(`No position to restore for ${extractedVideoId}, starting from beginning`)
            // 保存する位置がない場合のみ、即座にtrackingを開始
            if (!intervals.isRunning('positionSave')) {
              startPositionTracking()
            }
          }
          // restored=trueの場合、trackingは状態復元完了時に開始される
        },
        PLAYBACK_CONFIG.videoLoadDelayMs
      )
    } else {
      logger.error(`Failed to load video ${extractedVideoId}`)
    }
  }

  // 動画説明取得
  const fetchDescription = async () => {
    const videoId = state.currentVideoId.value
    if (!videoId) {
      logger.warn('No video ID available for fetching description')
      return
    }

    logger.info(`Fetching video details for: ${videoId}`)

    try {
      // YouTube Data APIで詳細情報を取得
      const details = await fetchVideoDetails(videoId)

      if (details) {
        // 説明文を設定
        state.setDescription(details.description)

        // タイトルも更新（APIからの方が正確）
        if (details.title) {
          state.updateTitle(details.title)
          emit(EVENTS.UPDATE_TITLE, details.title)
        }

        // VideoInfoを更新（統計情報を含む）
        state.updateVideoInfo({
          video_id: details.id,
          title: details.title,
          author: details.channelTitle,
          viewCount: details.viewCount,
          likeCount: details.likeCount,
          commentCount: details.commentCount,
          concurrentViewers: details.concurrentViewers,
          publishedAt: details.publishedAt,
          thumbnails: details.thumbnails,
          tags: details.tags,
          categoryId: details.categoryId,
          duration: details.duration,
          scheduledStartTime: details.scheduledStartTime,
          actualStartTime: details.actualStartTime,
          actualEndTime: details.actualEndTime,
          privacyStatus: details.privacyStatus,
        })

        logger.info('Video details fetched successfully')
      } else {
        // APIから情報が取得できない場合は、プレイヤーからの情報を使用
        const videoData = controls.getVideoData()
        if (videoData) {
          const fallbackDesc = `Video ID: ${videoData.video_id}\nチャンネル: ${videoData.author}`
          state.setDescription(fallbackDesc)
          state.updateVideoInfo(videoData)
          logger.info('Using fallback video data from player')
        } else {
          logger.warn('No video details available from API or player')
        }
      }
    } catch (error) {
      logger.error('Error fetching video description:', error)

      // エラー時のフォールバック
      const videoData = controls.getVideoData()
      if (videoData) {
        const fallbackDesc = `Video ID: ${videoData.video_id}\nチャンネル: ${videoData.author}`
        state.setDescription(fallbackDesc)
        state.updateVideoInfo(videoData)
      }
    }
  }

  // ループ切り替え
  const toggleLoop = () => {
    const newLooping = state.toggleLoop()
    emit(EVENTS.UPDATE_LOOPING, newLooping)
    logger.debug(`Loop: ${newLooping}`)
  }

  // 停止（位置を0に戻して一時停止、明示的に位置0を保存）
  const stop = () => {
    const videoId = state.currentVideoId.value
    const duration = controls.getDuration()

    // stop実行前に現在の位置を保存
    if (videoId && duration !== null) {
      const currentTime = controls.getCurrentTime()
      if (currentTime !== null) {
        savePosition(props.playerIndex, videoId, currentTime, duration, false)
        logger.debug(
          `[Player ${props.playerIndex}] Saved position ${currentTime.toFixed(1)} before stop`
        )
      }
    }

    // stop実行（seekTo(0) + pause()）
    controls.stop()

    // stop後に位置0を保存（次回は最初から再生）
    if (videoId && duration !== null) {
      setTimeout(() => {
        savePosition(props.playerIndex, videoId, 0, duration, false)
        logger.debug(`[Player ${props.playerIndex}] Saved position 0 after stop`)
      }, 100)
    }
  }

  // プレイヤー破棄
  const destroyPlayer = () => {
    // 最終的な位置保存（復元中でなければ）
    if (!restorationState.isActive() && state.currentVideoId.value) {
      const playerState = controls.getPlayerState()
      const isPlaying = playerState === PLAYER_STATE.PLAYING
      savePlaybackPosition(isPlaying)
      logger.debug(`[Player ${props.playerIndex}] Final position saved before destroy`)
    }

    // すべてのポーリングとタイマーを停止
    stopTitlePolling()
    stopPositionTracking()
    intervals.stopAll()
    timeouts.clearAll()

    // 復元中の状態をリセット
    restorationState.reset()

    // プレイヤーAPIを破棄
    playerAPI.destroyPlayer()
  }

  // 初期化
  const initPlayer = () => {
    playerAPI.initPlayer(state.currentVideoId.value)
  }

  return {
    // State
    playerId,
    videoId: state.videoId,
    currentVideoId: state.currentVideoId,
    title: state.title,
    description: state.description,
    videoInfo: state.videoInfo,
    isMuted: audio.isMuted,
    volume: audio.volume,
    isLooping: state.isLooping,
    playerState: state.playerState,
    errorCode: state.errorCode,
    errorMessage: state.errorMessage,

    // Methods
    initPlayer,
    loadVideo,
    play: controls.play,
    pause: controls.pause,
    stop,
    seekToLive: controls.seekToLive,
    toggleMute: audio.toggleMute,
    changeVolume: audio.changeVolume,
    toggleLoop,
    destroyPlayer,
    fetchDescription,

    // Internal (for watch)
    getPlayer: playerAPI.getPlayer,
    isReady: playerAPI.isReady,
  }
}
