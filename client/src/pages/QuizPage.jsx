import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, CircleAlert } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ROUTES } from '../constants.js'
import { getQuiz, submitQuiz } from '../services/learning.js'
import { errorMessage } from '../services/api.js'
import { EmptyState, LoadingState, RequestError } from '../components/States.jsx'
import { Button, InlineMessage } from '../components/ui.jsx'
import { PageHeading, TopicTag } from '../components/StudyComponents.jsx'

export default function QuizPage() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const reviewId = searchParams.get('reviewId')
  const [quiz, setQuiz] = useState(null)
  const [answers, setAnswers] = useState({})
  const [current, setCurrent] = useState(0)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    getQuiz(id, reviewId).then((response) => { if (active) setQuiz(response) })
      .catch((requestError) => { if (active) setError(errorMessage(requestError, 'Unable to load the quiz.')) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [id, reviewId, refresh])

  async function handleSubmit() {
    const unanswered = quiz.questions.filter((question) => answers[question._id] === undefined)
    if (unanswered.length) { setError(`Answer all questions before submitting. ${unanswered.length} ${unanswered.length === 1 ? 'question remains' : 'questions remain'}.`); return }
    setError('')
    setSubmitting(true)
    try {
      const attempt = await submitQuiz(id, quiz.questions.map((question) => ({ questionId: question._id, selectedAnswer: answers[question._id] })), reviewId)
      setResult(attempt)
    } catch (requestError) {
      setError(errorMessage(requestError, 'Your quiz could not be submitted. Your answers are still here.'))
    } finally { setSubmitting(false) }
  }

  if (loading) return <LoadingState label="Loading quiz…" />
  if (error && !quiz) return <RequestError message={error} onRetry={() => { setError(''); setRefresh((value) => value + 1) }} />
  if (!quiz?.questions?.length) return <EmptyState title="No quiz questions available" description="This lecture may still be processing or may not include a quiz." actionTo={ROUTES.lecture(id)} actionLabel="Back to lecture" />

  return <>
    <Link to={ROUTES.lecture(id)} className="mb-4 inline-flex items-center gap-1.5 text-sm font-bold text-graphite hover:text-denim"><ArrowLeft className="size-4" aria-hidden="true"/>Back to lecture</Link>
    <PageHeading title={result ? 'Quiz results' : quiz.reviewTopic ? `Revise ${quiz.reviewTopic}` : quiz.lectureTitle} description={result ? 'Your answers and explanations are shown below.' : 'Choose one answer for each question. You can move through the quiz before submitting.'} />
    {!result ? <>
      {error && <InlineMessage variant="error" className="mb-5">{error}</InlineMessage>}
      <section className="max-w-[720px]" aria-labelledby="question-heading">
        <div className="mb-4 flex items-center justify-between gap-3"><p className="text-sm font-bold text-muted" aria-live="polite">Question {current + 1} of {quiz.questions.length}</p><p className="text-sm text-muted">{Object.keys(answers).length} answered</p></div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#eef0f4]" role="progressbar" aria-label="Quiz progress" aria-valuemin="0" aria-valuemax={quiz.questions.length} aria-valuenow={current + 1}><div className="h-full bg-denim-soft transition-[width]" style={{ width: `${((current + 1) / quiz.questions.length) * 100}%` }} /></div>
        <fieldset className="mt-7"><legend id="question-heading" className="mb-5 text-xl font-extrabold leading-8 tracking-[-0.025em] text-ink">{quiz.questions[current].question}</legend><div className="grid gap-2.5">{quiz.questions[current].options.map((option, index) => <label key={index} className={`flex min-h-[54px] cursor-pointer items-center gap-3 rounded-control border px-3.5 py-3 text-[15px] leading-6 transition-colors ${answers[quiz.questions[current]._id] === index ? 'border-denim bg-[#f4f8fd] text-ink' : 'border-border bg-white text-graphite hover:bg-recessed'}`}><input type="radio" className="size-4 shrink-0 accent-denim" name={`question-${quiz.questions[current]._id}`} value={index} checked={answers[quiz.questions[current]._id] === index} onChange={() => setAnswers((state) => ({ ...state, [quiz.questions[current]._id]: index }))}/><span>{option}</span></label>)}</div></fieldset>
        <div className="mt-7 flex flex-wrap items-center justify-between gap-3"><Button type="button" variant="secondary" disabled={current === 0} onClick={() => setCurrent((value) => Math.max(0, value - 1))}><ArrowLeft className="size-4" aria-hidden="true"/>Previous</Button>{current < quiz.questions.length - 1 ? <Button type="button" onClick={() => setCurrent((value) => Math.min(quiz.questions.length - 1, value + 1))}>Next <ArrowRight className="size-4" aria-hidden="true"/></Button> : <Button type="button" loading={submitting} disabled={submitting} onClick={handleSubmit}>Submit quiz <Check className="size-4" aria-hidden="true"/></Button>}</div>
        {current < quiz.questions.length - 1 && <div className="mt-3 flex justify-end"><Button type="button" variant="quiet" loading={submitting} disabled={submitting} onClick={handleSubmit}>Submit quiz</Button></div>}
      </section>
    </> : <>
      <section className="mb-7 rounded-card border border-border bg-recessed p-5 sm:p-6" aria-live="polite"><p className="text-sm font-bold text-muted">Your score</p><p className="mt-1 text-3xl font-extrabold tracking-[-0.04em] text-ink">{result.score} <span className="text-xl font-semibold text-muted">/ {result.totalQuestions}</span></p><p className="mt-1 text-sm font-bold text-denim">{result.percentage}%</p></section>
      {result.answers.map((answer, index) => <article key={answer.questionId} className="border-b border-border py-5"><div className="mb-2 flex items-start justify-between gap-3"><h2 className="text-base font-extrabold leading-6 text-ink">{index + 1}. {answer.question}</h2><span className={`shrink-0 inline-flex items-center gap-1 text-xs font-bold ${answer.isCorrect ? 'text-[#315b42]' : 'text-error-rose'}`}>{answer.isCorrect ? <Check className="size-3.5" aria-hidden="true"/> : <CircleAlert className="size-3.5" aria-hidden="true"/>}{answer.isCorrect ? 'Correct' : 'Review'}</span></div><p className="text-sm leading-6 text-muted">Your answer: <span className="font-semibold text-ink">{answer.selectedAnswer >= 0 ? answer.options[answer.selectedAnswer] : 'No answer'}</span></p>{!answer.isCorrect && <p className="mt-1 text-sm leading-6 text-muted">Correct answer: <span className="font-semibold text-ink">{answer.options[answer.correctAnswer]}</span></p>}<p className="mt-2 text-sm leading-6 text-graphite">{answer.explanation}</p><div className="mt-2"><TopicTag>{answer.topic}</TopicTag></div></article>)}
      <div className="mt-6 flex flex-wrap gap-3"><Link to={ROUTES.lecture(id)} className="inline-flex min-h-10 items-center rounded-control border border-border bg-white px-4 text-sm font-bold text-ink hover:bg-recessed">Return to lecture</Link><Button type="button" onClick={() => { setAnswers({}); setCurrent(0); setResult(null); setError('') }}>Try again</Button></div>
    </>}
  </>
}
