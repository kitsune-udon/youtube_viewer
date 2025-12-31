/**
 * イベント名定数
 * コンポーネント間で使用されるイベント名を一元管理
 */

export const EVENTS = {
  // プレイヤーイベント
  PLAYER_READY: 'player-ready',

  // 更新イベント
  UPDATE_TITLE: 'update:title',
  UPDATE_VOLUME: 'update:volume',
  UPDATE_MUTED: 'update:muted',
  UPDATE_LOOPING: 'update:looping',
  UPDATE_VIDEO_ID: 'update:videoId',
  UPDATE_CURRENT_VIDEO_ID: 'update:current-video-id',

  // アクションイベント
  LOAD: 'load',
  PLAY: 'play',
  PAUSE: 'pause',
  STOP: 'stop',
  REMOVE: 'remove',
  ADD: 'add',

  // トグルイベント
  TOGGLE_MUTE: 'toggle-mute',
  TOGGLE_LOOP: 'toggle-loop',
  TOGGLE_SOLO: 'toggle-solo',
  TOGGLE_CHAT: 'toggle-chat',

  // その他のイベント
  OPEN_CHAT_WINDOW: 'open-chat-window',
  SHOW_CONTROLS: 'show-controls',
  CLOSE: 'close',
}
