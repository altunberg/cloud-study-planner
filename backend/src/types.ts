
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
