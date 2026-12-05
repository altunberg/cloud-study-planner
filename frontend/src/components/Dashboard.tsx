
import { useMsal } from '@azure/msal-react'

export default function Dashboard() {
  const { accounts } = useMsal()
  const user = accounts[0]

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">

      <h2 className="mb-2 text-2xl font-semibold">
        My Study Planner
      </h2>

      <p className="mb-8 text-sm text-gray-600">
        Welcome, {user?.name || user?.username}
      </p>

      <section className="mb-6 rounded-md border border-gray-200 bg-white p-6">

        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold">
            Study Tasks
          </h3>

          <button
            disabled
            className="rounded bg-blue-600 px-4 py-2 text-sm text-white disabled:opacity-50"
          >
            New task
          </button>
        </div>

        <table className="w-full text-left text-sm">
          <thead className="border-b border-gray-200 bg-gray-50">
            <tr>
              <th className="p-3 font-medium">Task</th>
              <th className="p-3 font-medium">Course</th>
              <th className="p-3 font-medium">Status</th>
            </tr>
          </thead>

          <tbody>
            <tr>
              <td
                colSpan={3}
                className="p-6 text-center text-gray-500"
              >
                No tasks available.
              </td>
            </tr>
          </tbody>
        </table>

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
