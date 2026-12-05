
import type {
  IPublicClientApplication,
  AccountInfo,
} from '@azure/msal-browser'

import { apiRequest } from './client'

export interface Task {
  userId: string
  id: string
  title: string
  course: string
  completed: boolean
  createdAt: string
  updatedAt: string
}

export interface TaskInput {
  title: string
  course: string
}

export interface UpdateTaskInput {
  title?: string
  course?: string
  completed?: boolean
}

export function getTasks(
  instance: IPublicClientApplication,
  account: AccountInfo,
) {
  return apiRequest<Task[]>(
    instance,
    account,
    '/tasks',
  )
}

export function createTask(
  instance: IPublicClientApplication,
  account: AccountInfo,
  input: TaskInput,
) {
  return apiRequest<Task>(
    instance,
    account,
    '/tasks',
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
  )
}

export function updateTask(
  instance: IPublicClientApplication,
  account: AccountInfo,
  id: string,
  input: UpdateTaskInput,
) {
  return apiRequest<Task>(
    instance,
    account,
    `/tasks/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(input),
    },
  )
}

export function deleteTask(
  instance: IPublicClientApplication,
  account: AccountInfo,
  id: string,
) {
  return apiRequest<{ message: string }>(
    instance,
    account,
    `/tasks/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    },
  )
}
