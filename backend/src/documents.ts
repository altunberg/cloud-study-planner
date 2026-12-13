
import { randomUUID } from 'node:crypto'

import {
  QueryCommand,
  DeleteCommand,
  PutCommand,
  GetCommand,
} from '@aws-sdk/lib-dynamodb'

import {
  db,
  DOCUMENTS_TABLE,
} from './database'

import {
  createUploadUrl,
  deleteStoredObject,
  createDownloadUrl,
  MAX_FILE_SIZE,
  ALLOWED_CONTENT_TYPES,
} from './storage'

import type {
  StudyDocument,
  UploadDocumentInput,
} from './types'

export function isValidDocument(
  input: unknown,
): input is UploadDocumentInput {
  if (!input || typeof input !== 'object') {
    return false
  }

  const document =
    input as Partial<UploadDocumentInput>

  return (
    typeof document.fileName === 'string' &&
    document.fileName.trim().length > 0 &&
    document.fileName.length <= 200 &&

    typeof document.contentType === 'string' &&
    ALLOWED_CONTENT_TYPES.includes(
      document.contentType,
    ) &&

    typeof document.size === 'number' &&
    Number.isInteger(document.size) &&
    document.size > 0 &&
    document.size <= MAX_FILE_SIZE
  )
}

export async function getDocuments(
  userId: string,
): Promise<StudyDocument[]> {
  const documents: StudyDocument[] = []

  let lastKey:
    Record<string, unknown> | undefined

  do {
    const result = await db.send(
      new QueryCommand({
        TableName: DOCUMENTS_TABLE,

        KeyConditionExpression:
          'userId = :userId',

        ExpressionAttributeValues: {
          ':userId': userId,
        },

        ExclusiveStartKey: lastKey,
      }),
    )

    documents.push(
      ...((result.Items ?? []) as StudyDocument[]),
    )

    lastKey = result.LastEvaluatedKey

  } while (lastKey)

  return documents.sort(
    (a, b) => b.createdAt.localeCompare(a.createdAt),
  )
}

export async function initializeUpload(
  userId: string,
  input: UploadDocumentInput,
) {
  const id = randomUUID()
  const now = new Date().toISOString()

  const objectKey =
    `documents/${userId}/${id}`

  const document: StudyDocument = {
    userId,
    id,
    fileName: input.fileName.trim(),
    contentType: input.contentType,
    size: input.size,
    objectKey,
    status: 'PENDING',
    createdAt: now,
    updatedAt: now,
  }

  const upload = await createUploadUrl(
    objectKey,
    input.contentType,
    input.size,
  )

  await db.send(
    new PutCommand({
      TableName: DOCUMENTS_TABLE,
      Item: document,

      ConditionExpression:
        'attribute_not_exists(id)',
    }),
  )

  return {
    document,
    upload,
  }
}

export async function getDocumentDownload(
  userId: string,
  id: string,
) {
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

  if (!document || document.status !== 'READY') {
    return null
  }

  const url = await createDownloadUrl(
    document.objectKey,
    document.fileName,
  )

  return { url }
}

export async function deleteDocument(userId: string, id: string) {
  const key = { userId, id }
  const objectKey = `documents/${userId}/${id}`
  const { Item } = await db.send(new GetCommand({
    TableName: DOCUMENTS_TABLE,
    Key: key,
    ConsistentRead: true,
  }))

  if (!Item || Item.objectKey !== objectKey) return false

  // Keep the record available for a retry if either operation fails.
  // Deleting an already absent object is safe in this unversioned bucket.
  await deleteStoredObject(objectKey)
  await db.send(new DeleteCommand({
    TableName: DOCUMENTS_TABLE,
    Key: key,
    ConditionExpression: 'objectKey = :key',
    ExpressionAttributeValues: { ':key': objectKey },
  }))
  return true
}
