
import { useEffect, useRef, useState } from 'react'
import { useMsal } from '@azure/msal-react'

import {
  getDocuments,
  uploadDocument,
  downloadDocument,
  deleteDocument,
} from '../api/documents'

import type {
  StudyDocument,
  DocumentStatus,
} from '../api/documents'

const MAX_FILE_SIZE = 5 * 1024 * 1024
const PROCESSING_POLL_INTERVAL_MS = 5000
const PROCESSING_WATCH_MS = 120_000

const ALLOWED_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
]

function formatSize(size: number): string {
  if (size < 1024) {
    return `${size} B`
  }

  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`
  }

  return `${(size / (1024 * 1024)).toFixed(2)} MB`
}

function statusClass(status: DocumentStatus): string {
  switch (status) {
    case 'READY':
      return 'text-green-700'

    case 'FAILED':
      return 'text-red-600'

    case 'PROCESSING':
      return 'text-blue-600'

    default:
      return 'text-amber-600'
  }
}

export default function Documents() {
  const { instance, accounts } = useMsal()
  const account = accounts[0]

  const [documents, setDocuments] =
    useState<StudyDocument[]>([])

  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)

  const [downloadingId, setDownloadingId] =
    useState<string | null>(null)

  const removed = useRef(new Set<string>())
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const busy = uploading || !!downloadingId || !!deletingId
  const [error, setError] = useState('')
  const [watch, setWatch] = useState<{ until: number; uploaded?: StudyDocument } | null>(null)
  const [watching, setWatching] = useState(false)

  const hasPending = documents.some(
    document =>
      document.status === 'PENDING' ||
      document.status === 'PROCESSING',
  )

  // Load documents and refresh processing status
  useEffect(() => {
    if (!account) return

    let active = true
    let timer: number | undefined

    async function refresh() {
      if (!active || !account) return

      try {
        const result = (await getDocuments(instance, account)).filter(item => !removed.current.has(item.id))
        if (!active) return

        const uploaded = watch?.uploaded && !removed.current.has(watch.uploaded.id) ? watch.uploaded : undefined
        const visibleDocuments = uploaded && !result.some(item => item.id === uploaded.id)
          ? [uploaded, ...result]
          : result
        setDocuments(visibleDocuments)
        if (watch && visibleDocuments.some(item =>
          (!uploaded || item.id === uploaded.id) &&
          (item.status === 'PENDING' || item.status === 'PROCESSING'),
        )) {
          scheduleRefresh()
        } else {
          setWatching(false)
        }
      } catch (error) {
        if (active) {
          setWatching(false)
          setError(error instanceof Error ? error.message : 'Could not load documents')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    function scheduleRefresh() {
      const watchUntil = watch?.until ?? 0
      const remaining = watchUntil - Date.now()
      if (remaining <= 0) {
        setWatching(false)
        return
      }

      timer = window.setTimeout(() => {
        if (Date.now() >= watchUntil) {
          setWatching(false)
        } else if (document.visibilityState === 'visible') {
          void refresh()
        } else {
          scheduleRefresh()
        }
      }, Math.min(PROCESSING_POLL_INTERVAL_MS, remaining))
    }

    void refresh()

    return () => {
      active = false
      if (timer !== undefined) window.clearTimeout(timer)
    }
  }, [instance, account, watch])

  function watchProcessing(uploaded?: StudyDocument) {
    setError('')
    setWatching(true)
    setWatch({ until: Date.now() + PROCESSING_WATCH_MS, uploaded })
  }

  async function handleUpload(file: File) {
    if (!account || uploading) return

    setError('')

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Only PDF, PNG and JPEG files are allowed.')
      return
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      setError('File size must be between 1 byte and 5 MB.')
      return
    }

    setUploading(true)

    try {
      const uploaded = await uploadDocument(
        instance,
        account,
        file,
      )

      setDocuments(previous => [
        uploaded,
        ...previous.filter(
          item => item.id !== uploaded.id,
        ),
      ])
      watchProcessing(uploaded)

    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Upload failed',
      )
    } finally {
      setUploading(false)
    }
  }

  async function handleDownload(id: string) {
    if (!account || downloadingId) return

    setDownloadingId(id)
    setError('')

    try {
      const url = await downloadDocument(
        instance,
        account,
        id,
      )

      // The server signs an attachment response. Keep its URL out of DOM links.
      window.location.assign(url)

    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Download failed',
      )
    } finally {
      setDownloadingId(null)
    }
  }

  async function handleDelete(file: StudyDocument) {
    if (!account || busy) return
    if (!window.confirm(`Permanently delete “${file.fileName}”? This cannot be undone.`)) return

    setDeletingId(file.id)
    setError('')
    try {
      await deleteDocument(instance, account, file.id)
      // A previously started poll can still return the deleted row.
      removed.current.add(file.id)
      setDocuments(previous => previous.filter(item => item.id !== file.id))
    } catch {
      setError('Could not confirm deletion. Refresh the page and try again if the file is still listed.')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <section className="panel">
      <h3 className="mb-5 text-xl font-semibold">Study files</h3>
      <label className="relative mb-4 flex flex-col items-center gap-1 rounded-xl border border-dashed border-teal-600 bg-teal-50/50 py-5 text-sm hover:bg-teal-50 focus-within:ring-2 focus-within:ring-teal-700">
        <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 16V3m-5 5 5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>
        </svg>
        <strong>{uploading ? 'Uploading…' : 'Upload file'}</strong>
        <span className="text-xs text-gray-600">PDF, PNG or JPEG · Up to 5 MB</span>
        <input type="file" accept=".pdf,.png,.jpg,.jpeg" disabled={busy || loading}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-wait"
          onChange={event => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file) void handleUpload(file)
          }} />
      </label>
      {error && <p role="alert" className="mb-4 text-sm text-red-700">{error}</p>}
      {hasPending && (watching
        ? <p role="status" className="mb-3 text-sm text-gray-600">Checking document processing status…</p>
        : <button className="action" onClick={() => watchProcessing()}>Check document status</button>)}
      {!documents.length && !error && <p className="empty">{loading ? 'Loading files…' : 'Keep lecture notes and handouts here.'}</p>}
      <ul>
        {documents.map(file => (
          <li key={file.id} className="entry">
            <div className="flex items-start gap-3">
              <span className="rounded-md bg-amber-100 px-2 py-2.5 text-xs font-semibold text-amber-900">
                {file.contentType.split('/')[1]?.toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="break-all text-sm font-medium">{file.fileName}</p>
                <p className="mt-1 text-xs text-gray-600">
                  {formatSize(file.size)} · <span className={statusClass(file.status)}>{file.status}</span>
                </p>
                <div className="mt-1 flex flex-wrap gap-x-5">
                  <button disabled={file.status !== 'READY' || busy} className="action"
                    aria-label={`Download ${file.fileName}`} onClick={() => void handleDownload(file.id)}>
                    {downloadingId === file.id ? 'Downloading…' : 'Download'}
                  </button>
                  <button disabled={busy} className="action danger" aria-label={`Delete ${file.fileName}`}
                    onClick={() => void handleDelete(file)}>
                    {deletingId === file.id ? 'Deleting…' : 'Delete'}
                  </button>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
