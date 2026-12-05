import { describe, expect, it } from 'vitest'
import { isIpAddress } from '../../layers/threats/utils/ipAddress'

describe('isIpAddress', () => {
  it.each(['203.0.113.7',
'0.0.0.0',
'255.255.255.255',
'2001:db8::44',
'::',
'::1',
'2001:db8:0:0:0:0:0:44',
'::ffff:192.0.2.1'])('accepts %s', (value) => {
    expect(isIpAddress(value)).toBe(true)
  })

  it.each(['',
'not-an-ip',
'256.0.0.1',
'1.2.3',
'1.2.3.4.5',
'203.0.113.7/24',
'2001:db8::44::1',
':::',
'gggg::1',
'1.2.3.4 ',
'<img>'])('rejects %j', (value) => {
    expect(isIpAddress(value)).toBe(false)
  })
})
