
import {
  S3Client,
  GetObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3'

import { createPresignedPost } from '@aws-sdk/s3-presigned-post'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

const s3 = new S3Client({})

export const DOCUMENTS_BUCKET =
  process.env.DOCUMENTS_BUCKET || ''

export const MAX_FILE_SIZE = 5 * 1024 * 1024

export const ALLOWED_CONTENT_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
]

export async function createUploadUrl(
  objectKey: string,
  contentType: string,
  size: number,
) {
  return createPresignedPost(s3, {
    Bucket: DOCUMENTS_BUCKET,
    Key: objectKey,
    Expires: 300,

    Fields: {
      'Content-Type': contentType,
    },

    Conditions: [
      ['content-length-range', size, size],

      {
        'Content-Type': contentType,
      },
    ],
  })
}

export async function createDownloadUrl(
  objectKey: string,
  fileName: string,
) {
  const safeName = fileName.replace(
    /[^a-zA-Z0-9._-]/g,
    '_',
  )

  const command = new GetObjectCommand({
    Bucket: DOCUMENTS_BUCKET,
    Key: objectKey,

    ResponseContentDisposition:
      `attachment; filename="${safeName}"`,

    ResponseContentType: 'application/octet-stream',
  })

  return getSignedUrl(s3, command, {
    expiresIn: 300,
  })
}

export async function deleteStoredObject(key: string) {
  await s3.send(new DeleteObjectCommand({
    Bucket: DOCUMENTS_BUCKET,
    Key: key,
  }))
}
