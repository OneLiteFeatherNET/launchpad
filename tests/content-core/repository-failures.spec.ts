import { describe, expect, it } from 'vitest'
import {
  CONTENT_UNAVAILABLE,
  isContentUnavailable,
  mapRepositoryFailures
} from '../../layers/content-core/utils/content/repositoryFailures'

const toError = (cause: unknown) => ({ mapped: true, cause })

describe('mapRepositoryFailures', () => {
  it('passes a resolved value through', async () => {
    const repository = mapRepositoryFailures({ list: async () => ['a'] }, toError)
    await expect(repository.list()).resolves.toEqual(['a'])
  })

  it('maps a rejected promise', async () => {
    const failure = new Error('database gone')
    const repository = mapRepositoryFailures({ list: () => Promise.reject(failure) }, toError)
    await expect(repository.list()).rejects.toEqual(toError(failure))
  })

  it('maps a synchronous throw the same way as a rejection', () => {
    const failure = new Error('sync')
    const repository = mapRepositoryFailures({
      list: () => {
        throw failure
      }
    }, toError)
    expect(() => repository.list())
      .toThrow(expect.objectContaining({ mapped: true, cause: failure }))
  })

  it('keeps synchronous results synchronous', () => {
    const repository = mapRepositoryFailures({ count: () => 3 }, toError)
    expect(repository.count()).toBe(3)
  })

  it('calls methods on the original repository', () => {
    const inner = {
      name: 'adapter',
      whoAmI(this: { name: string }) {
        return this.name
      }
    }
    const repository = mapRepositoryFailures(inner, toError)
    expect(repository.whoAmI()).toBe('adapter')
  })

  it('leaves non-function members untouched', () => {
    const repository = mapRepositoryFailures({ version: 2 }, toError)
    expect(repository.version).toBe(2)
  })
})

describe('isContentUnavailable', () => {
  it('recognises the error a failed content query produces', () => {
    expect(isContentUnavailable({ ...CONTENT_UNAVAILABLE })).toBe(true)
  })

  it('ignores another 503, such as an upstream service that is down', () => {
    const upstream = { statusCode: 503, statusMessage: 'Service Unavailable' }
    expect(isContentUnavailable(upstream)).toBe(false)
  })

  it('ignores a 404 and other errors', () => {
    const notFound = { statusCode: 404, statusMessage: 'Not Found' }
    expect(isContentUnavailable(notFound)).toBe(false)
    expect(isContentUnavailable(new Error('boom'))).toBe(false)
  })

  it('ignores a missing error', () => {
    expect(isContentUnavailable(undefined)).toBe(false)
    expect(isContentUnavailable(null)).toBe(false)
  })
})
