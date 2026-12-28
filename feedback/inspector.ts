import './inspector.css'

import type { Router } from 'vue-router'

import { describeElement } from './describe'
import type { AppMessage, FeedbackPin, ShellMessage, ThemeName } from './protocol'

/** Wie oft die Nadeln ihren Elementen folgen (Bilder laden nach, Listen wachsen) */
const FOLLOW_INTERVAL_MS = 250
/** Bis zu dieser Bewegung zählt eine Berührung als Tippen, sonst als Scrollen */
const TAP_TOLERANCE_PX = 8
/** So lange wartet die Vorschau nach dem Seitenwechsel auf das gesuchte Element */
const FIND_TIMEOUT_MS = 3000

function make(className: string, parent: Element): HTMLElement {
  const element = document.createElement('div')
  element.className = className
  parent.append(element)
  return element
}

function find(selector: string): Element | null {
  try {
    return document.querySelector(selector)
  } catch {
    return null
  }
}

/** Ausgeblendete Elemente (z. B. die Tab-Leiste am Desktop) haben keine Fläche */
function findVisible(selector: string): Element | null {
  const element = find(selector)
  return element && element.getClientRects().length > 0 ? element : null
}

/**
 * Kommentar-Modus in der Vorschau: Er umrahmt das Element unter dem Zeiger wie der Inspektor des
 * Browsers, fängt den Klick ab und meldet das Element an die Hülle. Die App selbst weiß davon nichts.
 */
export function startInspector(router: Router, setTheme: (theme: ThemeName) => void): void {
  const overlay = document.createElement('div')
  overlay.className = 'feedback-overlay'
  overlay.popover = 'manual'
  document.body.append(overlay)
  const box = make('feedback-overlay__box', overlay)
  const name = make('feedback-overlay__name', overlay)
  const pinLayer = make('feedback-overlay__pins', overlay)

  let picking = false
  let current: Element | null = null
  let locked = false
  let pins: FeedbackPin[] = []
  let pressed: { x: number; y: number } | null = null

  const route = () => router.currentRoute.value.fullPath

  function send(message: AppMessage): void {
    // Hülle und Vorschau können je nach Umgebung verschiedene (auch leere) Herkunft haben
    window.parent.postMessage(message, '*')
  }

  /** Neu öffnen, damit die Ebene über später geöffneten Dialogen liegt */
  function raise(): void {
    if (overlay.matches(':popover-open')) {
      overlay.hidePopover()
    }
    overlay.showPopover()
  }

  function drawBox(): void {
    if (!current?.isConnected) {
      current = null
    }
    box.hidden = name.hidden = current === null
    if (!current) {
      return
    }
    const area = current.getBoundingClientRect()
    box.classList.toggle('feedback-overlay__box--locked', locked)
    box.style.setProperty('left', `${String(area.left)}px`)
    box.style.setProperty('top', `${String(area.top)}px`)
    box.style.setProperty('width', `${String(area.width)}px`)
    box.style.setProperty('height', `${String(area.height)}px`)
    const above = area.top > 28
    name.style.setProperty('left', `${String(Math.max(0, area.left))}px`)
    name.style.setProperty('top', `${String(above ? area.top - 26 : Math.max(0, area.top) + 4)}px`)
  }

  function drawPins(): void {
    const visible = pins.filter((pin) => pin.route === route())
    while (pinLayer.children.length < visible.length) {
      make('feedback-overlay__pin', pinLayer)
    }
    const stacked = new Map<Element, number>()
    ;[...pinLayer.children].forEach((child, index) => {
      const marker = child as HTMLElement
      const pin = visible[index]
      const target = pin ? find(pin.selector) : null
      marker.hidden = !target
      if (!pin || !target) {
        return
      }
      const position = stacked.get(target) ?? 0
      stacked.set(target, position + 1)
      const area = target.getBoundingClientRect()
      // In der verkleinerten Vorschau sind die Nadeln entsprechend größer gezeichnet
      const zoom = Number(overlay.style.getPropertyValue('--feedback-zoom')) || 1
      const left = Math.min(area.right - 14, window.innerWidth - 32 * zoom) - position * 24 * zoom
      marker.dataset.id = pin.id
      marker.className = `feedback-overlay__pin${pin.light ? ` feedback-overlay__pin--${pin.light}` : ''}`
      marker.textContent = String(pin.number)
      marker.style.setProperty('left', `${String(Math.max(2, left))}px`)
      marker.style.setProperty('top', `${String(area.top - 14)}px`)
    })
  }

  function draw(): void {
    drawBox()
    drawPins()
  }

  function mark(element: Element | null): void {
    current = element
    if (element) {
      name.textContent = describeElement(element, route()).label
    }
    drawBox()
  }

  function setPicking(on: boolean): void {
    picking = on
    locked = false
    mark(null)
    document.documentElement.classList.toggle('feedback-picking', on)
    raise()
  }

  function pick(element: Element): void {
    locked = true
    mark(element)
    send({ type: 'picked', target: describeElement(element, route()) })
  }

  /** Element unter dem Zeiger, ohne Seite und eigene Ebene */
  function elementAt(x: number, y: number): Element | null {
    const element = document.elementFromPoint(x, y)
    const ignored = !element || element === document.documentElement || element === document.body
    return ignored || overlay.contains(element) ? null : element
  }

  async function open(target: string, selector?: string): Promise<void> {
    if (target !== route()) {
      await router.push(target)
    }
    if (!selector) {
      return
    }
    const start = performance.now()
    let element = findVisible(selector)
    while (!element && performance.now() - start < FIND_TIMEOUT_MS) {
      await new Promise((resolve) => setTimeout(resolve, 100))
      element = findVisible(selector)
    }
    send({ type: 'found', ok: element !== null })
    if (element) {
      element.scrollIntoView({ block: 'center' })
      locked = true
      mark(element)
    }
  }

  const isPin = (event: Event) =>
    event.target instanceof HTMLElement && event.target.dataset.id !== undefined

  /** Im Kommentar-Modus darf kein Klick bei der App ankommen */
  function swallow(event: Event): void {
    if (isPin(event)) {
      event.stopPropagation()
      if (event.type === 'click') {
        send({ type: 'pin', id: (event.target as HTMLElement).dataset.id ?? '' })
      }
    } else if (picking) {
      event.preventDefault()
      event.stopPropagation()
    }
  }

  for (const type of ['click', 'dblclick', 'mousedown', 'mouseup', 'submit']) {
    window.addEventListener(type, swallow, true)
  }
  window.addEventListener(
    'pointerdown',
    (event) => {
      pressed = isPin(event) ? null : { x: event.clientX, y: event.clientY }
      if (picking) {
        event.stopPropagation()
      }
    },
    true,
  )
  window.addEventListener(
    'pointerup',
    (event) => {
      const tapped =
        pressed !== null &&
        Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) < TAP_TOLERANCE_PX
      pressed = null
      if (!picking) {
        return
      }
      event.stopPropagation()
      const element = tapped ? elementAt(event.clientX, event.clientY) : null
      if (element) {
        pick(element)
      }
    },
    true,
  )
  window.addEventListener('pointermove', (event) => {
    if (picking && !locked && event.pointerType !== 'touch') {
      const element = elementAt(event.clientX, event.clientY)
      if (element !== current) {
        mark(element)
      }
    }
  })
  window.addEventListener(
    'keydown',
    (event) => {
      if (event.altKey && event.code === 'KeyK') {
        event.preventDefault()
        send({ type: 'mode', on: !picking })
      } else if (picking && event.key === 'Escape') {
        event.stopPropagation()
        send({ type: 'mode', on: false })
      }
    },
    true,
  )

  window.addEventListener('message', (event: MessageEvent<ShellMessage>) => {
    if (event.source !== window.parent) {
      return
    }
    const message = event.data
    switch (message.type) {
      case 'mode':
        setPicking(message.on)
        break
      case 'pins':
        pins = message.pins
        drawPins()
        break
      case 'open':
        void open(message.route, message.selector)
        break
      case 'theme':
        setTheme(message.theme)
        break
      case 'zoom':
        overlay.style.setProperty('--feedback-zoom', String(message.factor))
        break
      case 'widen':
        if (current?.parentElement && current.parentElement !== document.body) {
          pick(current.parentElement)
        }
        break
      case 'clear':
        locked = false
        mark(null)
        break
    }
  })

  router.afterEach(() => {
    locked = false
    mark(null)
    send({ type: 'route', route: route() })
  })
  window.addEventListener('scroll', draw, { capture: true, passive: true })
  window.addEventListener('resize', draw)
  window.setInterval(draw, FOLLOW_INTERVAL_MS)

  raise()
  const theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
  send({ type: 'ready', route: route(), theme })
}
