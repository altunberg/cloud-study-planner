
function App() {
  return (
    <div className="flex min-h-screen flex-col bg-gray-50 text-gray-900">

      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <h1 className="text-lg font-semibold">
            Study Planner
          </h1>

          <span className="text-sm text-gray-500">
            Sign in
          </span>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">

        <section className="w-full max-w-sm rounded-md border border-gray-200 bg-white p-8">

          <h2 className="mb-3 text-2xl font-semibold">
            Sign in
          </h2>

          <p className="mb-6 text-sm leading-relaxed text-gray-600">
            Sign in to manage your study tasks and documents.
          </p>

          <button
            type="button"
            className="w-full rounded bg-blue-600 px-4 py-3 text-sm font-medium text-white hover:bg-blue-700"
          >
            Sign in with Microsoft
          </button>

        </section>

      </main>

      <footer className="border-t border-gray-200 bg-white py-4 text-center text-xs text-gray-500">
        Study Planner · Cloud Computing Project
      </footer>

    </div>
  )
}

export default App
