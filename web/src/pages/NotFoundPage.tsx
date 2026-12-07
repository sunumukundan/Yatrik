import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'

export function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
      <div className="rounded-full bg-ink-100 p-4">
        <Compass className="h-7 w-7 text-ink-400" aria-hidden />
      </div>
      <div>
        <h1 className="text-xl font-semibold text-ink-900">Page not found</h1>
        <p className="mt-1 text-sm text-ink-500">
          That screen does not exist. It may have moved.
        </p>
      </div>
      <Link to="/" className="btn-primary">
        Back to the dashboard
      </Link>
    </div>
  )
}
