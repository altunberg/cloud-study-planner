
import { describe, expect, it, vi } from 'vitest'

import type {
  APIGatewayProxyEventV2WithJWTAuthorizer,
} from 'aws-lambda'

vi.mock('../src/database', () => ({
  db: {
    send: vi.fn(),
  },
  TASKS_TABLE: 'test-tasks',
}))

import { isValidText, createTask, updateTask } from '../src/tasks'
import { getUserId } from '../src/auth'
import { db } from '../src/database'

describe('Task validation', () => {
  it('accepts a valid title', () => {
    expect(isValidText('Study algorithms')).toBe(true)
  })

  it('rejects an empty title', () => {
    expect(isValidText('')).toBe(false)
  })

  it('rejects whitespace', () => {
    expect(isValidText('   ')).toBe(false)
  })

  it('rejects non-string values', () => {
    expect(isValidText(123)).toBe(false)
  })

  it('rejects excessively long titles', () => {
    expect(isValidText('a'.repeat(201))).toBe(false)
  })
})

describe('Task creation', () => {
  it('creates an incomplete task for the user', async () => {
    const task = await createTask('tenant:user', {
      title: 'Study algorithms',
      course: 'Computer Science',
    })

    expect(task.userId).toBe('tenant:user')
    expect(task.title).toBe('Study algorithms')
    expect(task.completed).toBe(false)
    expect(db.send).toHaveBeenCalled()
  })
})

describe('Task completion', () => {
  it('uses one atomic write in the authenticated partition and detects only the false to true transition', async () => {
    const send = vi.mocked(db.send)
    const previous = { userId: 'tenant:owner', id: 'task-1', title: 'Original', completed: false }
    send.mockResolvedValueOnce({ Attributes: previous } as never)
    send.mockResolvedValueOnce({ Attributes: { ...previous, completed: true } } as never)

    const first = await updateTask('tenant:owner', 'task-1', { completed: true, title: ' Updated ' })
    const retry = await updateTask('tenant:owner', 'task-1', { completed: true })

    expect(first.task).toMatchObject({ id: 'task-1', title: 'Updated', completed: true })
    expect(first.completedNow).toBe(true)
    expect(retry.completedNow).toBe(false)
    expect(send).toHaveBeenLastCalledWith(expect.objectContaining({
      input: expect.objectContaining({
        Key: { userId: 'tenant:owner', id: 'task-1' },
        ConditionExpression: 'attribute_exists(id)',
        ReturnValues: 'ALL_OLD',
      }),
    }))
  })
})

describe('Authentication', () => {
  function makeEvent(
    claims: Record<string, string>,
  ): APIGatewayProxyEventV2WithJWTAuthorizer {
    return {
      requestContext: {
        authorizer: {
          jwt: {
            claims,
            scopes: [],
          },
        },
      },
    } as unknown as APIGatewayProxyEventV2WithJWTAuthorizer
  }

  it('accepts authorized user claims', () => {
    const event = makeEvent({
      tid: 'tenant',
      oid: 'user',
      scp: 'access_as_user',
    })

    expect(getUserId(event)).toBe('tenant:user')
  })

  it('rejects missing permission', () => {
    const event = makeEvent({
      tid: 'tenant',
      oid: 'user',
      scp: 'openid',
    })

    expect(getUserId(event)).toBeNull()
  })

  it('rejects missing identity', () => {
    const event = makeEvent({
      scp: 'access_as_user',
    })

    expect(getUserId(event)).toBeNull()
  })
})
