// Stands in for `#content/server-fetch`: answers with the dump fixture of the running test.
interface Recovery { fetch?: (...args: unknown[]) => unknown }

export function serverFetchContent(...args: unknown[]) {
  const recovery = (globalThis as { __contentRecovery?: Recovery }).__contentRecovery
  if (!recovery?.fetch) throw new Error('no dump fixture for this test')
  return recovery.fetch(...args)
}
