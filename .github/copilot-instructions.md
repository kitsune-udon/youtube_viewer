# GitHub Copilot Instructions - YouTube Viewer

## Project Overview
This is a Vue 3 + TypeScript + Vite application for managing multiple YouTube video players with advanced state management and playback position persistence.

## Tech Stack
- **Framework**: Vue 3 with Composition API (`<script setup>`)
- **Language**: TypeScript (strict mode)
- **Build Tool**: Vite
- **State Management**: Custom Pinia-like lightweight store pattern
- **External API**: YouTube IFrame Player API

## Architecture Patterns

### Component Structure
- Use `<script setup>` syntax for all Vue components
- Keep components focused and single-responsibility
- Extract complex logic into composables (`src/composables/`)
- Use props and emits for component communication

### State Management
- **Store Location**: `src/stores/useStore.ts`
- Use custom Pinia-like pattern with reactive state, getters (computed), and actions
- Store instance is singleton - access via `useStore()` composable
- Store structure:
  ```typescript
  interface StoreState {
    players: Player[]
    soloPlayerId: number | null
    isLoading: boolean
    lastError: Error | null
    playerSize: PlayerSize
  }
  ```

### Composables Pattern
- Place all composables in `src/composables/`
- Naming convention: `use[Feature].ts` (e.g., `usePlayerState.ts`)
- Return object with methods and refs/computed values
- Composables should be reusable and testable
- Key composables:
  - `usePlayerState`: Player state management
  - `usePlayerAPI`: YouTube IFrame API wrapper
  - `usePlayerControls`: Player control logic
  - `useLocalStorage`: LocalStorage abstraction
  - `useYouTubeAPI`: YouTube Data API v3

### Type Safety
- **Strict TypeScript**: All code must be type-safe
- **No `any` types**: Use specific types, `unknown`, or `Record<string, unknown>`
- **Type definitions**: Located in `src/types/index.ts`
- Key interfaces:
  - `Player`: Player instance state
  - `YTPlayer`: YouTube IFrame Player API wrapper
  - `VideoInfo`: Video metadata
  - `PlaybackPosition`: Saved playback position

### Services Pattern
- Place services in `src/services/`
- Services are utility modules with specific responsibilities:
  - `logger.ts`: Logging utilities
  - `playbackPositionService.ts`: Playback position persistence

### Constants Organization
- Place all constants in `src/constants/` directory
- Organize by domain:
  - `player.ts`: Player defaults and state codes
  - `layout.ts`: Layout sizes and breakpoints
  - `colors.ts`: Color definitions
  - `api.ts`: API endpoints and keys
  - `events.ts`: Event names
- Use `as const` for literal types when needed

### Error Handling
- Use `src/utils/errorHandler.ts` for centralized error handling
- Log errors via `src/services/logger.ts`
- Store errors in `store.state.lastError`
- Provide user-friendly error messages

## Coding Standards

### TypeScript
- Enable strict mode in `tsconfig.json`
- Use type inference where possible
- Define explicit return types for functions
- Use union types over enums when appropriate
- Prefer `interface` over `type` for object shapes

### Vue Components
```vue
<script setup lang="ts">
// Imports first
import { ref, computed, onMounted } from 'vue'
import type { SomeType } from '@/types'

// Props and emits
interface Props {
  playerId: number
  videoId?: string
}
const props = defineProps<Props>()

const emit = defineEmits<{
  ready: [playerId: number]
  error: [error: Error]
}>()

// Composables
const store = useStore()

// State
const isReady = ref(false)

// Computed
const playerTitle = computed(() => {
  // logic
})

// Methods
const handleReady = () => {
  emit('ready', props.playerId)
}

// Lifecycle
onMounted(() => {
  // initialization
})
</script>

<template>
  <!-- Template code -->
</template>

<style scoped>
/* Component-specific styles */
</style>
```

### Naming Conventions
- **Components**: PascalCase (e.g., `YouTubePlayer.vue`)
- **Composables**: camelCase with `use` prefix (e.g., `usePlayerState`)
- **Constants**: UPPER_SNAKE_CASE (e.g., `PLAYER_DEFAULTS`)
- **Types/Interfaces**: PascalCase (e.g., `Player`, `VideoInfo`)
- **Variables/Functions**: camelCase (e.g., `playerCount`, `updateTitle`)

### File Organization
```
src/
├── assets/          # Static assets
├── components/      # Vue components
├── composables/     # Composition functions
├── config/          # App configuration
├── constants/       # Constant definitions
├── directives/      # Vue directives
├── services/        # Service modules
├── stores/          # State management
├── types/           # TypeScript types
└── utils/           # Utility functions
```

## YouTube IFrame API Usage

### Player Initialization
- Use `window.YT.Player` constructor
- Check API availability before usage: `typeof window.YT !== 'undefined'`
- Handle `onReady`, `onStateChange`, and `onError` events

### Quality Management
- **API Method**: `player.setPlaybackQuality(quality)`
- **Important**: Quality changes only work when video is playing/paused/buffering
- Check player state before setting quality: `player.getPlayerState()`
- Get available qualities: `player.getAvailableQualityLevels()`
- Quality levels: `hd2160`, `hd1440`, `hd1080`, `hd720`, `large`, `medium`, `small`, `tiny`

### Playback Position
- Save position on state change and before navigation
- Restore position in `onReady` after player is fully initialized
- Use debouncing for frequent save operations

## Common Patterns

### State Updates
```typescript
// Update player property
store.updatePlayerProperty(playerId, 'volume', 50)

// Update playback position
store.updatePlaybackPosition(playerId, videoId, {
  time: currentTime,
  savedAt: Date.now(),
  isPlaying: isPlaying
})
```

### LocalStorage Operations
```typescript
const { loadSnapshot, saveSnapshot } = useAppStorage()

// Save state
saveSnapshot('players', store.state.players)

// Load state
const snapshot = loadSnapshot('players')
```

### Debouncing
```typescript
import { debounce } from '@/utils/performance'

const debouncedSave = debounce(() => {
  saveToLocalStorage()
}, 500)
```

## Performance Considerations
- Use `v-show` for frequently toggled elements
- Use `v-if` for rarely changed elements
- Debounce expensive operations (saving, API calls)
- Lazy load components when possible
- Use `readonly()` for read-only reactive objects

## Code Quality
- Remove all debug code, console.logs, and Japanese comments
- Split functions longer than 50 lines into smaller functions
- Use descriptive variable and function names
- Add JSDoc comments for public APIs
- Keep cognitive complexity low

### Code Verification Workflow
After making code changes, **always** perform the following checks in order:

1. **Type Checking**: Run `get_errors` tool to check for TypeScript errors
   - Fix all type errors before proceeding
   - Ensure strict type safety is maintained

2. **Linting**: Run `npm run lint` to check for code quality issues
   - Address all errors (warnings can be addressed later)
   - Follow project's ESLint rules

3. **Formatting**: Run `npm run format` to auto-format code with Prettier
   - Ensures consistent code style across the project
   - Use `npm run format:check` to verify formatting without changes

**Note**: This project uses TypeScript (`vue-tsc`), ESLint, and Prettier. Always verify changes with all three tools after edits.

## Testing Approach
- Write unit tests for utilities and services
- Test composables in isolation
- Mock external dependencies (YouTube API, LocalStorage)
- Use TypeScript for type checking instead of runtime validation

## Don't Do This
- ❌ Use `any` type
- ❌ Mutate props directly
- ❌ Access DOM directly (use refs instead)
- ❌ Mix Options API and Composition API
- ❌ Create tight coupling between components
- ❌ Leave console.log statements
- ❌ Use inline styles (use scoped CSS or CSS modules)

## Do This
- ✅ Use TypeScript strict mode
- ✅ Extract reusable logic to composables
- ✅ Use semantic HTML
- ✅ Handle loading and error states
- ✅ Validate user input
- ✅ Clean up resources in `onUnmounted`
- ✅ Use proper accessibility attributes
- ✅ Follow Vue 3 best practices
