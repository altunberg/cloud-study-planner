
import type {
  IPublicClientApplication,
  AccountInfo,
} from '@azure/msal-browser'

import { apiRequest } from './client'
import { trackDocumentUploadCompleted } from '../analytics'

export type DocumentStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'READY'
  | 'FAILED'

export interface StudyDocument {
  userId: string
  id: string
  fileName: string
  contentType: string
  size: number
  objectKey: string
  status: DocumentStatus
  createdAt: string
  updatedAt: string
  processedAt?: string
}

interface UploadResponse {
  document: StudyDocument

  upload: {
    url: string
    fields: Record<string, string>
  }
}

export function getDocuments(
  instance: IPublicClientApplication,
  account: AccountInfo,
) {
  return apiRequest<StudyDocument[]>(
    instance,
    account,
    '/documents',
  )
}

export async function uploadDocument(
  instance: IPublicClientApplication,
  account: AccountInfo,
  file: File,
): Promise<StudyDocument> {

  const result = await apiRequest<UploadResponse>(
    instance,
    account,
    '/documents/upload',
    {
      method: 'POST',

      body: JSON.stringify({
        fileName: file.name,
        contentType: file.type,
        size: file.size,
      }),
    },
  )

  const formData = new FormData()

  for (const [key, value] of Object.entries(
    result.upload.fields,
  )) {
    formData.append(key, value)
  }

  formData.append('file', file)

  const response = await fetch(result.upload.url, {
    method: 'POST',
    body: formData,
  })

  if (!response.ok) {
    throw new Error(
      `File upload failed: ${response.status}`,
    )
  }

  try {
    trackDocumentUploadCompleted()
  } catch {
    // Analytics availability does not affect the completed upload.
  }

  return result.document
}

export async function downloadDocument(
  instance: IPublicClientApplication,
  account: AccountInfo,
  id: string,
) {
  const result = await apiRequest<{ url: string }>(
    instance,
    account,
    `/documents/${encodeURIComponent(id)}/download`,
  )

  return result.url
}

export function deleteDocument(
  instance: IPublicClientApplication,
  account: AccountInfo,
  id: string,
) {
  return apiRequest<{ message: string }>(
    instance, account, `/documents/${encodeURIComponent(id)}`, { method: 'DELETE' },
  )
}
