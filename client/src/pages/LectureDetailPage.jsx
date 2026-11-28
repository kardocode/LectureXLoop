import { useEffect, useState } from 'react'
import { ArrowRight, BookOpenText, RefreshCw } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { ROUTES } from '../constants.js'
import { getLecture, getLectureMaterial } from '../services/learning.js'
import { errorMessage } from '../services/api.js'
import { formatDate } from '../utils/formatters.js'
import { EmptyState, LoadingState, RequestError } from '../components/States.jsx'
import { ActionLink, Button, InlineMessage } from '../components/ui.jsx'
import { Flashcard, PageHeading, StatusLabel, SummaryContent, TopicTag } from '../components/StudyComponents.jsx'
import { normalizeSummary } from '../utils/summary.js'

export default function LectureDetailPage() {
  const { id } = useParams()
  const [lecture, setLecture] = useState(null)
  const [material, setMaterial] = useState(null)
  const [error, setError] = useState('')
  const [materialError, setMaterialError] = useState('')
  const [loading, setLoading] = useState(true)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    let active = true
    let timer
    async function load() {
      if (!active) return
      setError('')
      try {
        const result = await getLecture(id)
        if (!active) return
        setLecture(result.lecture)
        setLoading(false)
        if (result.lecture.processingStatus === 'completed') {
          try {
            const materialResult = await getLectureMaterial(id)
            if (active) { setMaterial(materialResult.material); setMaterialError('') }
          } catch (requestError) {
            if (active) setMaterialError(errorMessage(requestError, 'Study materials are not ready yet.'))
          }
        }
        if (['uploaded', 'processing'].includes(result.lecture.processingStatus)) timer = setTimeout(load, 4000)
      } catch (requestError) {
        if (active) { setError(errorMessage(requestError, 'Unable to load this lecture.')); setLoading(false) }
      }
    }
    setLoading(true)
    setLecture(null)
    setMaterial(null)
    load()
    return () => { active = false; clearTimeout(timer) }
  }, [id, refreshKey])

  if (loading) return <LoadingState label="Loading lecture details…" />
  if (error) return <RequestError message={error} onRetry={() => setRefreshKey((key) => key + 1)} />
  if (!lecture) return null

  const topics = (material?.topics || []).map((topic) => typeof topic === 'string' ? topic : topic.name).filter(Boolean)
  const normalizedSummary = normalizeSummary(material?.summary)
  const keyPoints = material?.keyPoints?.length ? material.keyPoints : normalizedSummary.keyPoints

  return <>
    <Link to={ROUTES.lectures} className="mb-4 inline-flex items-center gap-1.5 text-sm font-bold text-graphite hover:text-denim"><ArrowRight className="size-4 rotate-180" aria-hidden="true"/>Back to lectures</Link>
    <PageHeading title={lecture.title} description={`${lecture.subject} · Uploaded ${formatDate(lecture.createdAt)}`} action={<StatusLabel status={lecture.processingStatus} />} />
    {lecture.processingStatus === 'failed' && <InlineMessage variant="error" title="Processing could not be completed" className="mb-7">{lecture.processingError || 'Check your processing configuration and upload the file again.'}</InlineMessage>}
    {['uploaded', 'processing'].includes(lecture.processingStatus) && <InlineMessage variant="info" title="Your study materials are being prepared" className="mb-7">This page checks for updates automatically. You can leave and come back later.</InlineMessage>}
    {lecture.processingStatus === 'completed' && material && <>
      <nav aria-label="Lecture sections" className="mb-8 flex flex-wrap gap-x-5 gap-y-2 border-b border-border pb-3 text-sm font-bold text-denim"><a href="#summary" className="hover:underline">Summary</a><a href="#key-concepts" className="hover:underline">Key concepts</a><a href="#flashcards" className="hover:underline">Flashcards</a><Link to={ROUTES.quiz(id)} className="hover:underline">Quiz <ArrowRight className="inline size-3.5" aria-hidden="true"/></Link></nav>
      <section id="summary" className="mb-8 scroll-mt-24"><h2 className="mb-3 text-lg font-extrabold text-ink">Summary</h2><SummaryContent summary={normalizedSummary.summary} /></section>
      <section id="key-concepts" className="mb-8 scroll-mt-24"><h2 className="mb-3 text-lg font-extrabold text-ink">Key concepts</h2>{keyPoints.length ? <ul className="max-w-3xl list-disc space-y-2 pl-5 text-[15px] leading-6 text-graphite">{keyPoints.map((point, index) => <li key={`${index}-${point}`}>{point}</li>)}</ul> : <p className="text-sm text-muted">No key concepts were included in the generated material.</p>}{topics.length > 0 && <div className="mt-4 flex flex-wrap gap-2" aria-label="Lecture topics">{topics.map((topic) => <TopicTag key={topic}>{topic}</TopicTag>)}</div>}</section>
      <section id="flashcards" className="mb-8 scroll-mt-24"><div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-extrabold text-ink">Flashcards</h2><span className="text-sm text-muted">Reveal each answer when you are ready</span></div>{material.flashcards?.length ? <div className="max-w-3xl border-y border-border">{material.flashcards.map((card, index) => <Flashcard key={card._id || index} card={card} index={index} />)}</div> : <EmptyState title="No flashcards available" description="Flashcards will appear when they are included in the processed study material." />}</section>
      <section className="border-t border-border pt-6"><div className="flex flex-wrap items-center justify-between gap-4"><div><h2 className="text-lg font-extrabold text-ink">Test your recall</h2><p className="mt-1 text-sm text-muted">Your score and explanations are saved after you submit.</p></div><ActionLink to={ROUTES.quiz(id)}>Start lecture quiz <ArrowRight className="size-4" aria-hidden="true"/></ActionLink></div></section>
      {materialError && <div className="mt-5"><InlineMessage variant="warning" title="Study material unavailable">{materialError} <Button type="button" variant="quiet" size="sm" className="mt-1" onClick={() => setRefreshKey((key) => key + 1)}><RefreshCw className="size-3.5" aria-hidden="true"/>Refresh</Button></InlineMessage></div>}
    </>}
    {lecture.processingStatus === 'completed' && !material && !materialError && <EmptyState icon={BookOpenText} title="Study material is not available" description="The lecture completed without material to display. Try refreshing this page." />}
  </>
}
