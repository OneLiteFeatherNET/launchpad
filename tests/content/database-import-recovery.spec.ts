// Exercises the installed, patched @nuxt/content database import against an
// in-memory SQLite database. The module under test is the file in
// node_modules (see pnpm-workspace.yaml `patchedDependencies`), so a lost
// patch turns these tests red.
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

interface SqliteStatement {
  all: (...params: unknown[]) => unknown[]
  get: (...params: unknown[]) => unknown
  run: (...params: unknown[]) => unknown
}
interface SqliteDatabase {
  exec: (sql: string) => void
  prepare: (sql: string) => SqliteStatement
  close: () => void
}
const Database = createRequire(import.meta.url)('better-sqlite3') as new (file: string) => SqliteDatabase

const MODULE = fileURLToPath(new URL(
  '../../node_modules/@nuxt/content/dist/runtime/internal/database.server.js',
  import.meta.url
))

const TABLE = '_content_blog_en'
const INFO = '_content_info'
const ROW = 'checksum_blog_en'
const VERSION = '3--v1'
const STRUCTURE = 's1'

type Query = 'all' | 'get' | 'run'
type Run = (...params: unknown[]) => Promise<unknown>

interface Recovery {
  sqlite: SqliteDatabase
  statements: string[]
  fetch: null | ((...args: unknown[]) => unknown)
  connection: { prepare: (sql: string) => Record<Query, Run> }
}
const harness = {} as Recovery
const installHarness = () => {
  const state = {
    sqlite: new Database(':memory:'),
    statements: [] as string[],
    fetch: null as Recovery['fetch'],
    connection: null as unknown as Recovery['connection']
  }
  // @nuxt/content's connections are promise-based, unlike better-sqlite3.
  state.connection = {
    prepare(sql: string) {
      state.statements.push(sql)
      const statement = state.sqlite.prepare(sql)
      return {
        all: async (...params: unknown[]) => statement.all(...params),
        get: async (...params: unknown[]) => statement.get(...params),
        run: async (...params: unknown[]) => statement.run(...params)
      }
    }
  }
  Object.assign(harness, state)
  ;(globalThis as { __contentRecovery?: Recovery }).__contentRecovery = harness
}

// `#content/manifest` is a generated module of the Nuxt build; the other virtual
// modules are aliased to fixtures in vitest.config.ts.
vi.mock('#content/manifest', () => ({
  default: {},
  tables: { info: '_content_info', blog_en: '_content_blog_en' },
  checksums: { blog_en: '3--v1' },
  checksumsStructure: { blog_en: 's1' }
}))
type Integrity = (event: unknown, collection: string, config: unknown) => Promise<void>
interface Module { checkAndImportDatabaseIntegrity: Integrity }

// A request event as the Nitro runtime passes it: the headers are forwarded to the dump fetch.
const event = { req: { headers: new Headers() } }

const config = {
  databaseVersion: '3',
  database: { type: 'sqlite', filename: ':memory:' },
  localDatabase: {}
}

const encode = (lines: string[]) => gzipSync(JSON.stringify(lines)).toString('base64')

/** A complete dump for one collection, in the shape @nuxt/content writes. */
function dump(overrides: { create?: string, meta?: string } = {}): string[] {
  return [
    `CREATE TABLE IF NOT EXISTS ${INFO} (id TEXT PRIMARY KEY, version TEXT, structureVersion TEXT, ready BOOLEAN) -- structure`,
    overrides.meta ?? `INSERT INTO ${INFO} (id, version, structureVersion, ready) `
      + `VALUES ('${ROW}', '${VERSION}', '${STRUCTURE}', false) -- meta`,
    `DROP TABLE IF EXISTS ${TABLE} -- structure`,
    overrides.create ?? `CREATE TABLE ${TABLE} (id TEXT PRIMARY KEY, title TEXT, __hash__ TEXT) -- structure`,
    `INSERT INTO ${TABLE} (id, title, __hash__) VALUES ('a', 'Alpha', 'h-a') -- h-a`,
    `INSERT INTO ${TABLE} (id, title, __hash__) VALUES ('b', 'Beta', 'h-b') -- h-b`,
    `UPDATE ${INFO} SET ready = true WHERE id = '${ROW}' -- meta`
  ]
}

const run = (sql: string, ...params: unknown[]) => harness.sqlite.prepare(sql).all(...params)

const hasTable = (name: string) => run(`SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?`, name).length === 1

const infoRow = () => {
  if (!hasTable(INFO)) return undefined
  return run(`SELECT version, ready FROM ${INFO} WHERE id = ?`, ROW)[0] as { version: string, ready: number } | undefined
}

const tableExists = () => hasTable(TABLE)

const tableRows = () => tableExists()
  ? run(`SELECT id FROM ${TABLE} ORDER BY id`).map(row => (row as { id: string }).id)
  : []

/** Every statement that changes the database (the fixture queries are reads). */
const WRITE = /^\s*(INSERT|UPDATE|DELETE|DROP|CREATE|ALTER)\b/i
const writes = () => harness.statements.filter(sql => WRITE.test(sql))

/** Another isolate replaces the info row and creates its table during the dump fetch. */
function replacedByOtherImport() {
  harness.sqlite.prepare(`DELETE FROM ${INFO} WHERE id = ?`).run(ROW)
  harness.sqlite.prepare(`INSERT INTO ${INFO} (id, version, structureVersion, ready) VALUES (?, ?, ?, 0)`)
    .run(ROW, VERSION, 'other-structure')
  harness.sqlite.exec(`DROP TABLE IF EXISTS ${TABLE}`)
  harness.sqlite.exec(`CREATE TABLE ${TABLE} (id TEXT PRIMARY KEY, title TEXT, __hash__ TEXT)`)
  harness.sqlite.exec(`INSERT INTO ${TABLE} (id, title, __hash__) VALUES ('x', 'Other', 'h-x')`)
}

/** Seeds the info row and, optionally, the table, as an earlier import left them. */
function seed(row: { ready: boolean, version?: string, structure?: string }, withTable: boolean) {
  harness.sqlite.exec(`CREATE TABLE ${INFO} (id TEXT PRIMARY KEY, version TEXT, structureVersion TEXT, ready BOOLEAN)`)
  harness.sqlite.prepare(`INSERT INTO ${INFO} (id, version, structureVersion, ready) VALUES (?, ?, ?, ?)`)
    .run(ROW, row.version ?? VERSION, row.structure ?? STRUCTURE, row.ready ? 1 : 0)
  if (withTable) {
    harness.sqlite.exec(`CREATE TABLE ${TABLE} (id TEXT PRIMARY KEY, title TEXT, __hash__ TEXT)`)
    harness.sqlite.exec(`INSERT INTO ${TABLE} (id, title, __hash__) VALUES ('a', 'Alpha', 'h-a')`)
  }
}

async function load(): Promise<Module> {
  vi.resetModules()
  return await import(/* @vite-ignore */ MODULE) as Module
}

beforeEach(() => {
  installHarness()
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  harness.sqlite.close()
  delete (globalThis as { __contentRecovery?: Recovery }).__contentRecovery
})

describe('database import recovery', () => {
  it('restores a collection whose table is missing although its info row says ready', async () => {
    seed({ ready: true }, false)
    harness.fetch = () => Promise.resolve(encode(dump()))
    const { checkAndImportDatabaseIntegrity } = await load()

    await checkAndImportDatabaseIntegrity(event, 'blog_en', config)

    expect(tableExists()).toBe(true)
    expect(tableRows()).toEqual(['a', 'b'])
    expect(infoRow()).toMatchObject({ version: VERSION, ready: 1 })
  })

  it('writes nothing for an intact collection', async () => {
    seed({ ready: true }, true)
    harness.fetch = () => Promise.resolve(encode(dump()))
    const { checkAndImportDatabaseIntegrity } = await load()

    await checkAndImportDatabaseIntegrity(event, 'blog_en', config)

    expect(writes()).toEqual([])
    expect(tableRows()).toEqual(['a'])
  })

  it('rejects and leaves the collection not ready when a statement fails', async () => {
    harness.fetch = () => Promise.resolve(encode(dump({
      create: `CREATE TABLE ${TABLE} (id TEXT PRIMARY KEY,, title TEXT) -- structure`
    })))
    const { checkAndImportDatabaseIntegrity } = await load()

    await expect(checkAndImportDatabaseIntegrity(event, 'blog_en', config)).rejects.toThrow()

    expect(infoRow()).toBeUndefined()
  })

  it('repairs the collection on the request after a failed import', async () => {
    harness.fetch = () => Promise.resolve(encode(dump({
      create: `CREATE TABLE ${TABLE} (id TEXT PRIMARY KEY,, title TEXT) -- structure`
    })))
    const { checkAndImportDatabaseIntegrity } = await load()
    await expect(checkAndImportDatabaseIntegrity(event, 'blog_en', config)).rejects.toThrow()

    harness.fetch = () => Promise.resolve(encode(dump()))
    await expect(checkAndImportDatabaseIntegrity(event, 'blog_en', config)).resolves.toBeUndefined()

    expect(tableRows()).toEqual(['a', 'b'])
    expect(infoRow()).toMatchObject({ ready: 1 })
  })

  it('does not drop the table while another request is importing', async () => {
    vi.useFakeTimers()
    harness.fetch = () => {
      // Another isolate inserts its info row while this one downloads the dump.
      harness.sqlite.exec(`CREATE TABLE ${INFO} (id TEXT PRIMARY KEY, version TEXT, structureVersion TEXT, ready BOOLEAN)`)
      harness.sqlite.prepare(`INSERT INTO ${INFO} (id, version, structureVersion, ready) VALUES (?, ?, ?, 0)`)
        .run(ROW, VERSION, STRUCTURE)
      return Promise.resolve(encode(dump()))
    }
    const { checkAndImportDatabaseIntegrity } = await load()

    const pending = checkAndImportDatabaseIntegrity(event, 'blog_en', config)
    // Fake timers advance while waiting, so this returns once the wait has polled the row.
    await vi.waitFor(() => {
      expect(harness.statements.some(sql => sql.startsWith('SELECT ready'))).toBe(true)
    }, { interval: 1000, timeout: 10_000 })
    harness.sqlite.prepare(`UPDATE ${INFO} SET ready = 1 WHERE id = ?`).run(ROW)
    await vi.advanceTimersByTimeAsync(1000)
    await pending

    expect(writes().filter(sql => /^\s*DROP/i.test(sql))).toEqual([])
    expect(infoRow()).toMatchObject({ ready: 1 })
  })

  it('keeps the previous content when the dump cannot be fetched', async () => {
    seed({ ready: true, version: '2--outdated' }, true)
    harness.fetch = () => Promise.reject(new Error('network down'))
    const { checkAndImportDatabaseIntegrity } = await load()

    await expect(checkAndImportDatabaseIntegrity(event, 'blog_en', config)).resolves.toBeUndefined()

    expect(writes()).toEqual([])
    expect(infoRow()).toMatchObject({ version: '2--outdated', ready: 1 })
    expect(tableRows()).toEqual(['a'])
  })

  it('removes a stranded import once the wait for it times out', async () => {
    vi.useFakeTimers()
    seed({ ready: false }, false)
    harness.fetch = () => Promise.resolve(encode(dump()))
    const { checkAndImportDatabaseIntegrity } = await load()

    const pending = checkAndImportDatabaseIntegrity(event, 'blog_en', config)
    const outcome = expect(pending).rejects.toThrow('timed out')
    await vi.advanceTimersByTimeAsync(100_000)
    await outcome

    expect(infoRow()).toBeUndefined()
  })

  it.each([
    ['outdated content with a changed structure',
{ ready: true, version: '2--outdated', structure: 'old' },
true],
['a ready row whose table is missing',
{ ready: true },
false]
  ] as const)('neither drops nor deletes what another import replaced (%s)', async (_case, previous, withTable) => {
    vi.useFakeTimers()
    seed(previous, withTable)
    harness.fetch = () => {
      replacedByOtherImport()
      return Promise.resolve(encode(dump()))
    }
    const { checkAndImportDatabaseIntegrity } = await load()

    const pending = checkAndImportDatabaseIntegrity(event, 'blog_en', config)
    await vi.waitFor(() => {
      expect(harness.statements.some(sql => sql.startsWith('SELECT ready'))).toBe(true)
    }, { interval: 1000, timeout: 10_000 })
    harness.sqlite.prepare(`UPDATE ${INFO} SET ready = 1 WHERE id = ?`).run(ROW)
    await vi.advanceTimersByTimeAsync(1000)
    await pending

    expect(writes().filter(sql => /^\s*DROP/i.test(sql))).toEqual([])
    expect(infoRow()).toMatchObject({ version: VERSION, ready: 1 })
    expect(tableRows()).toEqual(['x'])
  })

  it('rejects every caller that waits on the same failing import', async () => {
    harness.fetch = () => Promise.resolve(encode(dump({
      create: `CREATE TABLE ${TABLE} (id TEXT PRIMARY KEY,, title TEXT) -- structure`
    })))
    const { checkAndImportDatabaseIntegrity } = await load()

    const first = checkAndImportDatabaseIntegrity(event, 'blog_en', config)
    const second = checkAndImportDatabaseIntegrity(event, 'blog_en', config)

    await expect(first).rejects.toThrow()
    await expect(second).rejects.toThrow()
  })
})
