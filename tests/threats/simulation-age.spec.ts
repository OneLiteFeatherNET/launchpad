import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { simulationAgeLabel } from '../../layers/threats/utils/simulation'
import { repoRoot } from '../helpers/sources'

// The clock is injected: `now` is a fixed instant, never Date.now().
const GENERATED_AT = '2026-12-05T12:00:00Z'
const MINUTE = 60_000

function labelsFrom(code: 'de' | 'en') {
  const dict = JSON.parse(readFileSync(join(repoRoot, `i18n/locales/${code}.json`), 'utf8'))
  const simulation = dict.threats.simulation
  return {
    justNow: simulation.ageJustNow as string,
    minutes: (count: number) => (simulation.ageMinutes as string).replace('{minutes}', String(count)),
  }
}

const at = (minutesAfter: number) => Date.parse(GENERATED_AT) + minutesAfter * MINUTE

describe('simulationAgeLabel', () => {
  it('labels a value 12 minutes old as "as of 12 min ago"', () => {
    expect(simulationAgeLabel(GENERATED_AT, at(12), labelsFrom('en'))).toBe('as of 12 min ago')
  })

  it('labels a value 12 minutes old in German as "Stand: vor 12 Min."', () => {
    expect(simulationAgeLabel(GENERATED_AT, at(12), labelsFrom('de'))).toBe('Stand: vor 12 Min.')
  })

  it('reads a value under one minute old as "as of less than a minute ago"', () => {
    expect(simulationAgeLabel(GENERATED_AT, at(0.5), labelsFrom('en'))).toBe('as of less than a minute ago')
  })

  it('reads a value under one minute old in German as "Stand: gerade eben"', () => {
    expect(simulationAgeLabel(GENERATED_AT, at(0.5), labelsFrom('de'))).toBe('Stand: gerade eben')
  })

  it('counts whole minutes from generatedAt', () => {
    expect(simulationAgeLabel(GENERATED_AT, at(1), labelsFrom('en'))).toBe('as of 1 min ago')
  })

  it('reads a generatedAt in the future (clock skew) as just now', () => {
    expect(simulationAgeLabel(GENERATED_AT, at(-3), labelsFrom('en'))).toBe('as of less than a minute ago')
  })

  it.each(['en', 'de'] as const)('never says "live" in %s', (code) => {
    for (const minutesAfter of [0.5,
1,
12]) {
      const label = simulationAgeLabel(GENERATED_AT, at(minutesAfter), labelsFrom(code))
      expect(label).not.toMatch(/live/i)
    }
  })
})
