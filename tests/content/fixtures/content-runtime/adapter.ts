// Stands in for `#content/adapter`: the database connection of the running test.
interface Recovery { connection?: unknown }

export default function adapter() {
  return (globalThis as { __contentRecovery?: Recovery }).__contentRecovery?.connection
}
