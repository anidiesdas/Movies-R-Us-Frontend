import type { FeedbackTarget } from './protocol'

const MAX_TEXT = 120
const MAX_COMPONENTS = 5

/** Ausschnitt der Vue-Instanz am Element; vorhanden, weil der Build `prodDevtools` einschaltet */
interface ComponentInstance {
  type: { name?: string; __name?: string; __file?: string }
  parent: ComponentInstance | null
}

/** Komponenten von Bibliotheken und die Wurzel sagen nichts über die Stelle aus */
const IGNORED_COMPONENTS = new Set(['App', 'RouterView', 'RouterLink', 'Transition'])

const STYLE_PROPERTIES = [
  'font-size',
  'font-weight',
  'line-height',
  'color',
  'background-color',
  'padding',
  'margin',
  'gap',
  'border-radius',
]

function instanceOf(element: Element): ComponentInstance | null {
  for (let current: Element | null = element; current; current = current.parentElement) {
    const instance = (current as { __vueParentComponent?: ComponentInstance }).__vueParentComponent
    if (instance) {
      return instance
    }
  }
  return null
}

/** Komponenten um das Element, von innen nach außen */
function componentsOf(element: Element): { names: string[]; file: string | null } {
  const names: string[] = []
  let file: string | null = null
  for (let instance = instanceOf(element); instance; instance = instance.parent) {
    const name = instance.type.__name ?? instance.type.name
    if (name && !IGNORED_COMPONENTS.has(name) && names.length < MAX_COMPONENTS) {
      names.push(name)
      file ??= instance.type.__file?.split('/').pop() ?? null
    }
  }
  return { names, file }
}

function step(element: Element): string {
  const tag = element.localName
  const siblings = [...(element.parentElement?.children ?? [])].filter(
    (sibling) => sibling.localName === tag,
  )
  return siblings.length > 1 ? `${tag}:nth-of-type(${String(siblings.indexOf(element) + 1)})` : tag
}

/**
 * Eindeutiger CSS-Pfad. Er beginnt beim nächsten Element, dessen BEM-Klasse es auf der Seite nur
 * einmal gibt; so bleibt er kurz und übersteht kleine Umbauten der Seite.
 */
export function selectorOf(element: Element): string {
  const steps: string[] = []
  for (let current: Element | null = element; current; current = current.parentElement) {
    const unique = [...current.classList]
      .map((name) => `.${CSS.escape(name)}`)
      .find((selector) => document.querySelectorAll(selector).length === 1)
    if (unique) {
      return [unique, ...steps].join(' > ')
    }
    if (current === document.body) {
      return ['body', ...steps].join(' > ')
    }
    steps.unshift(step(current))
  }
  return steps.join(' > ')
}

export function textOf(element: Element): string {
  const own =
    element.getAttribute('aria-label') ??
    element.getAttribute('alt') ??
    element.getAttribute('placeholder') ??
    element.textContent
  const text = own.replace(/\s+/g, ' ').trim()
  return text.length > MAX_TEXT ? `${text.slice(0, MAX_TEXT - 1)}…` : text
}

/** Kurzer Name: Komponente und Text, sonst Klasse oder Tag */
export function labelOf(components: string[], element: Element): string {
  const text = textOf(element)
  const spot = text.length > 0 && text.length <= 40 ? text : (element.classList[0] ?? '')
  return [components[0], spot || element.localName].filter(Boolean).join(' › ')
}

export function describeElement(element: Element, route: string): FeedbackTarget {
  const { names, file } = componentsOf(element)
  const box = element.getBoundingClientRect()
  const computed = getComputedStyle(element)
  return {
    label: labelOf(names, element),
    components: names,
    file,
    selector: selectorOf(element),
    tag: element.localName,
    classes: [...element.classList],
    text: textOf(element),
    rect: {
      x: Math.round(box.x),
      y: Math.round(box.y),
      width: Math.round(box.width),
      height: Math.round(box.height),
    },
    styles: Object.fromEntries(
      STYLE_PROPERTIES.map((name) => [name, computed.getPropertyValue(name)]),
    ),
    route,
    viewport: { width: window.innerWidth, height: window.innerHeight },
    theme: document.documentElement.dataset.theme ?? 'light',
    locale: document.documentElement.lang,
  }
}
