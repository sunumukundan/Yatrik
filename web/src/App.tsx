/**
 * The route table.
 *
 * Everything except the login screen sits behind the layout, and the layout
 * requires a session — so an unauthenticated visit to any of these lands on the
 * login screen instead of an empty shell.
 */

import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth/AuthContext'
import { AppLayout } from './components/AppLayout'
import { LoadingState } from './components/ui'
import { LoginPage } from './pages/LoginPage'
import { SignupPage } from './pages/SignupPage'
import { DashboardPage } from './pages/DashboardPage'
import { TripsPage } from './pages/TripsPage'
import { TripDetailPage } from './pages/TripDetailPage'
import { VehiclesPage, VehicleDetailPage } from './pages/VehiclesPage'
import { DriversPage } from './pages/DriversPage'
import { LedgerPage, PartyDetailPage } from './pages/LedgerPage'
import { MaintenancePage } from './pages/MaintenancePage'
import { CompliancePage } from './pages/CompliancePage'
import { NotFoundPage } from './pages/NotFoundPage'
import { UsersPage } from './pages/UsersPage'
import { ProfilePage } from './pages/ProfilePage'

/**
 * The reports screen is loaded on demand, because it is the only screen that
 * pulls in the charting library. On a phone on a slow connection, the operator
 * should not pay for the charts to open the dashboard.
 */
const ReportsPage = lazy(() =>
  import('./pages/ReportsPage').then((m) => ({ default: m.ReportsPage })),
)

/**
 * Platform admin pages - loaded on demand for SUPER_ADMIN role only
 */
const PlatformOrganisationsPage = lazy(() =>
  import('./pages/PlatformOrganisationsPage').then((m) => ({ default: m.PlatformOrganisationsPage })),
)
const PlatformUsersPage = lazy(() =>
  import('./pages/PlatformUsersPage').then((m) => ({ default: m.PlatformUsersPage })),
)
const PlatformReportsPage = lazy(() =>
  import('./pages/PlatformReportsPage').then((m) => ({ default: m.PlatformReportsPage })),
)

export function App() {
  const { isAuthenticated, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <LoadingState label="Starting up…" />
      </div>
    )
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to="/" replace /> : <LoginPage />}
      />
      <Route
        path="/signup"
        element={!isAuthenticated ? <SignupPage /> : <Navigate to="/" replace />}
      />

      {/*
        Every other route needs a session. Rather than a guard on each one, the
        whole tree sits behind a single redirect — so a signed-out visitor reaches
        the login screen no matter which URL they typed.
      */}
      {!isAuthenticated ? (
        <Route path="*" element={<Navigate to="/login" replace />} />
      ) : (
        <Route element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="trips" element={<TripsPage />} />
          <Route path="trips/:id" element={<TripDetailPage />} />
          <Route path="vehicles" element={<VehiclesPage />} />
          <Route path="vehicles/:id" element={<VehicleDetailPage />} />
          <Route path="drivers" element={<DriversPage />} />
          <Route path="ledger" element={<LedgerPage />} />
          <Route path="ledger/:id" element={<PartyDetailPage />} />
          <Route path="maintenance" element={<MaintenancePage />} />
          <Route path="compliance" element={<CompliancePage />} />
          <Route path="users" element={<UsersPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route
            path="reports"
            element={
              <Suspense fallback={<LoadingState label="Loading reports…" />}>
                <ReportsPage />
              </Suspense>
            }
          />
          {/* Platform admin routes (SUPER_ADMIN only) */}
          <Route
            path="platform/admin"
            element={
              <Suspense fallback={<LoadingState label="Loading platform dashboard…" />}>
                <DashboardPage />
              </Suspense>
            }
          />
          <Route
            path="platform/organisations"
            element={
              <Suspense fallback={<LoadingState label="Loading organisations…" />}>
                <PlatformOrganisationsPage />
              </Suspense>
            }
          />
          <Route
            path="platform/users"
            element={
              <Suspense fallback={<LoadingState label="Loading users…" />}>
                <PlatformUsersPage />
              </Suspense>
            }
          />
          <Route
            path="platform/reports"
            element={
              <Suspense fallback={<LoadingState label="Loading platform reports…" />}>
                <PlatformReportsPage />
              </Suspense>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      )}
    </Routes>
  )
}
