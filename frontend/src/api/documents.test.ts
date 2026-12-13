import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AccountInfo, IPublicClientApplication } from '@azure/msal-browser'
import { apiRequest } from './client'
import { trackDocumentUploadCompleted } from '../analytics'
import { deleteDocument, uploadDocument } from './documents'

vi.mock('./client', () => ({ apiRequest: vi.fn() }))
vi.mock('../analytics', () => ({ trackDocumentUploadCompleted: vi.fn() }))

const account = {} as AccountInfo
const client = {} as IPublicClientApplication
const file = new File(['%PDF-'], 'sample.pdf', { type: 'application/pdf' })
const document = { id: 'sample', status: 'PENDING' }

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(apiRequest).mockResolvedValue({
    document,
    upload: { url: 'https://s3.example/', fields: {} },
  })
})

describe('Upload event timing', () => {
  it('tracks only after the signed POST succeeds', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockImplementationOnce(async () => {
      expect(trackDocumentUploadCompleted).not.toHaveBeenCalled()
      return new Response(null, { status: 204 })
    })
    try {
      await expect(uploadDocument(client, account, file)).resolves.toEqual(document)
      expect(trackDocumentUploadCompleted).toHaveBeenCalledOnce()
    } finally {
      fetch.mockRestore()
    }
  })

  it('does not track a failed S3 response', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response(null, { status: 403 }))
    try {
      await expect(uploadDocument(client, account, file)).rejects.toThrow('403')
      expect(trackDocumentUploadCompleted).not.toHaveBeenCalled()
    } finally {
      fetch.mockRestore()
    }
  })
})

it('deletes by document ID without sending a storage key or analytics event', async () => {
  await deleteDocument(client, account, 'a/b')
  expect(apiRequest).toHaveBeenCalledWith(client, account, '/documents/a%2Fb', { method: 'DELETE' })
  expect(trackDocumentUploadCompleted).not.toHaveBeenCalled()
})
