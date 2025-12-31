<template>
  <div class="toolbar" role="banner" aria-label="ツールバー">
    <div class="toolbar-content">
      <!-- Left: Add Player Section -->
      <div class="add-player-section">
        <label for="video-url-input" class="visually-hidden">YouTube URLまたはVideo ID</label>
        <input
          id="video-url-input"
          v-focus
          :value="videoUrl"
          placeholder="YouTube URLまたはVideo IDを入力..."
          class="add-video-input"
          aria-label="YouTube URLまたはVideo IDを入力"
          @input="handleInput"
          @keyup.enter="handleAdd"
        />
        <button class="add-btn" aria-label="プレイヤーを追加" @click="handleAdd">
          <i class="mdi mdi-plus-circle" aria-hidden="true"></i>
        </button>
        <button
          class="paste-btn"
          aria-label="クリップボードから追加"
          title="クリップボードから追加"
          @click="handlePasteFromClipboard"
        >
          <i class="mdi mdi-content-paste" aria-hidden="true"></i>
        </button>
      </div>

      <!-- Center/Right: Control Section -->
      <div class="control-section">
        <button
          v-if="hasPlayers"
          class="play-all-btn"
          aria-label="全てのプレイヤーを再生"
          title="全てのプレイヤーを再生"
          @click="handlePlayAll"
        >
          <i class="mdi mdi-play-circle" aria-hidden="true"></i>
          <span>全て再生</span>
        </button>

        <div class="size-selector-section">
          <label for="player-size-select" class="size-label">サイズ:</label>
          <select
            id="player-size-select"
            :value="playerSize"
            class="size-select"
            aria-label="プレイヤーサイズを選択"
            @change="handleSizeChange"
          >
            <option v-for="(config, key) in PLAYER_SIZES" :key="key" :value="key">
              {{ config.label }}
            </option>
          </select>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { COLORS } from '../constants/colors'
import { PLAYER_SIZES, type PlayerSize } from '../constants/layout'
import { BUTTON_STYLES } from '../constants/styles'
import { useStore } from '../stores/useStore'

const store = useStore()
const playerSize = computed(() => store.state.playerSize)
const hasPlayers = computed(() => store.state.players.length > 0)

defineProps<{
  videoUrl: string
}>()

const emit = defineEmits<{
  'update:videoUrl': [value: string]
  add: []
  'play-all': []
}>()

const handleInput = (event: Event) => {
  const value = (event.target as HTMLInputElement).value
  emit('update:videoUrl', value)
}

const handleAdd = () => {
  emit('add')
}

const handlePlayAll = () => {
  emit('play-all')
}

const handlePasteFromClipboard = async () => {
  try {
    const text = await navigator.clipboard.readText()
    if (text.trim()) {
      emit('update:videoUrl', text.trim())
      setTimeout(() => {
        emit('add')
      }, 100)
    }
  } catch {
    // Clipboard access failed
  }
}

const handleSizeChange = (event: Event) => {
  const size = (event.target as HTMLSelectElement).value as PlayerSize
  store.setPlayerSize(size)
}
</script>

<style scoped>
.toolbar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 100;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 15px 30px;
  background: linear-gradient(
    135deg,
    v-bind('COLORS.BG_PRIMARY') 0%,
    v-bind('COLORS.BG_SECONDARY') 100%
  );
  box-shadow: 0 2px 12px v-bind('COLORS.SHADOW');
  border-bottom: 2px solid v-bind('COLORS.BORDER_PRIMARY');
}

.toolbar-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  width: 100%;
  max-width: 1400px;
}

.add-player-section {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 0 1 auto;
}

.control-section {
  display: flex;
  align-items: center;
  gap: 16px;
  flex: 0 0 auto;
  margin-left: auto;
}

.size-selector-section {
  display: flex;
  align-items: center;
  gap: 10px;
}

.size-label {
  font-size: 14px;
  font-weight: 600;
  color: v-bind('COLORS.TEXT_PRIMARY');
  white-space: nowrap;
}

.size-select {
  padding: 10px 15px;
  border: 2px solid v-bind('COLORS.BORDER_PRIMARY');
  border-radius: 6px;
  background: v-bind('COLORS.BG_SECONDARY');
  color: v-bind('COLORS.TEXT_PRIMARY');
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
}

.size-select:focus {
  outline: none;
  border-color: v-bind('COLORS.PRIMARY');
  box-shadow: 0 0 0 3px v-bind('COLORS.PRIMARY_TRANSPARENT');
}

.size-select:hover {
  border-color: v-bind('COLORS.PRIMARY');
}

.add-video-input {
  flex: 1;
  min-width: 250px;
  padding: 10px 15px;
  border: 2px solid v-bind('COLORS.BORDER_PRIMARY');
  border-radius: 6px;
  background: v-bind('COLORS.BG_SECONDARY');
  color: v-bind('COLORS.TEXT_PRIMARY');
  font-size: 14px;
  transition: all 0.3s ease;
}

.add-video-input:focus {
  outline: none;
  border-color: v-bind('COLORS.PRIMARY');
  box-shadow: 0 0 0 3px v-bind('COLORS.PRIMARY_TRANSPARENT');
}

.add-btn {
  padding: 10px 20px;
  border: 2px solid v-bind('COLORS.PRIMARY');
  border-radius: 6px;
  background: v-bind('COLORS.PRIMARY');
  color: white;
  cursor: pointer;
  font-size: 16px;
  font-weight: bold;
  transition: all 0.3s ease;
  white-space: nowrap;
  display: flex;
  align-items: center;
  gap: 8px;
}

.add-btn:hover {
  background: v-bind('COLORS.PRIMARY_HOVER');
  border-color: v-bind('COLORS.PRIMARY_HOVER');
  box-shadow:
    v-bind('BUTTON_STYLES.ACTIVE_SHADOW') v-bind('COLORS.PRIMARY'),
    v-bind('BUTTON_STYLES.ACTIVE_SHADOW_SECONDARY') v-bind('COLORS.PRIMARY_TRANSPARENT');
}

.add-btn:active {
  transform: v-bind('BUTTON_STYLES.ACTIVE_TRANSFORM');
}

.paste-btn {
  padding: 10px 20px;
  border: 2px solid v-bind('COLORS.SECONDARY');
  border-radius: 6px;
  background: v-bind('COLORS.SECONDARY');
  color: white;
  cursor: pointer;
  font-size: 16px;
  font-weight: bold;
  transition: all 0.3s ease;
  white-space: nowrap;
  display: flex;
  align-items: center;
  gap: 8px;
}

.paste-btn:hover {
  background: v-bind('COLORS.SECONDARY_HOVER');
  border-color: v-bind('COLORS.SECONDARY_HOVER');
  box-shadow:
    v-bind('BUTTON_STYLES.ACTIVE_SHADOW') v-bind('COLORS.SECONDARY'),
    v-bind('BUTTON_STYLES.ACTIVE_SHADOW_SECONDARY') v-bind('COLORS.SECONDARY_TRANSPARENT');
  transform: scale(1.05);
}

.paste-btn:active {
  transform: scale(0.95);
}

.play-all-btn {
  padding: 10px 20px;
  border: none;
  border-radius: 8px;
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  color: white;
  cursor: pointer;
  font-size: 14px;
  font-weight: 600;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  white-space: nowrap;
  display: flex;
  align-items: center;
  gap: 8px;
  box-shadow:
    0 4px 6px rgba(245, 87, 108, 0.25),
    0 2px 4px rgba(245, 87, 108, 0.15);
}

.play-all-btn i {
  font-size: 18px;
}

.play-all-btn:hover {
  transform: translateY(-2px);
  box-shadow:
    0 8px 12px rgba(245, 87, 108, 0.35),
    0 4px 8px rgba(245, 87, 108, 0.25);
}

.play-all-btn:active {
  transform: translateY(0);
  box-shadow:
    0 2px 4px rgba(245, 87, 108, 0.2),
    0 1px 2px rgba(245, 87, 108, 0.15);
}

/* Responsive Design */
@media (max-width: 1024px) {
  .toolbar-content {
    gap: 15px;
  }

  .add-video-input {
    min-width: 200px;
  }

  .control-section {
    gap: 12px;
  }
}

@media (max-width: 768px) {
  .toolbar {
    padding: 12px 20px;
  }

  .toolbar-content {
    flex-direction: column;
    gap: 12px;
  }

  .add-player-section {
    width: 100%;
  }

  .add-video-input {
    min-width: 0;
    flex: 1;
  }

  .control-section {
    width: 100%;
    justify-content: space-between;
    margin-left: 0;
  }

  .play-all-btn span {
    display: none;
  }

  .play-all-btn {
    padding: 10px 16px;
  }
}

@media (max-width: 480px) {
  .add-player-section {
    flex-wrap: wrap;
  }

  .add-video-input {
    width: 100%;
    min-width: 100%;
  }

  .size-label {
    display: none;
  }
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
</style>
