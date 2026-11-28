import { useState } from 'react'
import { ArrowLeft, FileAudio, FileText, UploadCloud } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_MB, ROUTES } from '../constants.js'
import { uploadLecture } from '../services/learning.js'
import { errorMessage } from '../services/api.js'
import { formatFileSize } from '../utils/formatters.js'
import { Button, FormField, InlineMessage } from '../components/ui.jsx'
import { PageHeading } from '../components/StudyComponents.jsx'

const ACCEPTED = new Set(['.pdf', '.mp3', '.wav'])

export default function UploadLecturePage() {
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [subject, setSubject] = useState('')
  const [file, setFile] = useState(null)
  const [error, setError] = useState('')
  const [progress, setProgress] = useState(0)
  const [loading, setLoading] = useState(false)

  function chooseFile(event) {
    const selected = event.target.files?.[0] || null
    setError('')
    if (!selected) { setFile(null); return }
    const extension = `.${selected.name.split('.').pop().toLowerCase()}`
    if (!ACCEPTED.has(extension)) { setError('Choose a PDF slide deck or MP3/WAV audio recording.'); event.target.value = ''; setFile(null); return }
    if (selected.size > MAX_UPLOAD_BYTES) { setError(`Choose a file smaller than ${MAX_UPLOAD_MB} MB.`); event.target.value = ''; setFile(null); return }
    setFile(selected)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (!file) { setError('Choose a PDF, MP3, or WAV file.'); return }
    setLoading(true)
    setProgress(0)
    const payload = new FormData()
    payload.append('title', title.trim())
    payload.append('subject', subject.trim())
    payload.append('file', file)
    try {
      const response = await uploadLecture(payload, setProgress)
      navigate(ROUTES.lecture(response.lecture._id), { replace: true })
    } catch (requestError) {
      setError(errorMessage(requestError, 'The lecture could not be uploaded. Check the file and try again.'))
      setLoading(false)
    }
  }

  return <>
    <Link to={ROUTES.lectures} className="mb-4 inline-flex items-center gap-1.5 text-sm font-bold text-graphite hover:text-denim"><ArrowLeft className="size-4" aria-hidden="true"/>Back to lectures</Link>
    <PageHeading title="Upload a lecture" description="Add your slides or a recording. You can leave the page while study materials are being prepared." />
    <form onSubmit={handleSubmit} className="max-w-[640px]" noValidate>
      {error && <InlineMessage variant="error" className="mb-5">{error}</InlineMessage>}
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="lecture-title" label="Lecture title" value={title} onChange={(event) => setTitle(event.target.value)} required maxLength={160} placeholder="e.g. Cell biology — week 3" />
        <FormField id="lecture-subject" label="Subject" value={subject} onChange={(event) => setSubject(event.target.value)} required maxLength={100} placeholder="e.g. Biology" />
      </div>
      <label htmlFor="lecture-file" className="mt-6 grid cursor-pointer place-items-center rounded-card border border-dashed border-[#b9c8da] bg-recessed px-4 py-8 text-center transition-colors hover:border-denim-soft">
        <UploadCloud className="mb-3 size-6 text-denim" strokeWidth={1.6} aria-hidden="true" />
        <span className="text-sm font-extrabold text-ink">{file ? 'Choose a different file' : 'Choose a lecture file'}</span>
        <span className="mt-1 text-sm text-muted">PDF, MP3, or WAV · up to {MAX_UPLOAD_MB} MB</span>
        <input id="lecture-file" type="file" accept=".pdf,.mp3,.wav,application/pdf,audio/mpeg,audio/wav,audio/x-wav" className="sr-only" onChange={chooseFile} disabled={loading} aria-describedby="file-help" />
      </label>
      <p id="file-help" className="mt-2 text-sm text-muted">Scanned PDFs may need OCR. Audio processing requires a configured transcription service.</p>
      {file && <div className="mt-4 flex items-center gap-3 rounded-control border border-border bg-white px-3.5 py-3">
        {file.name.toLowerCase().endsWith('.pdf') ? <FileText className="size-5 shrink-0 text-graphite" aria-hidden="true"/> : <FileAudio className="size-5 shrink-0 text-graphite" aria-hidden="true"/>}
        <span className="min-w-0 flex-1 truncate text-sm font-bold text-ink">{file.name}</span><span className="shrink-0 font-mono text-xs text-muted">{formatFileSize(file.size)}</span>
      </div>}
      {loading && <div className="mt-4" aria-live="polite"><div className="mb-1.5 flex justify-between text-sm"><span className="font-semibold text-ink">Uploading file</span><span className="font-mono text-muted">{progress}%</span></div><progress aria-label="Upload progress" max="100" value={progress} className="h-1.5 w-full accent-denim" /></div>}
      <div className="mt-6"><Button type="submit" size="lg" loading={loading} disabled={loading || !title.trim() || !subject.trim() || !file}><UploadCloud className="size-4" aria-hidden="true"/>Upload lecture</Button></div>
    </form>
  </>
}
