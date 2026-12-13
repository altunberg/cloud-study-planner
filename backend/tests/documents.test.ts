
import {
  describe,
  expect,
  it,
  vi,
} from 'vitest'

vi.mock('../src/database', () => ({
  db: {
    send: vi.fn(),
  },

  DOCUMENTS_TABLE: 'test-documents',
}))

import { getDocumentDownload, isValidDocument } from '../src/documents'
import { MAX_FILE_SIZE } from '../src/storage'
import { db } from '../src/database'

describe('Document download scope', () => {
  it('looks up the requested ID only in the caller partition', async () => {
    vi.mocked(db.send).mockResolvedValueOnce({} as never)
    await expect(getDocumentDownload('tenant:other', 'owner-document')).resolves.toBeNull()
    expect(db.send).toHaveBeenLastCalledWith(expect.objectContaining({
      input: expect.objectContaining({
        Key: { userId: 'tenant:other', id: 'owner-document' },
      }),
    }))
  })

  it('does not sign an upload that is still pending', async () => {
    vi.mocked(db.send).mockResolvedValueOnce({ Item: { status: 'PENDING' } } as never)
    await expect(getDocumentDownload('tenant:owner', 'owner-document')).resolves.toBeNull()
  })
})

describe('Document validation', () => {

  const validDocument = {
    fileName: 'lecture.pdf',
    contentType: 'application/pdf',
    size: 1024,
  }

  it('accepts a valid PDF', () => {
    expect(
      isValidDocument(validDocument),
    ).toBe(true)
  })

  it('accepts a PNG image', () => {
    expect(
      isValidDocument({
        ...validDocument,
        fileName: 'notes.png',
        contentType: 'image/png',
      }),
    ).toBe(true)
  })

  it('accepts a JPEG image', () => {
    expect(
      isValidDocument({
        ...validDocument,
        fileName: 'notes.jpg',
        contentType: 'image/jpeg',
      }),
    ).toBe(true)
  })

  it('rejects files larger than 5 MB', () => {
    expect(
      isValidDocument({
        ...validDocument,
        size: MAX_FILE_SIZE + 1,
      }),
    ).toBe(false)
  })

  it('rejects unsupported content types', () => {
    expect(
      isValidDocument({
        ...validDocument,
        contentType: 'application/zip',
      }),
    ).toBe(false)
  })

  it('rejects empty files', () => {
    expect(
      isValidDocument({
        ...validDocument,
        size: 0,
      }),
    ).toBe(false)
  })

  it('rejects an empty file name', () => {
    expect(
      isValidDocument({
        ...validDocument,
        fileName: '',
      }),
    ).toBe(false)
  })

  it('rejects negative file sizes', () => {
    expect(
      isValidDocument({
        ...validDocument,
        size: -1,
      }),
    ).toBe(false)
  })

  it('rejects null input', () => {
    expect(
      isValidDocument(null),
    ).toBe(false)
  })

})
