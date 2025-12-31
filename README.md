# YouTube Viewer

A Vue 3 + TypeScript application for managing multiple YouTube video players with advanced state management and playback position persistence.

## Features

- 🎬 **Multiple YouTube Players**: Manage and control multiple YouTube videos simultaneously
- 💾 **Playback Position Persistence**: Automatically saves and restores playback positions using LocalStorage
- 🎵 **Audio Controls**: Synchronized audio controls across all players
- 🎯 **Solo Mode**: Focus on a single player while muting others
- 📊 **Video Information**: View detailed video metadata via YouTube Data API v3
- 🎨 **Quality Management**: Adjust video quality for each player independently
- ⚡ **Optimized Performance**: Debounced operations and efficient state management

## Tech Stack

- **Framework**: Vue 3 with Composition API (`<script setup>`)
- **Language**: TypeScript (strict mode)
- **Build Tool**: Vite
- **State Management**: Custom Pinia-like lightweight store pattern
- **External API**: YouTube IFrame Player API & YouTube Data API v3
- **Code Quality**: ESLint + Prettier

## Project Structure

```
src/
├── assets/          # Static assets
├── components/      # Vue components
│   ├── PlayerControls.vue
│   ├── Toolbar.vue
│   ├── VideoInfoModal.vue
│   └── YouTubePlayer.vue
├── composables/     # Composition functions
│   ├── useAudioControls.ts
│   ├── useInterval.ts
│   ├── useLocalStorage.ts
│   ├── usePlayerAPI.ts
│   ├── usePlayerBusinessLogic.ts
│   ├── usePlayerControls.ts
│   ├── usePlayerState.ts
│   ├── useSoloMode.ts
│   ├── useYouTubeAPI.ts
│   └── useYouTubePlayer.ts
├── config/          # App configuration
├── constants/       # Constant definitions
│   ├── api.ts
│   ├── colors.ts
│   ├── events.ts
│   ├── layout.ts
│   ├── patterns.ts
│   ├── player.ts
│   ├── styles.ts
│   └── youtube.ts
├── directives/      # Vue directives
├── services/        # Service modules
│   ├── logger.ts
│   └── playbackPositionService.ts
├── stores/          # State management
│   └── useStore.ts
├── types/           # TypeScript type definitions
│   └── index.ts
└── utils/           # Utility functions
    ├── accessibility.ts
    ├── errorHandler.ts
    ├── performance.ts
    └── youtube.ts
```

## Getting Started

### Prerequisites

- Node.js (v18 or higher recommended)
- npm or yarn

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd youtube_viewer

# Install dependencies
npm install
```

### Development

```bash
# Start development server
npm run dev

# Type checking
npm run type-check

# Lint code
npm run lint

# Fix linting issues
npm run lint:fix

# Format code
npm run format

# Check formatting
npm run format:check
```

### Build

```bash
# Build for production
npm run build

# Preview production build
npm run preview
```

## Architecture

### State Management

The application uses a custom Pinia-like store pattern located in `src/stores/useStore.ts`:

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

Reusable logic is extracted into composables:

- **usePlayerState**: Player state management
- **usePlayerAPI**: YouTube IFrame API wrapper
- **usePlayerControls**: Player control logic
- **useLocalStorage**: LocalStorage abstraction
- **useYouTubeAPI**: YouTube Data API v3 integration
- **useSoloMode**: Solo mode management
- **useAudioControls**: Audio synchronization

### Type Safety

- Strict TypeScript mode enabled
- No `any` types - uses specific types or `unknown`
- Comprehensive type definitions in `src/types/index.ts`

## Key Components

### YouTubePlayer

The main player component that wraps the YouTube IFrame API.

### PlayerControls

Control panel for individual player actions (play, pause, volume, quality, etc.).

### Toolbar

Global controls and player management.

### VideoInfoModal

Displays detailed video metadata fetched from YouTube Data API.

## Configuration

### YouTube API Key

Set your YouTube Data API v3 key in `src/constants/api.ts`:

```typescript
export const YOUTUBE_API_KEY = 'YOUR_API_KEY_HERE'
```

## Code Quality Standards

- ✅ TypeScript strict mode
- ✅ ESLint with Vue and TypeScript rules
- ✅ Prettier for consistent formatting
- ✅ Composition API with `<script setup>`
- ✅ Single-responsibility components
- ✅ Proper error handling and logging

## Performance Optimizations

- Debounced save operations
- Lazy component loading
- Efficient DOM updates with `v-show`/`v-if`
- Reactive state with computed properties

## Browser Support

Modern browsers with ES6+ support:
- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)

## License

MIT

## Contributing

Contributions are welcome! Please ensure:
1. TypeScript type checking passes (`npm run type-check`)
2. No linting errors (`npm run lint`)
3. Code is formatted (`npm run format`)
4. Follow the project's coding standards outlined in `.github/copilot-instructions.md`
