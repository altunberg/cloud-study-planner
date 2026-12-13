import { describe, expect, it } from 'vitest'
import { hasSupportedSignature } from '../src/fileProcessor'

describe('Document signatures', () => {
  it.each([
    ['application/pdf', '255044462d312e37'],
    ['image/png', '89504e470d0a1a0a'],
    ['image/jpeg', 'ffd8ffe0'],
  ])('accepts a matching %s header', (type, hex) => {
    expect(hasSupportedSignature(type, Buffer.from(hex, 'hex'))).toBe(true)
  })

  it('rejects mislabeled, truncated and unsupported content', () => {
    expect(hasSupportedSignature('application/pdf', Buffer.from('not PDF'))).toBe(false)
    expect(hasSupportedSignature('image/png', Buffer.from('89504e47', 'hex'))).toBe(false)
    expect(hasSupportedSignature('text/plain', Buffer.from('%PDF-'))).toBe(false)
  })
})
