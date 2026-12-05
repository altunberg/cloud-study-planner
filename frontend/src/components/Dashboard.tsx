
import { useEffect, useState } from 'react'
import { useMsal } from '@azure/msal-react'

import {
  getTasks,
  createTask,
  updateTask,
  deleteTask,
} from '../api/tasks'

import type { Task } from '../api/tasks'

export default function Dashboard() {
  const { instance, accounts } = useMsal()
  const account = accounts[0]

  const [tasks, setTasks] = useState<Task[]>([])

  const [title, setTitle] = useState('')
  const [course, setCourse] = useState('')

  const [editingId, setEditingId] = useState<string | null>(null)

  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  
useEffect(() => {
  if (!account) return

  let active = true

  getTasks(instance, account)
    .then((result) => {
      if (!active) return

      setTasks(result)
      setError('')
    })
    .catch((error: unknown) => {
      if (!active) return

      setError(
        error instanceof Error
          ? error.message
          : 'Could not load tasks',
      )
    })
    .finally(() => {
      if (active) {
        setLoading(false)
      }
    })

  return () => {
    active = false
  }
}, [instance, account])

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()

    if (!account || !title.trim() || !course.trim()) {
      return
    }

    setBusy(true)
    setError('')

    try {
      if (editingId) {
        const updated = await updateTask(
          instance,
          account,
          editingId,
          {
            title: title.trim(),
            course: course.trim(),
          },
        )

        setTasks(previous =>
          previous.map(task =>
            task.id === editingId ? updated : task,
          ),
        )
      } else {
        const created = await createTask(
          instance,
          account,
          {
            title: title.trim(),
            course: course.trim(),
          },
        )

        setTasks(previous => [...previous, created])
      }

      setTitle('')
      setCourse('')
      setEditingId(null)

    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Could not save task',
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleToggle(task: Task) {
    if (!account) return

    setBusy(true)
    setError('')

    try {
      const updated = await updateTask(
        instance,
        account,
        task.id,
        {
          completed: !task.completed,
        },
      )

      setTasks(previous =>
        previous.map(item =>
          item.id === task.id ? updated : item,
        ),
      )
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Could not update task',
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete(id: string) {
    if (!account) return

    if (!window.confirm('Delete this task?')) {
      return
    }

    setBusy(true)
    setError('')

    try {
      await deleteTask(instance, account, id)

      setTasks(previous =>
        previous.filter(task => task.id !== id),
      )

      if (editingId === id) {
        cancelEdit()
      }

    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Could not delete task',
      )
    } finally {
      setBusy(false)
    }
  }

  function startEdit(task: Task) {
    setEditingId(task.id)
    setTitle(task.title)
    setCourse(task.course)
  }

  function cancelEdit() {
    setEditingId(null)
    setTitle('')
    setCourse('')
  }

  const completed = tasks.filter(
    task => task.completed,
  ).length

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">

      <h2 className="mb-2 text-2xl font-semibold">
        My Study Planner
      </h2>

      <p className="mb-6 text-sm text-gray-600">
        Welcome, {account?.name || account?.username}
      </p>

      <div className="mb-6 grid grid-cols-3 gap-4">

        <div className="rounded-md border border-gray-200 bg-white p-4">
          <p className="text-sm text-gray-500">
            Total tasks
          </p>
          <p className="mt-2 text-2xl font-semibold">
            {tasks.length}
          </p>
        </div>

        <div className="rounded-md border border-gray-200 bg-white p-4">
          <p className="text-sm text-gray-500">
            Pending
          </p>
          <p className="mt-2 text-2xl font-semibold">
            {tasks.length - completed}
          </p>
        </div>

        <div className="rounded-md border border-gray-200 bg-white p-4">
          <p className="text-sm text-gray-500">
            Completed
          </p>
          <p className="mt-2 text-2xl font-semibold">
            {completed}
          </p>
        </div>

      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      <section className="mb-6 rounded-md border border-gray-200 bg-white p-6">

        <h3 className="mb-4 text-lg font-semibold">
          Study Tasks
        </h3>

        <form
          onSubmit={handleSubmit}
          className="mb-6 flex flex-col gap-3 md:flex-row md:items-end"
        >

          <div className="flex-1">
            <label
              htmlFor="task-title"
              className="mb-1 block text-sm"
            >
              Task title
            </label>

            <input
              id="task-title"
              value={title}
              onChange={event => setTitle(event.target.value)}
              required
              maxLength={200}
              disabled={busy}
              placeholder="Enter task title"
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex-1">
            <label
              htmlFor="task-course"
              className="mb-1 block text-sm"
            >
              Course
            </label>

            <input
              id="task-course"
              value={course}
              onChange={event => setCourse(event.target.value)}
              required
              maxLength={200}
              disabled={busy}
              placeholder="Enter course"
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={busy || loading}
            className="rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {editingId ? 'Save changes' : 'Add task'}
          </button>

          {editingId && (
            <button
              type="button"
              onClick={cancelEdit}
              disabled={busy}
              className="rounded border border-gray-300 px-4 py-2 text-sm"
            >
              Cancel
            </button>
          )}

        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">

            <thead className="border-b border-gray-200 bg-gray-50">
              <tr>
                <th className="p-3 font-medium">Task</th>
                <th className="p-3 font-medium">Course</th>
                <th className="p-3 font-medium">Status</th>
                <th className="p-3 font-medium">Actions</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan={4} className="p-6 text-center text-gray-500">
                    Loading tasks...
                  </td>
                </tr>
              ) : tasks.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-6 text-center text-gray-500">
                    No tasks available.
                  </td>
                </tr>
              ) : (
                tasks.map(task => (
                  <tr
                    key={task.id}
                    className="border-b border-gray-100"
                  >

                    <td className="p-3">
                      <label className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={task.completed}
                          disabled={busy}
                          onChange={() => void handleToggle(task)}
                        />

                        <span className={
                          task.completed
                            ? 'text-gray-500 line-through'
                            : ''
                        }>
                          {task.title}
                        </span>
                      </label>
                    </td>

                    <td className="p-3">
                      {task.course}
                    </td>

                    <td className="p-3">
                      <span className={
                        task.completed
                          ? 'text-green-700'
                          : 'text-gray-500'
                      }>
                        {task.completed ? 'Completed' : 'Pending'}
                      </span>
                    </td>

                    <td className="p-3">
                      <div className="flex gap-3">
                        <button
                          disabled={busy}
                          onClick={() => startEdit(task)}
                          className="text-blue-600 hover:underline"
                        >
                          Edit
                        </button>

                        <button
                          disabled={busy}
                          onClick={() => void handleDelete(task.id)}
                          className="text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </td>

                  </tr>
                ))
              )}

            </tbody>

          </table>
        </div>

      </section>

      <section className="rounded-md border border-gray-200 bg-white p-6">

        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold">
            Documents
          </h3>

          <button
            disabled
            className="rounded border border-gray-300 px-4 py-2 text-sm disabled:opacity-50"
          >
            Upload file
          </button>
        </div>

        <p className="py-6 text-center text-sm text-gray-500">
          No documents uploaded.
        </p>

      </section>

    </main>
  )
}
