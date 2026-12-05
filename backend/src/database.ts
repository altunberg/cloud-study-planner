
import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb'

const client = new DynamoDBClient({})

export const db = DynamoDBDocumentClient.from(client)

export const TASKS_TABLE = process.env.TASKS_TABLE || ''

export const DOCUMENTS_TABLE =
  process.env.DOCUMENTS_TABLE || ''