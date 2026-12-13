
import type {
  APIGatewayProxyEventV2WithJWTAuthorizer,
  APIGatewayProxyResultV2,
} from 'aws-lambda'

import { getUserId } from './auth'

import {
  getTasks,
  createTask,
  updateTask,
  deleteTask,
  isValidText,
} from './tasks'

import {
  getDocuments,
  deleteDocument,
  initializeUpload,
  getDocumentDownload,
  isValidDocument,
} from './documents'

import { trackEvent } from './analytics'

// HTTP response helper
function response(
  statusCode: number,
  body: unknown,
): APIGatewayProxyResultV2 {
  return {
    statusCode,

    headers: {
      'Content-Type': 'application/json',
    },

    body: JSON.stringify(body),
  }
}

// Main Lambda handler
export async function handler(
  event: APIGatewayProxyEventV2WithJWTAuthorizer,
): Promise<APIGatewayProxyResultV2> {

  try {

    // Authentication
    const userId = getUserId(event)

    if (!userId) {
      return response(401, {
        error: 'Unauthorized',
      })
    }

    const method = event.requestContext.http.method
    const path = event.rawPath
    const id = event.pathParameters?.id

    // =====================================
    // DOCUMENT MANAGEMENT
    // =====================================

    // GET /documents
    if (
      method === 'GET' &&
      path === '/documents'
    ) {
      const documents = await getDocuments(userId)

      return response(200, documents)
    }

    // POST /documents/upload
    if (
      method === 'POST' &&
      path === '/documents/upload'
    ) {
      let body: unknown

      try {
        const rawBody = event.isBase64Encoded
          ? Buffer.from(
              event.body ?? '',
              'base64',
            ).toString()
          : event.body ?? '{}'

        body = JSON.parse(rawBody)

      } catch {
        return response(400, {
          error: 'Invalid JSON body',
        })
      }

      if (!isValidDocument(body)) {
        return response(400, {
          error: 'Invalid file. Maximum size is 5 MB.',
        })
      }

      const upload = await initializeUpload(
        userId,
        body,
      )

      return response(201, upload)
    }

    if (method === 'DELETE' && id && path === `/documents/${id}`) {
      if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id)) {
        return response(404, { error: 'Document not found' })
      }
      const deleted = await deleteDocument(userId, id)
      return deleted
        ? response(200, { message: 'Document deleted' })
        : response(404, { error: 'Document not found' })
    }

    // GET /documents/{id}/download
    if (
      method === 'GET' &&
      path.startsWith('/documents/') &&
      path.endsWith('/download') &&
      id
    ) {
      const download = await getDocumentDownload(
        userId,
        id,
      )

      if (!download) {
        return response(404, {
          error: 'Document not found or not ready',
        })
      }

      return response(200, download)
    }

    // =====================================
    // TASK MANAGEMENT
    // =====================================

    // GET /tasks
    if (
      method === 'GET' &&
      path === '/tasks'
    ) {
      const tasks = await getTasks(userId)

      return response(200, tasks)
    }

    // POST /tasks or PUT /tasks/{id}
    if (
      method === 'POST' ||
      method === 'PUT'
    ) {
      let body

      try {
        const rawBody = event.isBase64Encoded
          ? Buffer.from(
              event.body ?? '',
              'base64',
            ).toString()
          : event.body ?? '{}'

        body = JSON.parse(rawBody)

      } catch {
        return response(400, {
          error: 'Invalid JSON body',
        })
      }

      if (
        !body ||
        typeof body !== 'object' ||
        Array.isArray(body)
      ) {
        return response(400, {
          error: 'Invalid request body',
        })
      }

      // POST /tasks
      if (
        method === 'POST' &&
        path === '/tasks'
      ) {
        if (
          !isValidText(body.title) ||
          !isValidText(body.course)
        ) {
          return response(400, {
            error: 'Valid title and course are required',
          })
        }

        const task = await createTask(userId, {
          title: body.title,
          course: body.course,
        })

        // Google Analytics custom event
        await trackEvent('task_created')

        return response(201, task)
      }

      // PUT /tasks/{id}
      if (
        method === 'PUT' &&
        path.startsWith('/tasks/') &&
        id
      ) {
        if (
          body.title !== undefined &&
          !isValidText(body.title)
        ) {
          return response(400, {
            error: 'Invalid title',
          })
        }

        if (
          body.course !== undefined &&
          !isValidText(body.course)
        ) {
          return response(400, {
            error: 'Invalid course',
          })
        }

        if (
          body.completed !== undefined &&
          typeof body.completed !== 'boolean'
        ) {
          return response(400, {
            error: 'Invalid completed value',
          })
        }

        if (
          body.title === undefined &&
          body.course === undefined &&
          body.completed === undefined
        ) {
          return response(400, {
            error: 'No fields to update',
          })
        }

        const { task, completedNow } = await updateTask(userId, id, {
          title: body.title,
          course: body.course,
          completed: body.completed,
        })

        // Google Analytics custom event
        if (completedNow) {
          await trackEvent('task_completed')
        }

        return response(200, task)
      }
    }

    // DELETE /tasks/{id}
    if (
      method === 'DELETE' &&
      path.startsWith('/tasks/') &&
      id
    ) {
      await deleteTask(userId, id)

      return response(200, {
        message: 'Task deleted',
      })
    }

    // Unknown endpoint
    return response(404, {
      error: 'Route not found',
    })

  } catch (error) {

    // DynamoDB conditional check error
    if (
      error instanceof Error &&
      error.name === 'ConditionalCheckFailedException'
    ) {
      return response(404, {
        error: event.rawPath.startsWith('/documents/') ? 'Document not found' : 'Task not found',
      })
    }

    // Unexpected server error
    console.error(
      'Request failed:',
      error instanceof Error
        ? error.name
        : 'UnknownError',
    )

    return response(500, {
      error: 'Internal server error',
    })
  }
}
