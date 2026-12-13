
import type { S3Event } from 'aws-lambda'

import {
  S3Client,
  GetObjectCommand,
  HeadObjectCommand,
} from '@aws-sdk/client-s3'

import {
  GetCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb'

import {
  db,
  DOCUMENTS_TABLE,
} from './database'

import {
  ALLOWED_CONTENT_TYPES,
  MAX_FILE_SIZE,
} from './storage'

import type { StudyDocument } from './types'

const s3 = new S3Client({})

const signatures: Record<string, Buffer> = {
  'application/pdf': Buffer.from('%PDF-'),
  'image/png': Buffer.from('89504e470d0a1a0a', 'hex'),
  'image/jpeg': Buffer.from('ffd8ff', 'hex'),
}

export function hasSupportedSignature(contentType: string, bytes: Uint8Array): boolean {
  const signature = signatures[contentType]
  return Boolean(signature && Buffer.from(bytes.subarray(0, signature.length)).equals(signature))
}

export async function handler(
  event: S3Event,
): Promise<void> {

  for (const record of event.Records) {

    const bucket = record.s3.bucket.name

    const objectKey = decodeURIComponent(
      record.s3.object.key.replace(/\+/g, ' '),
    )

    const parts = objectKey.split('/')

    if (
      bucket !== process.env.DOCUMENTS_BUCKET ||
      parts.length !== 3 ||
      parts[0] !== 'documents'
    ) {
      continue
    }

    const userId = parts[1]
    const id = parts[2]

    const result = await db.send(
      new GetCommand({
        TableName: DOCUMENTS_TABLE,

        Key: {
          userId,
          id,
        },

        ConsistentRead: true,
      }),
    )

    const document =
      result.Item as StudyDocument | undefined

    if (
      !document ||
      document.objectKey !== objectKey
    ) {
      continue
    }

    if (
      document.status === 'READY' ||
      document.status === 'FAILED'
    ) {
      continue
    }

    try {
      await db.send(
        new UpdateCommand({
          TableName: DOCUMENTS_TABLE,

          Key: { userId, id },

          UpdateExpression:
            'SET #status = :processing',

          ConditionExpression:
            '#status IN (:pending, :processing)',

          ExpressionAttributeNames: {
            '#status': 'status',
          },

          ExpressionAttributeValues: {
            ':pending': 'PENDING',
            ':processing': 'PROCESSING',
          },
        }),
      )

      const metadata = await s3.send(
        new HeadObjectCommand({
          Bucket: bucket,
          Key: objectKey,
        }),
      )

      const size = metadata.ContentLength ?? 0
      const contentType = metadata.ContentType ?? ''

      const validMetadata =
        size > 0 &&
        size <= MAX_FILE_SIZE &&
        size === document.size &&
        contentType === document.contentType &&
        ALLOWED_CONTENT_TYPES.includes(contentType)

      let valid = false
      if (validMetadata && metadata.ETag) {
        const sample = await s3.send(new GetObjectCommand({
          Bucket: bucket,
          Key: objectKey,
          Range: 'bytes=0-7',
          IfMatch: metadata.ETag,
        }))
        if (!sample.Body) throw new Error('Document signature sample is missing')
        valid = hasSupportedSignature(contentType, await sample.Body.transformToByteArray())
      }

      const now = new Date().toISOString()

      await db.send(
        new UpdateCommand({
          TableName: DOCUMENTS_TABLE,

          Key: { userId, id },

          UpdateExpression:
            'SET #status = :status, ' +
            'updatedAt = :now, ' +
            'processedAt = :now',

          ConditionExpression:
            '#status = :processing',

          ExpressionAttributeNames: {
            '#status': 'status',
          },

          ExpressionAttributeValues: {
            ':status': valid ? 'READY' : 'FAILED',
            ':processing': 'PROCESSING',
            ':now': now,
          },
        }),
      )

      console.log('Document processed', {
        id,
        size,
        status: valid ? 'READY' : 'FAILED',
      })

    } catch (error) {
      if (
        error instanceof Error &&
        error.name ===
          'ConditionalCheckFailedException'
      ) {
        continue
      }

      console.error(
        'Document processing failed',
        {
          id,
          error: error instanceof Error
            ? error.name
            : 'UnknownError',
        },
      )

      throw error
    }
  }
}
