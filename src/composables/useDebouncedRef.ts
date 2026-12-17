import { customRef, onScopeDispose, type Ref } from 'vue'

/**
 * Ein Ref, dessen Änderungen erst nach einer Pause beim Tippen sichtbar werden, z. B. für die Suche.
 *
 * @param initial  Startwert
 * @param delayMs  Wartezeit in Millisekunden
 */
export function useDebouncedRef<T>(initial: T, delayMs = 300): Ref<T> {
  let value = initial
  let timer: ReturnType<typeof setTimeout> | undefined

  onScopeDispose(() => {
    clearTimeout(timer)
  })

  return customRef<T>((track, trigger) => ({
    get() {
      track()
      return value
    },
    set(next) {
      clearTimeout(timer)
      timer = setTimeout(() => {
        value = next
        trigger()
      }, delayMs)
    },
  }))
}
