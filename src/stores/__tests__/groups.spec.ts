import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { server } from '@/mocks/node'
import { createHarness, db, useMockServer } from '@/__tests__/harness'

import { useGroupsStore } from '../groups'

useMockServer()

async function signedInStore() {
  const harness = createHarness()
  await harness.signIn()
  return useGroupsStore(harness.pinia)
}

describe('Gruppen-Store', () => {
  it('lädt die eigenen Gruppen', async () => {
    const groups = await signedInStore()

    await groups.loadGroups()

    expect(groups.loaded).toBe(true)
    expect(groups.groups.map((group) => group.name)).toEqual(['Filmclub Lichtenberg'])
  })

  it('merkt sich Ladefehler', async () => {
    server.use(http.get('*/api/groups', () => HttpResponse.error()))
    const groups = await signedInStore()

    await groups.loadGroups()

    expect(groups.error).not.toBeNull()
  })

  it('gründet eine Gruppe und tritt per Code bei', async () => {
    const groups = await signedInStore()

    const created = await groups.create('Sonntagskino')
    db.groups[0]?.members.splice(0, 1)
    const joined = await groups.join('k7mx-2pqa')

    expect(created.myRole).toBe('ADMIN')
    expect(joined.myRole).toBe('MEMBER')
    expect(groups.groups).toHaveLength(2)
  })

  it('öffnet eine Gruppe mit ihren Filmen und ändert den Wertungsmodus', async () => {
    const groups = await signedInStore()

    await groups.open(3)
    await groups.updateScoringMode('GROUP_MOVIES')

    expect(groups.isAdmin).toBe(true)
    expect(groups.currentMovies).toHaveLength(1)
    expect(groups.current?.scoringMode).toBe('GROUP_MOVIES')
  })

  it('zeigt einen Fehler für fremde Gruppen', async () => {
    const groups = await signedInStore()

    await groups.open(999)

    expect(groups.current).toBeNull()
    expect(groups.currentError).not.toBeNull()
  })

  it('fügt Filme hinzu und nimmt sie wieder heraus', async () => {
    const groups = await signedInStore()
    await groups.open(3)

    await groups.addMovie(157336)
    expect(groups.currentMovies.map((entry) => entry.tmdbId)).toEqual([157336, 129])

    await groups.removeMovie(129)
    expect(groups.currentMovies.map((entry) => entry.tmdbId)).toEqual([157336])
  })

  it('entfernt Mitglieder und verlässt die Gruppe', async () => {
    const groups = await signedInStore()
    await groups.loadGroups()
    await groups.open(3)

    await groups.removeMember(2, false)
    expect(groups.current?.members).toHaveLength(1)

    await groups.removeMember(1, true)
    expect(groups.current).toBeNull()
    expect(groups.groups).toHaveLength(0)
  })

  it('tut ohne geöffnete Gruppe nichts und setzt sich zurück', async () => {
    const groups = await signedInStore()

    await groups.updateScoringMode('ALL_MOVIES')
    await groups.removeMember(1, true)
    await groups.addMovie(1)
    await groups.removeMovie(1)
    await groups.loadGroups()
    groups.reset()

    expect(groups.groups).toEqual([])
    expect(groups.loaded).toBe(false)
  })
})
