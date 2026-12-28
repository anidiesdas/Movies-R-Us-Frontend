import { onScopeDispose, readonly, ref, type Ref } from 'vue'

/** Ob eine Media Query gerade zutrifft; ohne `matchMedia` immer `false` */
export function useMediaQuery(query: string): Readonly<Ref<boolean>> {
  const matches = ref(false)
  if (typeof window.matchMedia === 'function') {
    const list = window.matchMedia(query)
    const update = (): void => {
      matches.value = list.matches
    }
    update()
    list.addEventListener('change', update)
    onScopeDispose(() => {
      list.removeEventListener('change', update)
    })
  }
  return readonly(matches)
}
