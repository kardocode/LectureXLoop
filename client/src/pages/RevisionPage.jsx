import { useEffect, useState } from 'react'
import { ArrowRight, CalendarClock, CircleAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ROUTES } from '../constants.js'
import { getDueReviews, getUpcomingReviews } from '../services/learning.js'
import { errorMessage } from '../services/api.js'
import { formatDate } from '../utils/formatters.js'
import { EmptyState, LoadingState, RequestError } from '../components/States.jsx'
import { PageHeading } from '../components/StudyComponents.jsx'

export default function RevisionPage() {
  const [due, setDue] = useState([])
  const [upcoming, setUpcoming] = useState([])
  const [weakTopics, setWeakTopics] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    Promise.all([getDueReviews(), getUpcomingReviews()]).then(([dueResponse, upcomingResponse]) => {
      if (!active) return
      setDue(dueResponse.reviews || [])
      setWeakTopics(dueResponse.weakTopics || [])
      setUpcoming(upcomingResponse.reviews || [])
    }).catch((requestError) => { if (active) setError(errorMessage(requestError, 'Unable to load revision topics.')) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [refresh])

  return <>
    <PageHeading title="Revision" description="Due topics first, with upcoming reviews below." />
    {loading ? <LoadingState label="Loading your revision schedule…" /> : error ? <RequestError message={error} onRetry={() => { setError(''); setRefresh((value) => value + 1) }} /> : <>
      <section className="mb-9"><h2 className="mb-2 text-lg font-extrabold text-ink">Due now</h2>{due.length ? <ReviewList reviews={due} /> : <div className="border-y border-border"><EmptyState icon={CalendarClock} title="No topics are due for revision" description="Your next review topics will appear here when they are due." /></div>}</section>
      <section className="mb-9"><h2 className="mb-2 text-lg font-extrabold text-ink">Upcoming</h2>{upcoming.length ? <ReviewList reviews={upcoming} showDate /> : <div className="border-y border-border"><EmptyState title="No upcoming reviews" description="Complete a lecture quiz to add topics to your revision schedule." actionTo={ROUTES.lectures} actionLabel="View lectures" /></div>}</section>
      <section><h2 className="mb-2 text-lg font-extrabold text-ink">Topics needing attention</h2>{weakTopics.length ? <ul className="divide-y divide-border border-y border-border">{weakTopics.map((topic) => <li key={topic.topic} className="flex items-center justify-between gap-4 py-3"><span className="flex items-start gap-2.5"><CircleAlert className="mt-0.5 size-4 shrink-0 text-error-rose" aria-hidden="true"/><span><span className="block text-sm font-bold text-ink">{topic.topic}</span><span className="text-sm text-muted">{topic.correctAnswers} correct across {topic.attempts} questions</span></span></span><span className="shrink-0 text-sm font-bold text-error-rose">{topic.accuracy}%</span></li>)}</ul> : <div className="border-y border-border"><EmptyState title="No weak topics yet" description="Quiz results will highlight topics that need more practice." /></div>}</section>
    </>}
  </>
}

function ReviewList({ reviews, showDate = false }) {
  return <ul className="divide-y divide-border border-y border-border">{reviews.map((review) => <li key={review._id} className="flex flex-wrap items-center justify-between gap-3 py-3.5"><span className="min-w-0"><span className="block truncate text-sm font-extrabold text-ink">{review.topic}</span><span className="mt-0.5 block truncate text-sm text-muted">{review.lectureTitle || 'Lecture'}{showDate ? ` · ${formatDate(review.nextReviewAt)}` : ''}</span></span>{review.lectureId ? <Link to={`${ROUTES.quiz(review.lectureId)}?reviewId=${review._id}`} className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded px-2 text-sm font-bold text-denim hover:bg-recessed">Start revision quiz <ArrowRight className="size-3.5" aria-hidden="true"/></Link> : <span className="text-sm text-muted">Lecture unavailable</span>}</li>)}</ul>
}
