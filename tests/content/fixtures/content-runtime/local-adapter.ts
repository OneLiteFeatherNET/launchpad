// Stands in for `#content/local-adapter`; the dev and prerender path is not under test.
export default function localAdapter(): never {
  throw new Error('local adapter is not used by these tests')
}
