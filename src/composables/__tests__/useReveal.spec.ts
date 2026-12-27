import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, withDirectives } from 'vue'

import { MAX_STAGGER_STEPS, REVEAL_THRESHOLD, useReveal } from '../useReveal'

/** Nachgebauter IntersectionObserver: der Test entscheidet, was ins Bild kommt */
class FakeObserver {
  static last: FakeObserver | null = null
  readonly observed = new Set<Element>()
  disconnected = false

  constructor(
    readonly callback: IntersectionObserverCallback,
    readonly options: IntersectionObserverInit,
  ) {
    FakeObserver.last = this
  }

  observe(element: Element): void {
    this.observed.add(element)
  }

  unobserve(element: Element): void {
    this.observed.delete(element)
  }

  disconnect(): void {
    this.disconnected = true
    this.observed.clear()
  }

  /** Meldet die Elemente als sichtbar, in dieser Reihenfolge */
  enter(elements: Element[]): void {
    const entries = elements.map(
      (target) => ({ target, isIntersecting: true }) as unknown as IntersectionObserverEntry,
    )
    this.callback(entries, this as unknown as IntersectionObserver)
  }
}

function setReducedMotion(reduce: boolean): void {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({ matches: reduce && query.includes('reduce'), media: query })),
  )
}

function mountList(count: number) {
  const List = defineComponent({
    setup() {
      const { vReveal } = useReveal()
      return () =>
        h(
          'ul',
          Array.from({ length: count }, (_, index) =>
            withDirectives(h('li', `Film ${String(index + 1)}`), [[vReveal]]),
          ),
        )
    },
  })
  return mount(List, { attachTo: document.body })
}

describe('useReveal', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    FakeObserver.last = null
  })

  it('lässt ohne IntersectionObserver alles sofort sichtbar', () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    setReducedMotion(false)

    const wrapper = mountList(3)

    for (const item of wrapper.findAll('li')) {
      expect(item.classes()).not.toContain('reveal--pending')
    }
    wrapper.unmount()
  })

  it('lässt bei weniger Bewegung alles sofort sichtbar', () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver)
    setReducedMotion(true)

    const wrapper = mountList(3)

    expect(FakeObserver.last).toBeNull()
    for (const item of wrapper.findAll('li')) {
      expect(item.classes()).not.toContain('reveal--pending')
    }
    wrapper.unmount()
  })

  it('blendet Elemente ein, sobald 15 % davon im Bild sind', () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver)
    setReducedMotion(false)
    const wrapper = mountList(2)
    const [first, second] = wrapper.findAll('li').map((item) => item.element)
    const observer = FakeObserver.last

    expect(observer?.options.threshold).toBe(REVEAL_THRESHOLD)
    expect(first?.classList).toContain('reveal--pending')

    observer?.enter([first as Element])

    expect(first?.classList).toContain('reveal--shown')
    expect(first?.classList).not.toContain('reveal--pending')
    expect(second?.classList).toContain('reveal--pending')
    // Jedes Element erscheint nur einmal
    expect(observer?.observed.has(first as Element)).toBe(false)
    wrapper.unmount()
  })

  it('staffelt gleichzeitig sichtbare Elemente, höchstens acht Schritte', () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver)
    setReducedMotion(false)
    const wrapper = mountList(12)
    const items = wrapper.findAll('li').map((item) => item.element as HTMLElement)

    FakeObserver.last?.enter(items)

    const steps = items.map((item) => item.style.getPropertyValue('--reveal-step'))
    expect(steps).toEqual(['0', '1', '2', '3', '4', '5', '6', '7', '8', '8', '8', '8'])
    expect(MAX_STAGGER_STEPS).toBe(8)
    wrapper.unmount()
  })

  it('beginnt die Staffelung bei jedem neuen Schwung von vorn', () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver)
    setReducedMotion(false)
    const wrapper = mountList(4)
    const items = wrapper.findAll('li').map((item) => item.element as HTMLElement)

    FakeObserver.last?.enter(items.slice(0, 2))
    FakeObserver.last?.enter(items.slice(2))

    expect(items[2]?.style.getPropertyValue('--reveal-step')).toBe('0')
    expect(items[3]?.style.getPropertyValue('--reveal-step')).toBe('1')
    wrapper.unmount()
  })

  it('beendet die Beobachtung mit der Komponente', () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver)
    setReducedMotion(false)
    const wrapper = mountList(2)
    const observer = FakeObserver.last

    wrapper.unmount()

    expect(observer?.disconnected).toBe(true)
  })
})
