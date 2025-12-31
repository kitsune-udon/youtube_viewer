/**
 * グローバル状態管理ストア
 * Piniaライクな軽量ストアパターン
 */

import { reactive, readonly, computed, watch, type ComputedRef, type UnwrapNestedRefs } from 'vue'
import type { Player } from '../types'
import { extractVideoId } from '../utils/youtube'
import type { PlayerSize } from '../constants/layout'

/**
 * ストアの状態定義
 */
interface StoreState {
  players: Player[]
  soloPlayerId: number | null
  isLoading: boolean
  lastError: Error | null
  playerSize: PlayerSize
}

/**
 * ストアのゲッター定義
 */
interface StoreGetters {
  playerCount: ComputedRef<number>
  hasPlayers: ComputedRef<boolean>
  hasSoloPlayer: ComputedRef<boolean>
  soloPlayer: ComputedRef<Player | null>
  visiblePlayers: ComputedRef<Player[]>
  getPlayerById: (id: number) => Player | undefined
}

/**
 * ストアのアクション定義
 */
interface StoreActions {
  addPlayer: (videoId?: string) => Player
  removePlayer: (playerId: number) => boolean
  updatePlayerProperty: <K extends keyof Player>(
    playerId: number,
    property: K,
    value: Player[K]
  ) => boolean
  updatePlaybackPosition: (
    playerId: number,
    videoId: string,
    position: { time: number; savedAt: number; isPlaying: boolean }
  ) => boolean
  deletePlaybackPosition: (playerId: number, videoId: string) => boolean
  toggleSolo: (playerId: number) => void
  clearSolo: () => void
  setLoading: (loading: boolean) => void
  setError: (error: Error | null) => void
  resetStore: () => void
  setPlayerSize: (size: PlayerSize) => void
}

/**
 * グローバルストアインスタンス
 */
class GlobalStore {
  private state: UnwrapNestedRefs<StoreState>
  private watchers: Map<string, ((...args: unknown[]) => void)[]> = new Map()

  constructor() {
    this.state = reactive<StoreState>({
      players: [],
      soloPlayerId: null,
      isLoading: false,
      lastError: null,
      playerSize: 'NORMAL',
    })
  }

  /**
   * 状態の読み取り専用アクセス
   */
  getState(): Readonly<UnwrapNestedRefs<StoreState>> {
    return readonly(this.state) as Readonly<UnwrapNestedRefs<StoreState>>
  }

  /**
   * 内部stateへの直接アクセス（サービス用）
   */
  getInternalState(): UnwrapNestedRefs<StoreState> {
    return this.state
  }

  /**
   * プレイヤーを検索
   */
  private findPlayer(playerId: number): Player | undefined {
    return this.state.players.find(p => p.id === playerId)
  }

  /**
   * 次のIDを生成
   */
  private generateNextId(): number {
    return this.state.players.length > 0 ? Math.max(...this.state.players.map(p => p.id)) + 1 : 1
  }

  /**
   * ゲッターの取得
   */
  getGetters(): StoreGetters {
    return {
      playerCount: computed(() => this.state.players.length),
      hasPlayers: computed(() => this.state.players.length > 0),
      hasSoloPlayer: computed(() => this.state.soloPlayerId !== null),
      soloPlayer: computed(
        () => this.state.players.find(p => p.id === this.state.soloPlayerId) || null
      ),
      visiblePlayers: computed(() => {
        if (this.state.soloPlayerId === null) {
          return this.state.players
        }
        return this.state.players.filter(p => p.id === this.state.soloPlayerId)
      }),
      getPlayerById: (id: number) => this.state.players.find(p => p.id === id),
    }
  }

  /**
   * アクションの取得
   */
  getActions(): StoreActions {
    return {
      addPlayer: (videoId = '') => {
        const newId = this.generateNextId()
        const extractedVideoId = extractVideoId(videoId)

        const newPlayer: Player = {
          id: newId,
          defaultVideoId: extractedVideoId,
          currentVideoId: extractedVideoId || undefined, // 初期動画IDを設定（空の場合はundefined）
          videoUrl: videoId, // 元のURL/入力値を保持
          title: `プレーヤー #${newId}`,
          volume: 100,
          muted: false,
          looping: false,
          playbackPositions: {}, // 再生位置データを初期化
        }

        this.state.players.unshift(newPlayer)
        this.emit('player:added', newPlayer)
        return newPlayer
      },

      removePlayer: (playerId: number) => {
        const index = this.state.players.findIndex(p => p.id === playerId)
        if (index === -1) return false

        const [removed] = this.state.players.splice(index, 1)
        // 再生位置データはプレイヤーオブジェクト内にあるため自動的に削除される

        if (this.state.soloPlayerId === playerId) {
          this.state.soloPlayerId = null
        }

        this.emit('player:removed', removed)
        return true
      },

      updatePlayerProperty: <K extends keyof Player>(
        playerId: number,
        property: K,
        value: Player[K]
      ) => {
        const player = this.findPlayer(playerId)
        if (!player) return false
        player[property] = value
        this.emit('player:updated', { player, property, value })
        return true
      },

      updatePlaybackPosition: (
        playerId: number,
        videoId: string,
        position: { time: number; savedAt: number; isPlaying: boolean }
      ) => {
        const player = this.findPlayer(playerId)
        if (!player) return false

        // Vueのreactivityを確実にトリガーするため、新しいオブジェクトを作成
        player.playbackPositions = {
          ...(player.playbackPositions || {}),
          [videoId]: position,
        }

        this.emit('player:playbackPosition:updated', { playerId, videoId, position })
        return true
      },

      deletePlaybackPosition: (playerId: number, videoId: string) => {
        const player = this.findPlayer(playerId)
        if (!player || !player.playbackPositions) return false

        // Vueのreactivityを確実にトリガーするため、新しいオブジェクトを作成
        const { [videoId]: _, ...rest } = player.playbackPositions
        player.playbackPositions = rest

        this.emit('player:playbackPosition:deleted', { playerId, videoId })
        return true
      },

      toggleSolo: (playerId: number) => {
        if (this.state.soloPlayerId === playerId) {
          this.state.soloPlayerId = null
          this.emit('solo:cleared')
        } else {
          this.state.soloPlayerId = playerId
          this.emit('solo:set', playerId)
        }
      },

      clearSolo: () => {
        this.state.soloPlayerId = null
        this.emit('solo:cleared')
      },

      setLoading: (loading: boolean) => {
        this.state.isLoading = loading
      },

      setError: (error: Error | null) => {
        this.state.lastError = error
        if (error) {
          this.emit('error', error)
        }
      },

      resetStore: () => {
        this.state.players = []
        this.state.soloPlayerId = null
        this.state.isLoading = false
        this.state.lastError = null
        this.emit('store:reset')
      },

      setPlayerSize: (size: PlayerSize) => {
        this.state.playerSize = size
        this.emit('playerSize:changed', size)
      },
    }
  }

  /**
   * イベントの監視
   */
  on(event: string, callback: (...args: unknown[]) => void): () => void {
    if (!this.watchers.has(event)) {
      this.watchers.set(event, [])
    }
    const callbacks = this.watchers.get(event)
    if (callbacks) {
      callbacks.push(callback)
    }

    // アンサブスクライブ関数を返す
    return () => {
      const callbacks = this.watchers.get(event)
      if (callbacks) {
        const index = callbacks.indexOf(callback)
        if (index > -1) {
          callbacks.splice(index, 1)
        }
      }
    }
  }

  /**
   * イベントの発火
   */
  private emit(event: string, ...args: unknown[]): void {
    const callbacks = this.watchers.get(event)
    if (callbacks) {
      callbacks.forEach(callback => callback(...args))
    }
  }

  /**
   * 状態の変更を監視
   */
  watch<T>(
    getter: () => T,
    callback: (newValue: T, oldValue: T) => void,
    options?: { immediate?: boolean; deep?: boolean }
  ): () => void {
    // Vue's watch expects WatchCallback type which doesn't match our simplified callback
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return watch(getter, callback as any, options)
  }

  /**
   * 状態のスナップショットを取得
   */
  getSnapshot(): StoreState {
    return JSON.parse(JSON.stringify(this.state))
  }

  /**
   * 状態を復元
   */
  restoreSnapshot(snapshot: Partial<StoreState>): void {
    if (snapshot.players !== undefined) {
      this.state.players = snapshot.players as Player[]
    }
    if (snapshot.soloPlayerId !== undefined) {
      this.state.soloPlayerId = snapshot.soloPlayerId
    }
    if (snapshot.isLoading !== undefined) {
      this.state.isLoading = snapshot.isLoading
    }
    if (snapshot.lastError !== undefined) {
      this.state.lastError = snapshot.lastError
    }
    if (snapshot.playerSize !== undefined) {
      this.state.playerSize = snapshot.playerSize
    }
    this.emit('store:restored', snapshot)
  }
}

/**
 * グローバルストアインスタンス
 */
const globalStore = new GlobalStore()

/**
 * ストアを使用するComposable
 */
export function useStore() {
  const state = globalStore.getState()
  const getters = globalStore.getGetters()
  const actions = globalStore.getActions()

  return {
    // State (readonly)
    state,

    // Getters
    ...getters,

    // Actions
    ...actions,

    // Utilities
    on: globalStore.on.bind(globalStore),
    watch: globalStore.watch.bind(globalStore),
    getSnapshot: globalStore.getSnapshot.bind(globalStore),
    restoreSnapshot: globalStore.restoreSnapshot.bind(globalStore),
  }
}

/**
 * ストアのリセット（テスト用）
 */
export function resetStore(): void {
  globalStore.getActions().resetStore()
}

/**
 * 型定義のエクスポート
 */
export type { StoreState, StoreGetters, StoreActions }
