<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import YouTubePlayer from './components/YouTubePlayer.vue'
import PlayerControls from './components/PlayerControls.vue'
import Toolbar from './components/Toolbar.vue'
import VideoInfoModal from './components/VideoInfoModal.vue'
import { useAppStorage } from './composables/useLocalStorage'
import { useStore } from './stores/useStore'
import { setStoreInstance, cleanupExpiredPositions } from './services/playbackPositionService'
import { COLORS } from './constants/colors'
import { PLAYER_SIZES } from './constants/layout'
import type { Player, VideoInfo } from './types'
import { debounce } from './utils/performance'
import { error as logError, info as logInfo } from './services/logger'
import { openChatInNewWindow } from './utils/youtube'

interface StorageSnapshot {
  players?: Player[]
  soloPlayerId?: number | null
}

const newVideoUrl = ref('')

const { STORAGE_KEYS, cleanup } = useAppStorage()
const store = useStore()

// eslint-disable-next-line @typescript-eslint/no-explicit-any
setStoreInstance(store as any)

const currentPlayerSize = computed(() => PLAYER_SIZES[store.state.playerSize])

const activePlayerId = ref<number | null>(null)
const activePlayerRef = ref<InstanceType<typeof YouTubePlayer> | null>(null)
const playerRefs = new Map<number, InstanceType<typeof YouTubePlayer>>()
const showGlobalControls = ref(false)
const isClosingControls = ref(false)

const activePlayer = computed(() => {
  if (activePlayerId.value === null) return null
  return store.state.players.find(p => p.id === activePlayerId.value)
})

const setActivePlayer = (playerId: number, playerRef: InstanceType<typeof YouTubePlayer>) => {
  isClosingControls.value = false
  activePlayerId.value = playerId
  activePlayerRef.value = playerRef
  showGlobalControls.value = true
}

const closeControls = () => {
  isClosingControls.value = true
  setTimeout(() => {
    showGlobalControls.value = false
    activePlayerId.value = null
    activePlayerRef.value = null
    isClosingControls.value = false
  }, 200)
}

const isDebugMode = computed(() => {
  const urlParams = new URLSearchParams(window.location.search)
  const debug = urlParams.get('debug')
  return debug === 'true' || debug === '1'
})

const modalShow = ref(false)
const modalTitle = ref('')
const modalVideoInfo = ref<VideoInfo | undefined>(undefined)
const modalDescription = ref('')

interface ShowVideoInfoPayload {
  title: string
  videoInfo: VideoInfo
  description: string
}

const handleShowVideoInfo = (...args: unknown[]) => {
  const payload = args[0] as ShowVideoInfoPayload
  modalTitle.value = payload.title
  modalVideoInfo.value = payload.videoInfo
  modalDescription.value = payload.description
  modalShow.value = true
}

const handleCloseModal = () => {
  modalShow.value = false
}

const handleOpenChat = () => {
  if (activePlayerRef.value?.currentVideoId) {
    openChatInNewWindow(activePlayerRef.value.currentVideoId)
  }
}

const playAllPlayers = () => {
  playerRefs.forEach(playerRef => {
    if (playerRef && typeof playerRef.play === 'function') {
      playerRef.play()
    }
  })
  logInfo(`Started playback for ${playerRefs.size} players`)
}

const setPlayerRef = (playerId: number) => {
  return (el: unknown) => {
    if (el) {
      const playerRef = el as InstanceType<typeof YouTubePlayer>
      playerRefs.set(playerId, playerRef)
      if (playerId === activePlayerId.value) {
        activePlayerRef.value = playerRef
      }
    } else {
      playerRefs.delete(playerId)
    }
  }
}

const handleDebugRoute = (path: string): boolean => {
  if (path === '/storage/show') {
    const storageData: Record<string, unknown> = {}
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key) {
        try {
          storageData[key] = JSON.parse(localStorage.getItem(key) || '')
        } catch {
          storageData[key] = localStorage.getItem(key)
        }
      }
    }
    alert(`LocalStorage Contents:\n${JSON.stringify(storageData, null, 2)}`)
    return true
  }

  if (path === '/storage/clear') {
    const confirmed = confirm('LocalStorageの全データを削除しますか？\nこの操作は取り消せません。')
    if (confirmed) {
      localStorage.clear()
      alert('LocalStorageをクリアしました。')
      window.location.href = '/'
    } else {
      window.location.href = '/'
    }
    return true
  }

  return false
}

onMounted(() => {
  const path = window.location.pathname

  if (handleDebugRoute(path)) {
    return
  }

  try {
    const snapshot: StorageSnapshot = {}

    try {
      const storedPlayers = localStorage.getItem(STORAGE_KEYS.PLAYERS)
      if (storedPlayers) {
        snapshot.players = JSON.parse(storedPlayers)
        if (snapshot.players) {
          logInfo(`Restored ${snapshot.players.length} players from localStorage`)
        }
      }
    } catch (error) {
      logError('[App] Failed to restore players:', error)
    }

    try {
      const storedSoloId = localStorage.getItem(STORAGE_KEYS.SOLO_PLAYER_ID)
      if (storedSoloId) {
        snapshot.soloPlayerId = JSON.parse(storedSoloId)
        logInfo(`Restored solo player ID: ${snapshot.soloPlayerId}`)
      }
    } catch (error) {
      logError('[App] Failed to restore solo player ID:', error)
    }

    if (Object.keys(snapshot).length > 0) {
      store.restoreSnapshot(snapshot)
      logInfo('State snapshot restored successfully')
    }

    try {
      const storedSize = localStorage.getItem(STORAGE_KEYS.PLAYER_SIZE)
      if (storedSize) {
        const size = JSON.parse(storedSize)
        store.setPlayerSize(size)
        logInfo(`Restored player size: ${size}`)
      }
    } catch (error) {
      logError('[App] Failed to restore player size:', error)
    }
  } catch (error) {
    logError('[App] Failed to restore state from localStorage:', error)
  } finally {
    try {
      const deletedCount = cleanupExpiredPositions()
      if (deletedCount > 0) {
        logInfo(`Cleaned up ${deletedCount} expired playback positions`)
      }
      cleanup()
    } catch (error) {
      logError('[App] Failed to cleanup expired positions:', error)
    }
  }
})

const debouncedSavePlayers = debounce((newPlayers: Player[]) => {
  localStorage.setItem(STORAGE_KEYS.PLAYERS, JSON.stringify(newPlayers))
}, 500)

const debouncedSaveSoloId = debounce((newSoloId: number | null) => {
  localStorage.setItem(STORAGE_KEYS.SOLO_PLAYER_ID, JSON.stringify(newSoloId))
}, 500)

watch(() => store.state.players, debouncedSavePlayers, { deep: true })
watch(() => store.state.soloPlayerId, debouncedSaveSoloId)
watch(
  () => store.state.playerSize,
  newSize => {
    localStorage.setItem(STORAGE_KEYS.PLAYER_SIZE, JSON.stringify(newSize))
  }
)

const addPlayer = () => {
  store.addPlayer(newVideoUrl.value)
  newVideoUrl.value = ''
}
</script>

<template>
  <div class="app">
    <Toolbar v-model:video-url="newVideoUrl" @add="addPlayer" @play-all="playAllPlayers" />

    <div class="players-container">
      <YouTubePlayer
        v-for="player in store.state.players"
        :key="player.id"
        :ref="setPlayerRef(player.id)"
        :player-index="player.id"
        :default-video-id="
          player.currentVideoId && player.currentVideoId !== ''
            ? player.currentVideoId
            : player.defaultVideoId
        "
        :video-url="player.videoUrl"
        :is-solo="store.state.soloPlayerId === player.id"
        :solo-active="store.state.soloPlayerId !== null"
        :initial-volume="player.volume || 100"
        :initial-muted="player.muted || false"
        :initial-looping="player.looping || false"
        :is-active="activePlayerId === player.id"
        @update:title="_title => store.updatePlayerProperty(player.id, 'title', _title as string)"
        @update:volume="
          _volume => store.updatePlayerProperty(player.id, 'volume', _volume as number)
        "
        @update:muted="_muted => store.updatePlayerProperty(player.id, 'muted', _muted as boolean)"
        @update:looping="
          _looping => store.updatePlayerProperty(player.id, 'looping', _looping as boolean)
        "
        @update:current-video-id="
          _videoId => store.updatePlayerProperty(player.id, 'currentVideoId', _videoId as string)
        "
        @remove="store.removePlayer(player.id)"
        @toggle-solo="store.toggleSolo(player.id)"
        @show-video-info="handleShowVideoInfo"
        @show-controls="
          _playerRef => setActivePlayer(player.id, _playerRef as InstanceType<typeof YouTubePlayer>)
        "
        @close-controls="closeControls"
      />
    </div>

    <!-- グローバルコントロール -->
    <PlayerControls
      v-if="showGlobalControls && activePlayer && activePlayerRef"
      v-model:video-id="activePlayerRef.videoId"
      :is-muted="activePlayerRef.isMuted"
      :volume="activePlayerRef.volume"
      :is-solo="store.state.soloPlayerId === activePlayerId"
      :is-looping="activePlayerRef.isLooping"
      :has-video="!!activePlayerRef.currentVideoId"
      :player-state="activePlayerRef.playerState"
      :player-index="activePlayer.id"
      :is-closing="isClosingControls"
      @update:volume="
        _v => {
          if (activePlayerRef) {
            activePlayerRef.volume = Number(_v)
            activePlayerRef.changeVolume()
          }
        }
      "
      @load="activePlayerRef?.loadVideo()"
      @play="activePlayerRef?.play()"
      @pause="activePlayerRef?.pause()"
      @stop="activePlayerRef?.stop()"
      @seek-to-live="activePlayerRef?.seekToLive()"
      @toggle-mute="activePlayerRef?.toggleMute()"
      @toggle-loop="activePlayerRef?.toggleLoop()"
      @toggle-solo="store.toggleSolo(activePlayerId!)"
      @open-chat-window="handleOpenChat"
      @close="closeControls"
    />

    <!-- グローバルモーダル -->
    <VideoInfoModal
      :show="modalShow"
      :title="modalTitle"
      :video-info="modalVideoInfo"
      :description="modalDescription"
      @close="handleCloseModal"
    />
  </div>
</template>

<style scoped>
.app {
  width: 100%;
  padding: 0;
}

.app::before {
  content: '';
  position: fixed;
  left: 50%;
  top: 0;
  bottom: 0;
  width: 1px;
  background: v-bind('COLORS.DANGER_TRANSPARENT');
  z-index: 9999;
  pointer-events: none;
  display: v-bind('isDebugMode ? "block" : "none"');
}

.players-container {
  display: grid;
  grid-template-columns: repeat(auto-fill, v-bind('currentPlayerSize.width + "px"'));
  gap: 20px;
  margin-top: 100px;
  margin-bottom: 120px;
  padding: 0 20px;
  justify-content: center;
}

@media (max-width: 1400px) {
  .players-container {
    grid-template-columns: repeat(auto-fill, v-bind('currentPlayerSize.width + "px"'));
  }
}

@media (max-width: 768px) {
  .players-container {
    grid-template-columns: v-bind('currentPlayerSize.width + "px"');
    padding: 0 10px;
  }
}

@media (max-width: 768px) {
  header h1 {
    font-size: 1.8em;
  }
}
</style>
