import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { useAuth } from './context/AuthContext.jsx'
import { ROUTES } from './constants.js'
import { AppShell } from './components/AppShell.jsx'
import { LoadingPage } from './components/States.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import { LoginPage, RegisterPage } from './pages/AuthPages.jsx'
import LecturesPage from './pages/LecturesPage.jsx'
import UploadLecturePage from './pages/UploadLecturePage.jsx'
import LectureDetailPage from './pages/LectureDetailPage.jsx'
import QuizPage from './pages/QuizPage.jsx'
import RevisionPage from './pages/RevisionPage.jsx'
import SettingsPage from './pages/SettingsPage.jsx'

function RequireAuth() {
  const { status, isAuthenticated } = useAuth()
  if (status === 'loading') return <LoadingPage label="Checking your session…" />
  return isAuthenticated ? <Outlet /> : <Navigate to={ROUTES.login} replace />
}

function PublicOnly({ children }) {
  const { status, isAuthenticated } = useAuth()
  if (status === 'loading') return <LoadingPage label="Checking your session…" />
  return isAuthenticated ? <Navigate to={ROUTES.dashboard} replace /> : children
}

export default function App() {
  return (
    <Routes>
      <Route path={ROUTES.login} element={<PublicOnly><LoginPage /></PublicOnly>} />
      <Route path={ROUTES.register} element={<PublicOnly><RegisterPage /></PublicOnly>} />
      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route index element={<DashboardPage />} />
          <Route path="lectures" element={<LecturesPage />} />
          <Route path="lectures/new" element={<UploadLecturePage />} />
          <Route path="lectures/:id" element={<LectureDetailPage />} />
          <Route path="lectures/:id/quiz" element={<QuizPage />} />
          <Route path="revision" element={<RevisionPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to={ROUTES.dashboard} replace />} />
    </Routes>
  )
}
