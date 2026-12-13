import { beforeEach, expect, it, vi } from 'vitest'
import { DeleteCommand } from '@aws-sdk/lib-dynamodb'
import { handler } from '../src/handler'

const { send, remove } = vi.hoisted(() => ({ send: vi.fn(), remove: vi.fn() }))
vi.mock('../src/database', () => ({ db: { send }, DOCUMENTS_TABLE: 'docs' }))
vi.mock('../src/storage', () => ({ deleteStoredObject: remove }))

const id = '6cab25f5-46f1-41f1-9995-fb55c10d4053'
const objectKey = `documents/tenant:owner/${id}`
const request = (oid = 'owner', docId = id) => handler({
  rawPath: `/documents/${docId}`,
  pathParameters: { id: docId },
  requestContext: {
    http: { method: 'DELETE' },
    authorizer: { jwt: { claims: { tid: 'tenant', oid, scp: 'access_as_user' } } },
  },
} as unknown as Parameters<typeof handler>[0])

beforeEach(() => { vi.resetAllMocks() })

it('only looks up the caller partition and hides missing records', async () => {
  send.mockResolvedValueOnce({})
  expect(await request('other')).toMatchObject({ statusCode: 404 })
  expect(send.mock.calls[0][0].input.Key).toEqual({ userId: 'tenant:other', id })
  expect(remove).not.toHaveBeenCalled()
})

it('rejects a mismatched object key', async () => {
  send.mockResolvedValueOnce({ Item: { objectKey: 'documents/other/file' } })
  expect(await request()).toMatchObject({ statusCode: 404 })
  expect(remove).not.toHaveBeenCalled()
})

it('rejects invalid IDs before accessing storage', async () => {
  expect(await request('owner', '..')).toMatchObject({ statusCode: 404 })
  expect(send).not.toHaveBeenCalled()
})

it('removes the object before conditionally deleting its record', async () => {
  send.mockResolvedValueOnce({ Item: { objectKey } })
  expect(await request()).toMatchObject({ statusCode: 200 })
  expect(remove).toHaveBeenCalledWith(objectKey)
  expect(remove.mock.invocationCallOrder[0]).toBeLessThan(send.mock.invocationCallOrder[1])
  const command = send.mock.calls[1][0]
  expect(command).toBeInstanceOf(DeleteCommand)
  expect(command.input).toMatchObject({
    Key: { userId: 'tenant:owner', id },
    ConditionExpression: 'objectKey = :key',
    ExpressionAttributeValues: { ':key': objectKey },
  })
})

it('keeps metadata on S3 failure so the owner can retry', async () => {
  send.mockResolvedValueOnce({ Item: { objectKey } })
  remove.mockRejectedValueOnce(new Error('storage unavailable'))
  expect(await request()).toMatchObject({ statusCode: 500 })
  expect(send).toHaveBeenCalledTimes(1)
})
