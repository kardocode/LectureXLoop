import { useEffect, useState } from 'react'
import { BookOpenText } from 'lucide-react'
import { ROUTES } from '../constants.js'
import { getLectures } from '../services/learning.js'
import { errorMessage } from '../services/api.js'
import { EmptyState, LoadingState, RequestError } from '../components/States.jsx'
import { ActionLink } from '../components/ui.jsx'
import { LectureRow, PageHeading } from '../components/StudyComponents.jsx'

export default function LecturesPage() {
  const [lectures, setLectures] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const load = async () => {
    setLoading(true)
    setError('')
    try { const result = await getLectures(); setLectures(result.lectures || []) } catch (requestError) { setError(errorMessage(requestError, 'Unable to load your lectures.')) } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  return <>
    <PageHeading title="Lectures" description="Your uploaded slides and recordings, together with their generated study materials." action={<ActionLink to={ROUTES.upload}><BookOpenText className="size-4" aria-hidden="true"/>Upload lecture</ActionLink>} />
    {loading ? <LoadingState label="Loading your lectures…" /> : error ? <RequestError message={error} onRetry={load} /> : lectures.length ? <div className="border-t border-border">{lectures.map((lecture) => <LectureRow key={lecture._id} lecture={lecture} />)}</div> : <div className="border-y border-border"><EmptyState icon={BookOpenText} title="No lectures yet" description="Upload a PDF slide deck or an MP3/WAV recording to begin." actionTo={ROUTES.upload} actionLabel="Upload a lecture" /></div>}
  </>
}
