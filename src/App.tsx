import { HashRouter, Route, Routes, useLocation } from 'react-router-dom'
import { lazy, Suspense, useEffect } from 'react'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import Dashboard from './pages/Dashboard'
import Theory from './pages/Theory'
import Lesson from './pages/Lesson'
import Assistant from './pages/Assistant'
import Focus from './pages/Focus'
// My City is loaded on demand so the rest of the platform stays light
const CityLayout = lazy(() => import('./pages/city/CityLayout'))
const CityOverview = lazy(() => import('./pages/city/Overview'))
const CityBoard = lazy(() => import('./pages/city/Board'))
const CityBuilder = lazy(() => import('./pages/city/Builder'))
const CityChallenges = lazy(() => import('./pages/city/Challenges'))
const CityLeaderboard = lazy(() => import('./pages/city/Leaderboard'))
import { I18nProvider } from './lib/i18n'
import { ProgressProvider } from './lib/progress'
import { CityProvider } from './lib/city'

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [pathname])
  return null
}

export default function App() {
  return (
    <I18nProvider>
      <ProgressProvider>
        <CityProvider>
        <HashRouter>
          <ScrollTop />
          <div className="flex min-h-screen flex-col">
            <Navbar />
            <main className="flex-1">
              <Suspense fallback={<div className="py-24 text-center text-navy-900/40">…</div>}>
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/theory" element={<Theory key="all" />} />
                <Route path="/theory/:catId" element={<TheoryKeyed />} />
                <Route path="/lesson/:id" element={<Lesson />} />
                <Route path="/assistant" element={<Assistant />} />
                <Route path="/focus" element={<Focus />} />
                <Route path="/city" element={<CityLayout />}>
                  <Route index element={<CityOverview />} />
                  <Route path="board" element={<CityBoard />} />
                  <Route path="build" element={<CityBuilder />} />
                  <Route path="challenges" element={<CityChallenges />} />
                  <Route path="leaderboard" element={<CityLeaderboard />} />
                </Route>
                <Route path="*" element={<Dashboard />} />
              </Routes>
              </Suspense>
            </main>
            <Footer />
          </div>
        </HashRouter>
        </CityProvider>
      </ProgressProvider>
    </I18nProvider>
  )
}

function TheoryKeyed() {
  const { pathname } = useLocation()
  return <Theory key={pathname} />
}
