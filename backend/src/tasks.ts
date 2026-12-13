
import { randomUUID } from 'node:crypto'

import {
  QueryCommand,
  PutCommand,
  UpdateCommand,
  DeleteCommand,
} from '@aws-sdk/lib-dynamodb'

import { db, TASKS_TABLE } from './database'

import type {
  Task,
  CreateTaskInput,
  UpdateTaskInput,
} from './types'

export function isValidText(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.trim().length > 0 &&
    value.trim().length <= 200
  )
}

// List tasks
export async function getTasks(
  userId: string,
): Promise<Task[]> {
  const tasks: Task[] = []
  let lastKey: Record<string, unknown> | undefined

  do {
    const result = await db.send(
      new QueryCommand({
        TableName: TASKS_TABLE,

        KeyConditionExpression: 'userId = :userId',

        ExpressionAttributeValues: {
          ':userId': userId,
        },

        ExclusiveStartKey: lastKey,
      }),
    )

    tasks.push(...((result.Items ?? []) as Task[]))
    lastKey = result.LastEvaluatedKey
  } while (lastKey)

  return tasks
}

// Create task
export async function createTask(
  userId: string,
  input: CreateTaskInput,
): Promise<Task> {
  const now = new Date().toISOString()

  const task: Task = {
    userId,
    id: randomUUID(),
    title: input.title.trim(),
    course: input.course.trim(),
    completed: false,
    createdAt: now,
    updatedAt: now,
  }

  await db.send(
    new PutCommand({
      TableName: TASKS_TABLE,
      Item: task,
      ConditionExpression: 'attribute_not_exists(id)',
    }),
  )

  return task
}

// Update task
export async function updateTask(
  userId: string,
  id: string,
  input: UpdateTaskInput,
): Promise<{ task: Task; completedNow: boolean }> {
  const updates: string[] = []

  const names: Record<string, string> = {
    '#updatedAt': 'updatedAt',
  }

  const updatedAt = new Date().toISOString()
  const values: Record<string, string | boolean> = { ':updatedAt': updatedAt }

  if (input.title !== undefined) {
    updates.push('#title = :title')
    names['#title'] = 'title'
    values[':title'] = input.title.trim()
  }

  if (input.course !== undefined) {
    updates.push('#course = :course')
    names['#course'] = 'course'
    values[':course'] = input.course.trim()
  }

  if (input.completed !== undefined) {
    updates.push('#completed = :completed')
    names['#completed'] = 'completed'
    values[':completed'] = input.completed
  }

  updates.push('#updatedAt = :updatedAt')

  const result = await db.send(
    new UpdateCommand({
      TableName: TASKS_TABLE,

      Key: {
        userId,
        id,
      },

      UpdateExpression: `SET ${updates.join(', ')}`,

      ExpressionAttributeNames: names,
      ExpressionAttributeValues: values,

      ConditionExpression: 'attribute_exists(id)',

      ReturnValues: 'ALL_OLD',
    }),
  )

  // DynamoDB returns the pre-update item from this same atomic write.
  const previous = result.Attributes as Task
  return {
    task: {
      ...previous,
      title: input.title?.trim() ?? previous.title,
      course: input.course?.trim() ?? previous.course,
      completed: input.completed ?? previous.completed,
      updatedAt,
    },
    completedNow: previous.completed === false && input.completed === true,
  }
}

// Delete task
export async function deleteTask(
  userId: string,
  id: string,
): Promise<void> {
  await db.send(
    new DeleteCommand({
      TableName: TASKS_TABLE,

      Key: {
        userId,
        id,
      },

      ConditionExpression: 'attribute_exists(id)',
    }),
  )
}
