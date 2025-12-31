/**
 * 音声制御コンポジション関数
 * ミュート、音量調整などの音声関連操作を提供
 */

import { ref, type Ref } from 'vue'
import { PLAYER_DEFAULTS } from '../constants/player'
import type { YTPlayer } from '../types'

interface AudioControlsProps {
  initialMuted?: boolean
  initialVolume?: number
}

interface AudioControlsEmit {
  (event: 'update:muted', value: boolean): void
  (event: 'update:volume', value: number): void
}

/**
 * 音声制御機能
 * @param props - コンポーネントのprops
 * @param emit - イベント発行関数
 * @param getPlayer - プレイヤーインスタンス取得関数
 * @param isReady - プレイヤー準備確認関数
 * @returns 音声制御用の状態と関数群
 */
export function useAudioControls(
  props: AudioControlsProps,
  emit: AudioControlsEmit,
  getPlayer: () => YTPlayer | null,
  isReady: () => boolean
) {
  const isMuted: Ref<boolean> = ref(props.initialMuted || PLAYER_DEFAULTS.MUTED)
  const volume: Ref<number> = ref(props.initialVolume || PLAYER_DEFAULTS.VOLUME)

  /**
   * ミュートを切り替え
   */
  const toggleMute = () => {
    const player = getPlayer()
    if (!player || !isReady()) return

    if (isMuted.value) {
      player.unMute()
      isMuted.value = false
    } else {
      player.mute()
      isMuted.value = true
    }
    emit('update:muted', isMuted.value)
  }

  /**
   * 音量を変更
   */
  const changeVolume = () => {
    const player = getPlayer()
    if (player && isReady() && !isMuted.value) {
      player.setVolume(volume.value)
      emit('update:volume', volume.value)
    }
  }

  /**
   * 音量とミュート状態を復元
   */
  const restoreAudioState = () => {
    const player = getPlayer()
    if (!player || !isReady()) return

    player.setVolume(volume.value)
    if (isMuted.value) {
      player.mute()
    } else {
      player.unMute()
    }
  }

  /**
   * 音量を設定
   * @param newVolume - 新しい音量（0-100）
   */
  const setVolume = (newVolume: number): void => {
    volume.value = Math.max(0, Math.min(100, newVolume))
    changeVolume()
  }

  /**
   * ミュート状態を設定
   * @param mute - ミュートするかどうか
   */
  const setMute = (mute: boolean): void => {
    const player = getPlayer()
    if (!player || !isReady()) return

    if (mute) {
      player.mute()
      isMuted.value = true
    } else {
      player.unMute()
      isMuted.value = false
    }
    emit('update:muted', isMuted.value)
  }

  return {
    isMuted,
    volume,
    toggleMute,
    changeVolume,
    restoreAudioState,
    setVolume,
    setMute,
  }
}
