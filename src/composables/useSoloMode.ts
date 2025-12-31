/**
 * ソロモード管理コンポジション関数
 */

import { computed, type ComputedRef, type Ref } from 'vue'
import { POLLING_CONFIG } from '../config/app'
import { info, debug } from '../services/logger'
import type { YTPlayer } from '../types'

interface SoloModeProps {
  playerIndex: number
  isSolo: boolean
  soloActive: boolean
}

interface AudioState {
  isMuted: Ref<boolean>
  volume: Ref<number>
}

/**
 * ソロモード制御
 * @param props - コンポーネントのprops
 * @param getPlayer - プレイヤー取得関数
 * @param audioState - 音声状態
 * @returns ソロモード制御関数
 */
export function useSoloMode(
  props: SoloModeProps,
  getPlayer: () => YTPlayer | null,
  audioState: AudioState
) {
  const isSoloMode: ComputedRef<boolean> = computed(() => props.isSolo && props.soloActive)
  const isMutedByOthers: ComputedRef<boolean> = computed(() => !props.isSolo && props.soloActive)
  const isNormalMode: ComputedRef<boolean> = computed(() => !props.soloActive)

  /**
   * ソロモードを適用（純粋関数）
   * @param player - YouTubeプレイヤーインスタンス
   * @param isSolo - 自分がソロか
   * @param soloActive - ソロモードが有効か
   * @param savedMuted - 保存されたミュート状態
   * @param savedVolume - 保存された音量
   */
  const applySoloMode = (
    player: YTPlayer | null,
    isSolo: boolean,
    soloActive: boolean,
    savedMuted: boolean,
    savedVolume: number
  ): void => {
    if (!player || typeof player.mute !== 'function') return

    debug(
      `Applying solo mode - Player: ${props.playerIndex}, isSolo: ${isSolo}, soloActive: ${soloActive}`
    )

    if (isSolo) {
      if (savedMuted) {
        player.mute()
      } else {
        player.unMute()
        player.setVolume(savedVolume)
      }
      debug(`Player ${props.playerIndex} is SOLO - restored state`)
    } else if (soloActive) {
      player.mute()
      debug(`Player ${props.playerIndex} muted (another player is solo)`)
    } else {
      if (savedMuted) {
        player.mute()
      } else {
        player.unMute()
        player.setVolume(savedVolume)
      }
      debug(`Player ${props.playerIndex} normal mode - restored state`)
    }
  }

  /**
   * ソロモードを適用（遅延付き）
   * @param delay - 遅延時間（ミリ秒）
   */
  const applySoloModeWithDelay = (delay: number = POLLING_CONFIG.soloModeDelayMs): void => {
    setTimeout(() => {
      const player = getPlayer()
      if (player) {
        applySoloMode(
          player,
          props.isSolo,
          props.soloActive,
          audioState.isMuted.value,
          audioState.volume.value
        )
      }
    }, delay)
  }

  /**
   * 即座にソロモードを適用
   */
  const applyNow = (): void => {
    const player = getPlayer()
    if (player) {
      applySoloMode(
        player,
        props.isSolo,
        props.soloActive,
        audioState.isMuted.value,
        audioState.volume.value
      )
    }
  }

  /**
   * ソロモード変更時のログ
   */
  const logSoloChange = (): void => {
    info('Solo mode changed', {
      playerIndex: props.playerIndex,
      isSolo: props.isSolo,
      soloActive: props.soloActive,
      mode: isSoloMode.value ? 'SOLO' : isMutedByOthers.value ? 'MUTED' : 'NORMAL',
    })
  }

  return {
    isSoloMode,
    isMutedByOthers,
    isNormalMode,
    applySoloMode,
    applySoloModeWithDelay,
    applyNow,
    logSoloChange,
  }
}
