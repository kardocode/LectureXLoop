import { useEffect, useState } from 'react'
import { ArrowRight, BookOpenText, CircleCheck, Target } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ROUTES } from '../constants.js'
import { useAuth } from '../context/AuthContext.jsx'
import { errorMessage } from '../services/api.js'
import { getDashboardStats } from '../services/learning.js'
import { EmptyState, LoadingState, RequestError } from '../components/States.jsx'
import { ActionLink } from '../components/ui.jsx'
import { LectureRow, PageHeading } from '../components/StudyComponents.jsx'

export default function DashboardPage() {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const load = async () => {
    setLoading(true)
    setError('')
    try { setStats(await getDashboardStats()) } catch (requestError) { setError(errorMessage(requestError, 'Unable to load your dashboard.')) } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  return <>
    <PageHeading title={`Welcome${user?.name ? `, ${user.name.split(' ')[0]}` : ''}`} description="A clear view of what you have studied and what to review next." action={<ActionLink to={ROUTES.upload}><BookOpenText className="size-4" aria-hidden="true"/>Upload lecture</ActionLink>} />
    {loading ? <LoadingState label="Loading your study summary…" /> : error ? <RequestError message={error} onRetry={load} /> : <>
      <section aria-label="Study summary" className="mb-9 flex flex-wrap gap-x-8 gap-y-4 border-y border-border py-4 sm:gap-x-12">
        <Metric label="Lectures uploaded" value={stats?.lectureCount ?? 0} />
        <Metric label="Quizzes completed" value={stats?.completedQuizCount ?? 0} />
        <Metric label="Average quiz score" value={stats?.averageQuizScore == null ? '—' : `${Math.round(stats.averageQuizScore)}%`} />
      </section>
      <div className="grid gap-9 lg:grid-cols-[minmax(0,1.3fr)_minmax(290px,0.7fr)]">
        <section>
          <div className="mb-3 flex items-center justify-between gap-3"><h2 className="text-lg font-extrabold tracking-[-0.025em] text-ink">Study next</h2><Link className="text-sm font-bold text-denim hover:underline" to={ROUTES.revision}>Revision list <ArrowRight className="inline size-3.5" aria-hidden="true"/></Link></div>
          {stats?.topicsNeedingRevision?.length ? <ul className="divide-y divide-border border-y border-border">{stats.topicsNeedingRevision.slice(0, 4).map((topic, index) => <li key={`${topic.topic}-${topic.lectureId || index}`} className="flex items-center justify-between gap-3 py-3.5"><span className="min-w-0"><span className="block truncate text-sm font-bold text-ink">{topic.topic}</span><span className="mt-0.5 block truncate text-sm text-muted">{topic.lectureTitle || 'Lecture'}</span></span><Link to={topic.lectureId ? ROUTES.quiz(topic.lectureId) : ROUTES.revision} className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded px-2 text-sm font-bold text-denim hover:bg-recessed">Review <ArrowRight className="size-3.5" aria-hidden="true"/></Link></li>)}</ul> : <div className="border-y border-border py-1"><EmptyState icon={CircleCheck} title="No topics due for revision" description="New topics appear here when a revision is due." actionTo={ROUTES.revision} actionLabel="View revision schedule" /></div>}
          <div className="mt-8 mb-3 flex items-center justify-between gap-3"><h2 className="text-lg font-extrabold tracking-[-0.025em] text-ink">Recent lectures</h2><Link to={ROUTES.lectures} className="text-sm font-bold text-denim hover:underline">All lectures</Link></div>
          {stats?.recentLectures?.length ? <div className="border-t border-border">{stats.recentLectures.slice(0, 5).map((lecture) => <LectureRow lecture={lecture} key={lecture._id} />)}</div> : <div className="border-y border-border"><EmptyState icon={BookOpenText} title="No lectures yet" description="Upload a slide deck or recording to create your first set of study materials." actionTo={ROUTES.upload} actionLabel="Upload a lecture" /></div>}
        </section>
        <aside className="self-start rounded-card border border-border bg-recessed p-5 sm:p-6">
          <Target className="mb-4 size-5 text-graphite" strokeWidth={1.6} aria-hidden="true"/>
          <h2 className="text-base font-extrabold text-ink">Keep your lecture materials together</h2>
          <p className="mt-2 text-sm leading-6 text-muted">Add a PDF or audio recording. When processing is configured, LectureLoop prepares notes, flashcards, and a quiz.</p>
          <ActionLink to={ROUTES.upload} variant="secondary" className="mt-4">Upload lecture <ArrowRight className="size-4" aria-hidden="true"/></ActionLink>
        </aside>
      </div>
    </>}
  </>
}

function Metric({ label, value }) {
  return <div className="min-w-[120px]"><p className="text-2xl font-extrabold tracking-[-0.04em] text-ink">{value}</p><p className="mt-0.5 text-sm text-muted">{label}</p></div>
}
