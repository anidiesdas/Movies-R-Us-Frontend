import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'

import { describeElement, selectorOf, textOf } from '../describe'

afterEach(() => {
  document.body.innerHTML = ''
})

function query(selector: string): Element {
  const element = document.querySelector(selector)
  if (!element) {
    throw new Error(`${selector} fehlt`)
  }
  return element
}

describe('describeElement', () => {
  it('findet das Element über seinen Pfad wieder', () => {
    document.body.innerHTML = `
      <ul class="list"><li><b>Eins</b></li><li><b>Zwei</b></li></ul>
      <p class="hint">A</p><p class="hint">B</p>`
    for (const element of document.querySelectorAll('b, p, ul')) {
      expect(document.querySelectorAll(selectorOf(element))).toHaveLength(1)
      expect(document.querySelector(selectorOf(element))).toBe(element)
    }
    expect(selectorOf(query('li:last-child b'))).toBe('.list > li:nth-of-type(2) > b')
  })

  it('nennt Komponente, Text und Seite', () => {
    const TicketCard = defineComponent({
      name: 'TicketCard',
      render: () => h('article', [h('button', { class: 'ticket__buy' }, '  Karte \n kaufen ')]),
    })
    mount(TicketCard, { attachTo: document.body })
    const target = describeElement(query('.ticket__buy'), '/list')
    expect(target).toMatchObject({
      label: 'TicketCard › Karte kaufen',
      components: expect.arrayContaining(['TicketCard']),
      selector: '.ticket__buy',
      tag: 'button',
      route: '/list',
    })
  })

  it('kürzt lange Texte und nutzt Alternativtexte', () => {
    document.body.innerHTML = `<p>${'x'.repeat(300)}</p><img alt="Poster" />`
    expect(textOf(query('p'))).toHaveLength(120)
    expect(textOf(query('img'))).toBe('Poster')
  })
})
