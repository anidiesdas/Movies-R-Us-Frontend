import { afterEach, describe, expect, it, vi } from 'vitest'
import type { VueWrapper } from '@vue/test-utils'

import type { Badge, Cosmetic } from '@/api/types'
import { de } from '@/i18n/de'
import { createHarness, useMockServer } from '@/__tests__/harness'

import { useAvatarStore } from '@/stores/avatar'

import BadgeTile from '../BadgeTile.vue'

useMockServer()

let wrapper: VueWrapper

const BADGE: Badge = {
  key: 'MOVIES_10',
  category: 'MOVIES',
  type: 'MOVIES_WATCHED',
  nameDe: 'Kleine Tüte Popcorn',
  nameEn: 'Small popcorn',
  earned: false,
  earnedAt: null,
  progress: 7,
  goal: 10,
  detail: null,
  available: true,
  rewards: ['headwear_beanie'],
  hidden: false,
  descriptionDe: '10 Filme gesehen',
  descriptionEn: '10 movies watched',
  imageUrl: null,
  pinPosition: null,
  xp: 25,
}

const BEANIE: Cosmetic = {
  key: 'headwear_beanie',
  category: 'HEADWEAR',
  rarity: 'RARE',
  unlockType: 'MILESTONE',
  milestone: null,
  unlocked: false,
  nameDe: 'Mütze',
  nameEn: 'Beanie',
  imageUrl: null,
  blocksHairBack: false,
  hair: null,
  placement: { height: 0, size: 100, spacing: 0 },
}

async function openBadge(badge: Badge, cosmetics: Cosmetic[] = [BEANIE]) {
  const harness = createHarness()
  wrapper = harness.mount(BadgeTile, { badge })
  useAvatarStore().cosmetics = cosmetics
  await wrapper.trigger('mouseenter')
  await wrapper.vm.$nextTick()
}

function mount() {
  wrapper = createHarness().mount(BadgeTile, { badge: null })
  return { button: wrapper.get('button'), tooltip: wrapper.get('[role="tooltip"]') }
}

const display = () => (wrapper.get('[role="tooltip"]').element as HTMLElement).style.display

afterEach(() => {
  wrapper.unmount()
  vi.restoreAllMocks()
})

describe('BadgeTile', () => {
  it('zeigt den Tooltip beim Zeigen und blendet ihn danach wieder aus', async () => {
    const { button, tooltip } = mount()
    expect(display()).toBe('none')
    expect(button.attributes('aria-describedby')).toBe(tooltip.attributes('id'))
    expect(tooltip.text()).toBe(de.badges.secretHint)

    await wrapper.trigger('mouseenter')
    expect(display()).toBe('')
    await wrapper.trigger('mouseleave')
    expect(display()).toBe('none')
  })

  it('öffnet per Tastatur und schließt mit Escape', async () => {
    const { button } = mount()

    await button.trigger('focus')
    expect(display()).toBe('')
    await button.trigger('keydown', { key: 'a' })
    expect(display()).toBe('')
    await button.trigger('keydown', { key: 'Escape' })
    expect(display()).toBe('none')
  })

  it('öffnet beim Antippen und schließt beim Tippen daneben', async () => {
    const { button } = mount()

    await button.trigger('click')
    await button.trigger('pointerdown')
    expect(display()).toBe('')
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await wrapper.vm.$nextTick()
    expect(display()).toBe('none')
  })

  it('schiebt den Tooltip am Rand zurück in den Bildschirm', async () => {
    const { tooltip } = mount()
    vi.spyOn(tooltip.element, 'getBoundingClientRect').mockReturnValue(new DOMRect(-40, 0, 240, 80))

    await wrapper.trigger('mouseenter')
    await wrapper.vm.$nextTick()

    expect((tooltip.element as HTMLElement).style.getPropertyValue('--badge-tile-shift')).toBe(
      '48px',
    )
  })

  it('zeigt vor dem Freischalten, welches Teil es gibt, und danach „Freigeschaltet“', async () => {
    await openBadge(BADGE)
    expect(wrapper.classes()).toContain('badge-tile--open')
    const rewards = wrapper.get('.badge-tile__rewards')
    expect(rewards.text()).toContain(de.badges.rewards)
    // Der Name ist nur für Screenreader da
    expect(rewards.get('.visually-hidden').text()).toBe('Mütze')
    expect(rewards.find('[data-layer="HEADWEAR"]').exists()).toBe(true)

    await wrapper.setProps({
      badge: { ...BADGE, earned: true, earnedAt: '2026-12-17T10:00:00Z', progress: 10 },
    })
    expect(wrapper.classes()).toContain('badge-tile--earned')
    expect(rewards.text()).toContain(de.badges.rewardsUnlocked)
  })

  it('zeichnet die Teile erst beim Öffnen', async () => {
    await openBadge(BADGE)
    await wrapper.trigger('mouseleave')
    expect(wrapper.find('[data-layer="HEADWEAR"]').exists()).toBe(false)
  })

  it('zeigt nichts, wenn die Teile nicht geladen sind oder es keine Belohnung gibt', async () => {
    await openBadge(BADGE, [])
    expect(wrapper.find('.badge-tile__rewards').exists()).toBe(false)

    useAvatarStore().cosmetics = [BEANIE]
    await wrapper.setProps({ badge: { ...BADGE, rewards: [] } })
    expect(wrapper.find('.badge-tile__rewards').exists()).toBe(false)
  })
})
