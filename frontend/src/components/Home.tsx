import studyDesk from '../assets/study-desk.svg'

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
      <img src={studyDesk} alt="" width="448" height="171" className="mb-8 w-full max-w-sm" />
      <h2 className="text-4xl font-semibold tracking-tight sm:text-5xl">Study Planner</h2>
      <p className="mt-4 max-w-sm leading-7 text-slate-600">
        Keep track of assignments by course and save your lecture notes alongside them.
      </p>
      <a href="?signin" className="primary mt-7 inline-flex items-center justify-center px-12">
        Sign in
      </a>
    </main>
  )
}
