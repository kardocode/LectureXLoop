import { useState } from 'react'
import { ArrowUpRight, CalendarDays, FileAudio, FileText } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ROUTES } from '../constants.js'
import { formatDate } from '../utils/formatters.js'
import { splitSummaryParagraphs } from '../utils/summary.js'

export function PageHeading({ title, description, action }) {
  return <div className="mb-7 flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-[26px] font-extrabold leading-tight tracking-[-0.04em] text-ink sm:text-[30px]">{title}</h1>{description && <p className="mt-2 max-w-2xl text-[15px] leading-6 text-muted">{description}</p>}</div>{action}</div>
}

export function StatusLabel({ status }) {
  const colors = { uploaded: 'bg-[#f5f6f8] text-graphite', processing: 'bg-[#f4f8fd] text-denim', completed: 'bg-[#f3f8f4] text-[#315b42]', failed: 'bg-[#fff7fa] text-error-rose' }
  const labels = { uploaded: 'Uploaded', processing: 'Processing', completed: 'Completed', failed: 'Failed' }
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${colors[status] || colors.uploaded}`}><span className={`size-1.5 rounded-full ${status === 'completed' ? 'bg-[#568466]' : status === 'failed' ? 'bg-error-rose' : status === 'processing' ? 'bg-denim-soft' : 'bg-[#858995]'}`} aria-hidden="true" />{labels[status] || 'Uploaded'}</span>
}

export function LectureRow({ lecture }) {
  const Icon = lecture.fileType === 'audio' ? FileAudio : FileText
  return <Link to={ROUTES.lecture(lecture._id)} className="group flex items-start gap-3.5 border-b border-border/80 py-4 last:border-b-0 focus-visible:rounded-control">
    <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg bg-recessed text-graphite"><Icon className="size-[18px]" strokeWidth={1.6} aria-hidden="true" /></span>
    <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-x-2 gap-y-1"><span className="truncate text-[15px] font-extrabold text-ink group-hover:text-denim">{lecture.title}</span><StatusLabel status={lecture.processingStatus} /></span><span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted"><span>{lecture.subject}</span><span className="inline-flex items-center gap-1"><CalendarDays className="size-3.5" aria-hidden="true" />{formatDate(lecture.createdAt)}</span></span></span>
    <ArrowUpRight className="mt-1 size-4 shrink-0 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-denim" aria-hidden="true" />
  </Link>
}

export function TopicTag({ children }) {
  return <span className="inline-flex rounded-full border border-[#dbe5f1] bg-[#f7f9fc] px-2.5 py-1 text-xs font-semibold text-graphite">{children}</span>
}

export function SummaryContent({ summary }) {
  const paragraphs = splitSummaryParagraphs(summary)
  if (!paragraphs.length) return <p className="text-sm text-muted">No summary was included in the generated material.</p>
  return <div className="max-w-3xl rounded-card border border-border bg-recessed px-5 py-5 sm:px-6 sm:py-6">
    <div className="space-y-4 text-base leading-8 text-ink sm:text-[17px]">{paragraphs.map((paragraph, index) => <p key={`${index}-${paragraph.slice(0, 24)}`}>{paragraph}</p>)}</div>
  </div>
}

export function Flashcard({ card, index }) {
  const [revealed, setRevealed] = useState(false)
  return <article className="border-b border-border py-4 last:border-b-0">
    <p className="text-[15px] font-bold leading-6 text-ink"><span className="mr-2 font-mono text-xs font-medium text-muted">{String(index + 1).padStart(2, '0')}</span>{card.question}</p>
    {revealed && <p className="mt-3 rounded-control bg-recessed px-3.5 py-3 text-[15px] leading-6 text-graphite" aria-live="polite"><span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-muted">Answer</span>{card.answer}</p>}
    <button type="button" aria-expanded={revealed} onClick={() => setRevealed((value) => !value)} className="mt-2 min-h-9 rounded px-1 text-sm font-bold text-denim underline decoration-denim/30 underline-offset-4 hover:decoration-denim">{revealed ? 'Hide answer' : 'Reveal answer'}</button>
  </article>
}
