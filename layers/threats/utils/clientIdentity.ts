import type { ClientUuidKind } from '../types'

/**
 * The client identity of a login attempt. The API sends the first eight
 * characters of the client UUID and its kind; the page shows them as they are
 * and never reconstructs the rest. The kind labels are page copy: the caller
 * passes them in, so this module holds no text of its own.
 */

const SHORT_UUID_LENGTH = 8

/** The first eight characters of a client UUID and an ellipsis; null for a missing UUID. */
export function shortenUuid(uuid: string | null): string | null {
  if (uuid === null) return null
  return `${uuid.slice(0, SHORT_UUID_LENGTH)}…`
}

/** The label of a UUID kind; null for a missing kind or one the contract does not name. */
export function kindLabel(
  kind: ClientUuidKind | null,
  labels: Record<ClientUuidKind, string>,
): string | null {
  if (kind === null) return null
  return Object.hasOwn(labels, kind) ? labels[kind] : null
}
