
export interface Task {
  userId: string
  id: string
  title: string
  course: string
  completed: boolean
  createdAt: string
  updatedAt: string
}

export interface CreateTaskInput {
  title: string
  course: string
}

export interface UpdateTaskInput {
  title?: string
  course?: string
  completed?: boolean
}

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

export interface UploadDocumentInput {
  fileName: string
  contentType: string
  size: number
}
