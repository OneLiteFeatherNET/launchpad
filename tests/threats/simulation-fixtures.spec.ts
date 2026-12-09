import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { repoRoot } from '../helpers/sources'

const INTERACTION_KEYS = ['mention',
'whisper',
'reply',
'plugins',
'version',
'op_command']
const TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/

function loadSimulation() {
  const body = JSON.parse(readFileSync(join(repoRoot, 'tests/threats/fixtures/stats-simulation.json'), 'utf8'))
  return body.simulation
}

describe('stats-simulation fixture', () => {
  it('uses only the four contract keys inside the simulation', () => {
    expect(Object.keys(loadSimulation()).sort()).toEqual(['interactions',
'playersNow',
'playersPeak',
'points'])
  })

  it('lists the six interaction kinds in the fixed order', () => {
    const keys = loadSimulation().interactions.map((entry: { key: string }) => entry.key)
    expect(keys).toEqual(INTERACTION_KEYS)
  })

  it('gives each interaction entry exactly a key and a count', () => {
    for (const entry of loadSimulation().interactions) {
      expect(Object.keys(entry).sort()).toEqual(['count', 'key'])
    }
  })

  it('holds at most 1000 points', () => {
    expect(loadSimulation().points.length).toBeLessThanOrEqual(1000)
  })

  it('carries no text other than timestamps and interaction keys, so no generated name', () => {
    const simulation = loadSimulation()
    const times: string[] = simulation.points.map((point: { t: string }) => point.t)
    const keys: string[] = simulation.interactions.map((entry: { key: string }) => entry.key)
    for (const time of times) expect(time).toMatch(TIMESTAMP)
    for (const key of keys) expect(key).toMatch(/^[a-z_]+$/)
  })
})
