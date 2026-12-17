import { describe, expect, it } from 'vitest'

import { loadConfig } from '../config'

describe('loadConfig', () => {
  it('nutzt /api ohne Mocks als Standard', () => {
    expect(loadConfig({} as ImportMetaEnv)).toEqual({ apiBaseUrl: '/api', useMocks: false })
  })

  it('übernimmt Basis-URL und Mock-Schalter aus der Umgebung', () => {
    const env = { VITE_API_BASE_URL: 'https://api.example.org', VITE_USE_MOCKS: 'true' }

    expect(loadConfig(env as unknown as ImportMetaEnv)).toEqual({
      apiBaseUrl: 'https://api.example.org',
      useMocks: true,
    })
  })
})
