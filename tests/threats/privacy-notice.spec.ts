import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { repoRoot } from '../helpers/sources'

// Line breaks in the template do not change the rendered text: read it with single spaces.
const privacy = readFileSync(join(repoRoot, 'pages/privacy.vue'), 'utf8').replace(/\s+/g, ' ')

describe('privacy notice: honeypot section', () => {
  it('names IT security research as the purpose', () => {
    expect(privacy).toMatch(/IT-Sicherheitsforschung/)
  })

  it('names Art. 6 Abs. 1 lit. f DSGVO as the legal basis', () => {
    expect(privacy).toMatch(/Art\. 6 Abs\. 1 lit\. f/)
  })

  it('states the data categories of the honeypot', () => {
    for (const category of ['IP-Adresse',
'AS-Organisation',
'Land',
'Befehle',
'Textauszüge',
'Benutzernamen',
'Client-Marke',
'Serveradresse']) {
      expect(privacy).toContain(category)
    }
  })

  it('states a retention of 365 days for events and sessions', () => {
    expect(privacy).toMatch(/365 Tage/)
  })

  it('states that passwords are not recorded', () => {
    expect(privacy).toMatch(/Passwörter werden nicht gespeichert|keine Passwörter/)
  })

  it('states the right to object under Art. 21 DSGVO', () => {
    expect(privacy).toMatch(/Art\. 21 DSGVO/)
  })

  it('names the contact address for removal requests', () => {
    expect(privacy).toMatch(/Entfernung[\s\S]{0,300}contact@onelitefeather\.net/)
  })

  it('updates the Stand date of the notice', () => {
    expect(privacy).not.toMatch(/Stand: 31\. Mai 2025/)
    expect(privacy).toMatch(/Stand: 5\. Dezember 2026/)
  })

  it('credits DB-IP under CC BY 4.0', () => {
    expect(privacy).toMatch(/DB-IP/)
    expect(privacy).toMatch(/CC BY 4\.0/)
  })
})
