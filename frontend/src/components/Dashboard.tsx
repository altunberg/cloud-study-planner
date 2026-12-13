
import { useEffect, useState } from 'react'
import { useMsal } from '@azure/msal-react'

import {
  getTasks,
  createTask,
  updateTask,
  deleteTask,
} from '../api/tasks'

import type { Task } from '../api/tasks'

import Documents from './Documents'

export default function Dashboard() {
  const { instance, accounts } = useMsal()
  const account = accounts[0]

  const [tasks, setTasks] = useState<Task[]>([])

  const [title, setTitle] = useState('')
  const [course, setCourse] = useState('')

  const [editingId, setEditingId] =
    useState<string | null>(null)

  const [filter, setFilter] = useState<'All' | 'To do' | 'Done'>('All')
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

        setTasks(previous => [created, ...previous])
        setFilter('All')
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
    document.getElementById('task-title')?.focus()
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

  const visible = tasks.filter(task =>
    filter === 'All' || task.completed === (filter === 'Done'),
  )
  const progress = tasks.length ? Math.round(completed * 100 / tasks.length) : 0

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-6 sm:py-10">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="mb-1 text-sm font-medium text-teal-800">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
          <h2 className="text-3xl font-semibold tracking-tight">My study plan</h2>
        </div>
        <div className="w-full sm:w-72">
          <div className="mb-2 flex justify-between text-sm">
            <span>{loading ? 'Loading tasks…' : `${completed} of ${tasks.length} tasks done`}</span>
            <strong>{progress}%</strong>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[#dce5dc]">
            <div className="h-full rounded-full bg-teal-700 transition-all" style={{ width: progress + '%' }} />
          </div>
        </div>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[1.65fr_1fr]">
        <section className="panel">
          <h3 className="mb-5 text-xl font-semibold">{editingId ? 'Edit task' : 'Study tasks'}</h3>
          {error && <p role="alert" className="mb-3 text-sm text-red-700">{error}</p>}
          <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-3 text-sm">
            <label className="min-w-0 grow-[2] basis-44">Task title
              <input id="task-title" required maxLength={200} disabled={busy} value={title}
                onChange={event => setTitle(event.target.value)} placeholder="Review lecture notes" />
            </label>
            <label className="min-w-0 grow basis-32">Course
              <input required maxLength={200} disabled={busy} value={course}
                onChange={event => setCourse(event.target.value)} placeholder="Calculus" />
            </label>
            <button className="primary" disabled={busy || loading}>{editingId ? 'Save changes' : '+ Add task'}</button>
            {editingId && <button type="button" disabled={busy} onClick={cancelEdit}>Cancel</button>}
          </form>
          <div className="mt-6 mb-2 flex gap-1 text-sm" role="group" aria-label="Filter tasks">
            {(['All', 'To do', 'Done'] as const).map(option => (
              <button key={option} aria-pressed={filter === option} onClick={() => setFilter(option)}
                className="rounded-full px-3 py-1.5 hover:bg-stone-100 aria-pressed:bg-teal-100 aria-pressed:text-teal-950">
                {option}
              </button>
            ))}
          </div>
          {!visible.length && !error && <p className="empty">
            {loading ? 'Loading tasks…' : !tasks.length ? 'Add your first task to start planning.'
              : filter === 'Done' ? 'Completed tasks will appear here.' : 'All caught up!'}
          </p>}
          <ul>
            {visible.map(task => (
              <li className="entry flex items-center gap-3" key={task.id}>
                <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                  <input type="checkbox" checked={task.completed} disabled={busy}
                    className="size-5 shrink-0 accent-teal-700" onChange={() => void handleToggle(task)} />
                  <span className="min-w-0 break-all">
                    <span className={task.completed ? 'text-gray-500 line-through' : 'font-medium'}>{task.title}</span>
                    <span className="mt-1 block text-xs text-teal-800">{task.course}</span>
                  </span>
                </label>
                <button disabled={busy} onClick={() => startEdit(task)} className="action">Edit</button>
                <button disabled={busy} onClick={() => void handleDelete(task.id)} className="action danger">Delete</button>
              </li>
            ))}
          </ul>
        </section>
        <Documents />
      </div>
    </main>
  )
}
