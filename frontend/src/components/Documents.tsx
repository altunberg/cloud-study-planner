
import { useEffect, useState } from 'react'
import { useMsal } from '@azure/msal-react'

import {
  getDocuments,
  uploadDocument,
  downloadDocument,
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
        const result = await getDocuments(instance, account)
        if (!active) return

        const uploaded = watch?.uploaded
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

  return (
    <section className="rounded-md border border-gray-200 bg-white p-6">

      <div className="mb-4 flex items-center justify-between gap-4">

        <div>
          <h3 className="text-lg font-semibold">
            Documents
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            PDF, PNG or JPEG Â· Maximum 5 MB
          </p>
        </div>

        <label
          className={
            'rounded border border-gray-300 px-4 py-2 text-sm ' +
            (uploading
              ? 'cursor-not-allowed opacity-50'
              : 'cursor-pointer hover:bg-gray-50')
          }
        >
          {uploading ? 'Uploading...' : 'Upload file'}

          <input
            type="file"
            accept=".pdf,.png,.jpg,.jpeg"
            disabled={uploading || loading}
            className="hidden"
            onChange={event => {
              const file = event.target.files?.[0]

              event.target.value = ''

              if (file) {
                void handleUpload(file)
              }
            }}
          />
        </label>

      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {hasPending && watching && (
        <p className="mb-4 text-sm text-gray-500">
          Checking document processing status...
        </p>
      )}

      {hasPending && !watching && (
        <div className="mb-4 text-sm text-gray-500">
          <p>Some uploads are still pending. Check their status again when ready.</p>
          <button type="button" className="mt-1 underline" onClick={() => watchProcessing()}>
            Check document status
          </button>
        </div>
      )}

      <div className="overflow-x-auto">

        <table className="w-full text-left text-sm">

          <thead className="border-b border-gray-200 bg-gray-50">
            <tr>
              <th className="p-3 font-medium">
                File name
              </th>

              <th className="p-3 font-medium">
                Size
              </th>

              <th className="p-3 font-medium">
                Status
              </th>

              <th className="p-3 font-medium">
                Actions
              </th>
            </tr>
          </thead>

          <tbody>

            {loading ? (
              <tr>
                <td
                  colSpan={4}
                  className="p-6 text-center text-gray-500"
                >
                  Loading documents...
                </td>
              </tr>

            ) : documents.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className="p-6 text-center text-gray-500"
                >
                  {error
                    ? 'Unable to load documents.'
                    : 'No documents uploaded.'}
                </td>
              </tr>

            ) : (
              documents.map(document => (
                <tr
                  key={document.id}
                  className="border-b border-gray-100"
                >

                  <td className="p-3">
                    {document.fileName}
                  </td>

                  <td className="p-3">
                    {formatSize(document.size)}
                  </td>

                  <td className="p-3">
                    <span
                      className={statusClass(document.status)}
                    >
                      {document.status}
                    </span>
                  </td>

                  <td className="p-3">

                    <button
                      disabled={
                        document.status !== 'READY' ||
                        downloadingId !== null
                      }
                      onClick={() =>
                        void handleDownload(document.id)
                      }
                      className="text-blue-600 hover:underline disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {downloadingId === document.id
                        ? 'Downloading...'
                        : 'Download'}
                    </button>

                  </td>

                </tr>
              ))
            )}

          </tbody>

        </table>

      </div>

    </section>
  )
}
