/**
 * アクセシビリティ（a11y）ユーティリティ
 * WAI-ARIA準拠のアクセシビリティ機能
 */

import { onMounted, onUnmounted, ref, type Ref } from 'vue'

/**
 * フォーカストラップのComposable
 * モーダルなどでフォーカスを閉じ込める
 */
export function useFocusTrap(containerRef: Ref<HTMLElement | null>) {
  const firstFocusableElement = ref<HTMLElement | null>(null)
  const lastFocusableElement = ref<HTMLElement | null>(null)

  const getFocusableElements = (container: HTMLElement): HTMLElement[] => {
    const selector = [
      'a[href]',
      'button:not([disabled])',
      'textarea:not([disabled])',
      'input:not([disabled])',
      'select:not([disabled])',
      '[tabindex]:not([tabindex="-1"])',
    ].join(', ')

    return Array.from(container.querySelectorAll(selector))
  }

  const handleKeydown = (event: KeyboardEvent) => {
    if (event.key !== 'Tab' || !containerRef.value) return

    const focusableElements = getFocusableElements(containerRef.value)
    if (focusableElements.length === 0) return

    const firstElement = focusableElements[0]
    const lastElement = focusableElements[focusableElements.length - 1]

    if (!firstElement || !lastElement) return

    if (event.shiftKey) {
      // Shift + Tab
      if (document.activeElement === firstElement) {
        event.preventDefault()
        lastElement.focus()
      }
    } else {
      // Tab
      if (document.activeElement === lastElement) {
        event.preventDefault()
        firstElement.focus()
      }
    }
  }

  const activate = () => {
    if (!containerRef.value) return

    const focusableElements = getFocusableElements(containerRef.value)
    if (focusableElements.length > 0) {
      const firstElement = focusableElements[0]
      const lastElement = focusableElements[focusableElements.length - 1]

      if (firstElement) {
        firstFocusableElement.value = firstElement
        firstElement.focus()
      }

      if (lastElement) {
        lastFocusableElement.value = lastElement
      }
    }

    document.addEventListener('keydown', handleKeydown)
  }

  const deactivate = () => {
    document.removeEventListener('keydown', handleKeydown)
  }

  return {
    activate,
    deactivate,
    firstFocusableElement,
    lastFocusableElement,
  }
}

/**
 * キーボードナビゲーションのComposable
 */
export function useKeyboardNavigation(options: {
  onUp?: () => void
  onDown?: () => void
  onLeft?: () => void
  onRight?: () => void
  onEnter?: () => void
  onEscape?: () => void
  onSpace?: () => void
}) {
  const handleKeydown = (event: KeyboardEvent) => {
    switch (event.key) {
      case 'ArrowUp':
        event.preventDefault()
        options.onUp?.()
        break
      case 'ArrowDown':
        event.preventDefault()
        options.onDown?.()
        break
      case 'ArrowLeft':
        event.preventDefault()
        options.onLeft?.()
        break
      case 'ArrowRight':
        event.preventDefault()
        options.onRight?.()
        break
      case 'Enter':
        event.preventDefault()
        options.onEnter?.()
        break
      case 'Escape':
        event.preventDefault()
        options.onEscape?.()
        break
      case ' ':
        event.preventDefault()
        options.onSpace?.()
        break
    }
  }

  onMounted(() => {
    document.addEventListener('keydown', handleKeydown)
  })

  onUnmounted(() => {
    document.removeEventListener('keydown', handleKeydown)
  })

  return {
    handleKeydown,
  }
}

/**
 * ARIA属性を設定するヘルパー
 */
export function setAriaAttributes(
  element: HTMLElement,
  attributes: Record<string, string | boolean | number>
): void {
  Object.entries(attributes).forEach(([key, value]) => {
    const ariaKey = key.startsWith('aria-') ? key : `aria-${key}`
    element.setAttribute(ariaKey, String(value))
  })
}

/**
 * スクリーンリーダー用のライブリージョンを作成
 */
export function createLiveRegion(type: 'polite' | 'assertive' = 'polite'): HTMLElement {
  const region = document.createElement('div')
  region.setAttribute('role', 'status')
  region.setAttribute('aria-live', type)
  region.setAttribute('aria-atomic', 'true')
  region.style.cssText = `
    position: absolute;
    left: -10000px;
    width: 1px;
    height: 1px;
    overflow: hidden;
  `
  document.body.appendChild(region)
  return region
}

/**
 * スクリーンリーダーにメッセージを通知
 */
let liveRegion: HTMLElement | null = null

export function announceToScreenReader(
  message: string,
  type: 'polite' | 'assertive' = 'polite'
): void {
  if (!liveRegion) {
    liveRegion = createLiveRegion(type)
  }

  liveRegion.textContent = message

  // メッセージをクリア
  setTimeout(() => {
    if (liveRegion) {
      liveRegion.textContent = ''
    }
  }, 1000)
}

/**
 * フォーカス可能な要素かチェック
 */
export function isFocusable(element: HTMLElement): boolean {
  if (element.hasAttribute('disabled')) return false
  if (element.hasAttribute('tabindex') && element.getAttribute('tabindex') === '-1') return false

  const tagName = element.tagName.toLowerCase()
  const focusableTags = ['a', 'button', 'input', 'select', 'textarea']

  if (focusableTags.includes(tagName)) {
    return true
  }

  return element.hasAttribute('tabindex') && element.getAttribute('tabindex') !== '-1'
}

/**
 * スキップリンクを作成
 */
export function createSkipLink(targetId: string, text: string): HTMLElement {
  const skipLink = document.createElement('a')
  skipLink.href = `#${targetId}`
  skipLink.textContent = text
  skipLink.className = 'skip-link'
  skipLink.style.cssText = `
    position: absolute;
    top: -40px;
    left: 0;
    background: #000;
    color: #fff;
    padding: 8px;
    text-decoration: none;
    z-index: 10000;
  `

  skipLink.addEventListener('focus', () => {
    skipLink.style.top = '0'
  })

  skipLink.addEventListener('blur', () => {
    skipLink.style.top = '-40px'
  })

  return skipLink
}

/**
 * カラーコントラスト比を計算
 */
export function calculateContrastRatio(color1: string, color2: string): number {
  const getLuminance = (color: string): number => {
    // 簡易的な輝度計算（実際のWCAG計算はもっと複雑）
    const rgb = color.match(/\d+/g)?.map(Number) || [0, 0, 0]
    const [r = 0, g = 0, b = 0] = rgb.map(val => {
      const sRGB = val / 255
      return sRGB <= 0.03928 ? sRGB / 12.92 : Math.pow((sRGB + 0.055) / 1.055, 2.4)
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }

  const lum1 = getLuminance(color1)
  const lum2 = getLuminance(color2)

  const brightest = Math.max(lum1, lum2)
  const darkest = Math.min(lum1, lum2)

  return (brightest + 0.05) / (darkest + 0.05)
}

/**
 * WCAG準拠をチェック
 */
export function checkWCAGCompliance(
  contrastRatio: number,
  level: 'AA' | 'AAA' = 'AA'
): {
  normal: boolean
  large: boolean
} {
  const thresholds = {
    AA: { normal: 4.5, large: 3 },
    AAA: { normal: 7, large: 4.5 },
  }

  return {
    normal: contrastRatio >= thresholds[level].normal,
    large: contrastRatio >= thresholds[level].large,
  }
}

/**
 * アクセシブルなボタンを作成
 */
export function createAccessibleButton(options: {
  label: string
  onClick: () => void
  ariaLabel?: string
  disabled?: boolean
}): HTMLButtonElement {
  const button = document.createElement('button')
  button.textContent = options.label
  button.onclick = options.onClick

  if (options.ariaLabel) {
    button.setAttribute('aria-label', options.ariaLabel)
  }

  if (options.disabled) {
    button.disabled = true
    button.setAttribute('aria-disabled', 'true')
  }

  return button
}

/**
 * ローディング状態を通知
 */
export function announceLoadingState(isLoading: boolean, message?: string): void {
  const defaultMessage = isLoading ? '読み込み中...' : '読み込み完了'
  announceToScreenReader(message || defaultMessage, 'polite')
}

/**
 * エラー状態を通知
 */
export function announceError(message: string): void {
  announceToScreenReader(`エラー: ${message}`, 'assertive')
}

/**
 * 成功状態を通知
 */
export function announceSuccess(message: string): void {
  announceToScreenReader(`成功: ${message}`, 'polite')
}
