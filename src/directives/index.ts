/**
 * カスタムVueディレクティブ
 * 再利用可能なDOM操作とイベントハンドリング
 */

import type { Directive, DirectiveBinding } from 'vue'
import { debug, warn as logWarn } from '../services/logger'

/**
 * クリック外を検出するディレクティブ
 * v-click-outside="handler"
 */
export const vClickOutside: Directive = {
  mounted(el: HTMLElement, binding: DirectiveBinding) {
    const handler = (event: MouseEvent) => {
      if (!el.contains(event.target as Node) && binding.value) {
        binding.value(event)
      }
    }

    // ハンドラーを要素に保存（アンマウント時に削除するため）
    const elWithHandler = el as HTMLElement & { _clickOutsideHandler?: (event: MouseEvent) => void }
    elWithHandler._clickOutsideHandler = handler

    // 少し遅延させてマウント時のクリックイベントを無視
    setTimeout(() => {
      document.addEventListener('click', handler)
    }, 0)
  },

  unmounted(el: HTMLElement) {
    const elWithHandler = el as HTMLElement & { _clickOutsideHandler?: (event: MouseEvent) => void }
    const handler = elWithHandler._clickOutsideHandler
    if (handler) {
      document.removeEventListener('click', handler)
      delete elWithHandler._clickOutsideHandler
    }
  },
}

/**
 * フォーカス管理ディレクティブ
 * v-focus
 */
export const vFocus: Directive = {
  mounted(el: HTMLElement) {
    el.focus()
  },
}

/**
 * 遅延フォーカスディレクティブ
 * v-focus-delay="200"
 */
export const vFocusDelay: Directive = {
  mounted(el: HTMLElement, binding: DirectiveBinding) {
    const delay = binding.value || 100
    setTimeout(() => {
      el.focus()
    }, delay)
  },
}

/**
 * ツールチップディレクティブ
 * v-tooltip="'説明文'"
 */
export const vTooltip: Directive = {
  mounted(el: HTMLElement, binding: DirectiveBinding) {
    // title属性は設定しない（カスタムツールチップのみ使用）
    if (binding.value) {
      el.setAttribute('data-tooltip', binding.value)
    }

    // カスタムツールチップ要素を作成
    const tooltip = document.createElement('div')
    tooltip.className = 'custom-tooltip'
    tooltip.textContent = binding.value || ''
    tooltip.style.cssText = `
      position: absolute;
      background: rgba(0, 0, 0, 0.9);
      color: white;
      padding: 8px 12px;
      border-radius: 4px;
      font-size: 12px;
      white-space: nowrap;
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.2s;
      z-index: 10000;
    `

    const showTooltip = () => {
      // 現在の値を取得（動的に変わる可能性があるため）
      const currentValue = el.getAttribute('data-tooltip')
      if (!currentValue) return // 値が空の場合は表示しない

      tooltip.textContent = currentValue
      document.body.appendChild(tooltip)

      const rect = el.getBoundingClientRect()
      tooltip.style.left = `${rect.left + rect.width / 2 - tooltip.offsetWidth / 2}px`
      tooltip.style.top = `${rect.top - tooltip.offsetHeight - 8}px`

      setTimeout(() => {
        tooltip.style.opacity = '1'
      }, 10)
    }

    const hideTooltip = () => {
      tooltip.style.opacity = '0'
      setTimeout(() => {
        if (tooltip.parentNode) {
          document.body.removeChild(tooltip)
        }
      }, 200)
    }

    el.addEventListener('mouseenter', showTooltip)
    el.addEventListener('mouseleave', hideTooltip)
    const elWithHandlers = el as HTMLElement & {
      _tooltipHandlers?: {
        showTooltip: () => void
        hideTooltip: () => void
        tooltip: HTMLDivElement
      }
    }
    elWithHandlers._tooltipHandlers = { showTooltip, hideTooltip, tooltip }
  },

  unmounted(el: HTMLElement) {
    const elWithHandlers = el as HTMLElement & {
      _tooltipHandlers?: {
        showTooltip: () => void
        hideTooltip: () => void
        tooltip: HTMLDivElement
      }
    }
    const handlers = elWithHandlers._tooltipHandlers
    if (handlers) {
      el.removeEventListener('mouseenter', handlers.showTooltip)
      el.removeEventListener('mouseleave', handlers.hideTooltip)
      if (handlers.tooltip.parentNode) {
        document.body.removeChild(handlers.tooltip)
      }
      delete elWithHandlers._tooltipHandlers
    }
  },

  updated(el: HTMLElement, binding: DirectiveBinding) {
    if (binding.value !== binding.oldValue) {
      if (binding.value) {
        el.setAttribute('data-tooltip', binding.value)
      } else {
        el.removeAttribute('data-tooltip')
      }
    }
  },
}

/**
 * Intersection Observer ディレクティブ
 * v-intersect="{ handler, options }"
 */
export const vIntersect: Directive = {
  mounted(el: HTMLElement, binding: DirectiveBinding) {
    const { handler, options = {} } = binding.value || {}

    if (!handler) {
      logWarn('v-intersect requires a handler function')
      return
    }

    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        handler(entry.isIntersecting, entry)
      })
    }, options)

    observer.observe(el)
    const elWithObserver = el as HTMLElement & { _intersectionObserver?: IntersectionObserver }
    elWithObserver._intersectionObserver = observer
  },

  unmounted(el: HTMLElement) {
    const elWithObserver = el as HTMLElement & { _intersectionObserver?: IntersectionObserver }
    if (elWithObserver._intersectionObserver) {
      elWithObserver._intersectionObserver.disconnect()
      delete elWithObserver._intersectionObserver
    }
  },
}

/**
 * 長押しディレクティブ
 * v-long-press="handler"
 */
export const vLongPress: Directive = {
  mounted(el: HTMLElement, binding: DirectiveBinding) {
    if (!binding.value) return

    let pressTimer: NodeJS.Timeout | null = null
    const duration = 500 // 長押しの閾値（ミリ秒）

    const startPress = () => {
      pressTimer = setTimeout(() => {
        binding.value()
      }, duration)
    }

    const cancelPress = () => {
      if (pressTimer) {
        clearTimeout(pressTimer)
        pressTimer = null
      }
    }

    el.addEventListener('mousedown', startPress)
    el.addEventListener('mouseup', cancelPress)
    el.addEventListener('mouseleave', cancelPress)
    el.addEventListener('touchstart', startPress)
    el.addEventListener('touchend', cancelPress)
    el.addEventListener('touchcancel', cancelPress)
    const elWithHandlers = el as HTMLElement & {
      _longPressHandlers?: {
        startPress: (e: Event) => void
        cancelPress: () => void
        pressTimer: NodeJS.Timeout | null
      }
    }
    elWithHandlers._longPressHandlers = { startPress, cancelPress, pressTimer }
  },

  unmounted(el: HTMLElement) {
    const elWithHandlers = el as HTMLElement & {
      _longPressHandlers?: {
        startPress: (e: Event) => void
        cancelPress: () => void
        pressTimer: NodeJS.Timeout | null
      }
    }
    const handlers = elWithHandlers._longPressHandlers
    if (handlers) {
      if (handlers.pressTimer) {
        clearTimeout(handlers.pressTimer)
      }
      el.removeEventListener('mousedown', handlers.startPress)
      el.removeEventListener('mouseup', handlers.cancelPress)
      el.removeEventListener('mouseleave', handlers.cancelPress)
      el.removeEventListener('touchstart', handlers.startPress)
      el.removeEventListener('touchend', handlers.cancelPress)
      el.removeEventListener('touchcancel', handlers.cancelPress)
      delete elWithHandlers._longPressHandlers
    }
  },
}

/**
 * リサイズ監視ディレクティブ
 * v-resize="handler"
 */
export const vResize: Directive = {
  mounted(el: HTMLElement, binding: DirectiveBinding) {
    if (!binding.value) return

    const observer = new ResizeObserver(entries => {
      entries.forEach(entry => {
        binding.value({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
          entry,
        })
      })
    })

    observer.observe(el)
    const elWithObserver = el as HTMLElement & { _resizeObserver?: ResizeObserver }
    elWithObserver._resizeObserver = observer
  },

  unmounted(el: HTMLElement) {
    const elWithObserver = el as HTMLElement & { _resizeObserver?: ResizeObserver }
    const observer = elWithObserver._resizeObserver
    if (observer) {
      observer.disconnect()
      delete elWithObserver._resizeObserver
    }
  },
}

/**
 * アニメーションディレクティブ
 * v-animate="'fade-in'"
 */
export const vAnimate: Directive = {
  mounted(el: HTMLElement, binding: DirectiveBinding) {
    const animation = binding.value || 'fade-in'
    el.classList.add('animate', `animate-${animation}`)
  },

  updated(el: HTMLElement, binding: DirectiveBinding) {
    if (binding.value !== binding.oldValue) {
      if (binding.oldValue) {
        el.classList.remove(`animate-${binding.oldValue}`)
      }
      if (binding.value) {
        el.classList.add(`animate-${binding.value}`)
      }
    }
  },
}

/**
 * レイジーロードディレクティブ
 * v-lazy="imageUrl"
 */
export const vLazy: Directive = {
  mounted(el: HTMLElement, binding: DirectiveBinding) {
    const imageUrl = binding.value
    if (!imageUrl) return

    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          if (el.tagName === 'IMG') {
            ;(el as HTMLImageElement).src = imageUrl
          } else {
            el.style.backgroundImage = `url(${imageUrl})`
          }
          observer.disconnect()
        }
      })
    })

    observer.observe(el)
    const elWithObserver = el as HTMLElement & { _lazyObserver?: IntersectionObserver }
    elWithObserver._lazyObserver = observer
  },

  unmounted(el: HTMLElement) {
    const elWithObserver = el as HTMLElement & { _lazyObserver?: IntersectionObserver }
    if (elWithObserver._lazyObserver) {
      elWithObserver._lazyObserver.disconnect()
      delete elWithObserver._lazyObserver
    }
  },
}

/**
 * 全ディレクティブをVueアプリに登録
 */
export function registerDirectives(app: { directive: (name: string, directive: unknown) => void }) {
  app.directive('click-outside', vClickOutside)
  app.directive('focus', vFocus)
  app.directive('focus-delay', vFocusDelay)
  app.directive('tooltip', vTooltip)
  app.directive('intersect', vIntersect)
  app.directive('long-press', vLongPress)
  app.directive('resize', vResize)
  app.directive('animate', vAnimate)
  app.directive('lazy', vLazy)

  debug('Custom directives registered')
}
