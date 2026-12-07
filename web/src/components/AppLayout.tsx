/**
 * The app shell: a sidebar on the desktop, a bottom bar on the phone.
 *
 * The navigation follows how an operator actually works, not how the microservices
 * are split. "Fleet" holds vehicles and drivers; "Trips" holds the money flow;
 * "Ledger" holds who owes what. The backend's service boundaries never leak into
 * the menu.
 */

import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  BarChart3,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Truck,
  Users,
  UserCog,
  Wallet,
  Wrench,
  X,
  Building2,
} from 'lucide-react'
import { useAuth } from '../auth/AuthContext'

function getNavItems(role: string) {
  const items: Array<{
    to: string
    label: string
    icon: any
    end?: boolean
    roles: string[]
    section?: string
  }> = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true, roles: ['SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER', 'DRIVER', 'ACCOUNTANT'], section: 'main' },
    { to: '/trips', label: 'Trips', icon: ClipboardList, roles: ['SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER', 'DRIVER', 'ACCOUNTANT'], section: 'main' },
    { to: '/vehicles', label: 'Vehicles', icon: Truck, roles: ['SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER'], section: 'main' },
    { to: '/drivers', label: 'Drivers', icon: Users, roles: ['SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER'], section: 'main' },
    { to: '/ledger', label: 'Ledger', icon: Wallet, roles: ['SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER', 'ACCOUNTANT'], section: 'main' },
    { to: '/maintenance', label: 'Maintenance', icon: Wrench, roles: ['SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER', 'DRIVER'], section: 'main' },
    { to: '/compliance', label: 'Compliance', icon: ShieldCheck, roles: ['SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER'], section: 'main' },
    { to: '/reports', label: 'Reports', icon: BarChart3, roles: ['SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER', 'ACCOUNTANT'], section: 'main' },
    { to: '/users', label: 'Users', icon: UserCog, roles: ['SUPER_ADMIN', 'ADMIN'], section: 'main' },
    { to: '/profile', label: 'Profile', icon: UserCog, roles: ['SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER', 'DRIVER', 'ACCOUNTANT'], section: 'main' },
    // Platform admin section (SUPER_ADMIN only)
    { to: '/platform/admin', label: 'Platform Dashboard', icon: LayoutDashboard, roles: ['SUPER_ADMIN'], section: 'platform' },
    { to: '/platform/organisations', label: 'Organisations', icon: Building2, roles: ['SUPER_ADMIN'], section: 'platform' },
    { to: '/platform/users', label: 'All Users', icon: Users, roles: ['SUPER_ADMIN'], section: 'platform' },
    { to: '/platform/reports', label: 'Platform Reports', icon: BarChart3, roles: ['SUPER_ADMIN'], section: 'platform' },
  ]

  return items.filter(item => item.roles.includes(role))
}

export function AppLayout() {
  const { session, logout } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-dvh bg-ink-50">
      {/* --- sidebar (desktop) --- */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-ink-200 bg-white lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-ink-200 px-5">
          <div className="rounded-lg bg-brand-600 p-1.5 text-white">
            <Truck className="h-5 w-5" aria-hidden />
          </div>
          <span className="text-lg font-semibold tracking-tight text-ink-900">Yatrik</span>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
          {(() => {
            const navItems = getNavItems(session?.role ?? '')
            const mainItems = navItems.filter(item => item.section !== 'platform')
            const platformItems = navItems.filter(item => item.section === 'platform')

            return (
              <>
                {mainItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-brand-50 text-brand-800'
                          : 'text-ink-600 hover:bg-ink-100 hover:text-ink-900'
                      }`
                    }
                  >
                    <item.icon className="h-5 w-5 shrink-0" aria-hidden />
                    {item.label}
                  </NavLink>
                ))}
                {platformItems.length > 0 && (
                  <>
                    <div className="mt-4 mb-2 px-3">
                      <p className="text-xs font-semibold text-ink-400 uppercase tracking-wider">Platform Admin</p>
                    </div>
                    {platformItems.map((item) => (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end}
                        className={({ isActive }) =>
                          `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                            isActive
                              ? 'bg-brand-50 text-brand-800'
                              : 'text-ink-600 hover:bg-ink-100 hover:text-ink-900'
                          }`
                        }
                      >
                        <item.icon className="h-5 w-5 shrink-0" aria-hidden />
                        {item.label}
                      </NavLink>
                    ))}
                  </>
                )}
              </>
            )
          })()}
        </nav>

        <div className="border-t border-ink-200 p-3">
          <div className="mb-2 px-3">
            <p className="text-sm font-medium text-ink-800">
              {session?.role ? session.role.charAt(0) + session.role.slice(1).toLowerCase() : ''}
            </p>
            <p className="truncate text-xs text-ink-500" title={session?.organisationId}>
              Organisation {session?.organisationId?.slice(0, 8)}
            </p>
          </div>
          <button type="button" onClick={handleLogout} className="btn-ghost w-full justify-start">
            <LogOut className="h-4 w-4" aria-hidden />
            Sign out
          </button>
        </div>
      </aside>

      {/* --- top bar (mobile) --- */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-ink-200 bg-white px-4 lg:hidden">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-brand-600 p-1.5 text-white">
            <Truck className="h-5 w-5" aria-hidden />
          </div>
          <span className="text-lg font-semibold tracking-tight text-ink-900">Yatrik</span>
        </div>
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          className="btn-ghost px-2"
          aria-label="Open menu"
        >
          <Menu className="h-6 w-6" aria-hidden />
        </button>
      </header>

      {/* --- mobile drawer --- */}
      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-ink-950/40"
            onClick={() => setMenuOpen(false)}
            aria-hidden
          />
          <div className="absolute inset-y-0 left-0 flex w-72 flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-ink-200 px-4">
              <span className="text-lg font-semibold text-ink-900">Yatrik</span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="btn-ghost px-2"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>
            <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
              {(() => {
                const navItems = getNavItems(session?.role ?? '')
                const mainItems = navItems.filter(item => item.section !== 'platform')
                const platformItems = navItems.filter(item => item.section === 'platform')

                return (
                  <>
                    {mainItems.map((item) => (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end}
                        onClick={() => setMenuOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium ${
                            isActive
                              ? 'bg-brand-50 text-brand-800'
                              : 'text-ink-600 hover:bg-ink-100'
                          }`
                        }
                      >
                        <item.icon className="h-5 w-5 shrink-0" aria-hidden />
                        {item.label}
                      </NavLink>
                    ))}
                    {platformItems.length > 0 && (
                      <>
                        <div className="mt-4 mb-2 px-3">
                          <p className="text-xs font-semibold text-ink-400 uppercase tracking-wider">Platform Admin</p>
                        </div>
                        {platformItems.map((item) => (
                          <NavLink
                            key={item.to}
                            to={item.to}
                            end={item.end}
                            onClick={() => setMenuOpen(false)}
                            className={({ isActive }) =>
                              `flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium ${
                                isActive
                                  ? 'bg-brand-50 text-brand-800'
                                  : 'text-ink-600 hover:bg-ink-100'
                              }`
                            }
                          >
                            <item.icon className="h-5 w-5 shrink-0" aria-hidden />
                            {item.label}
                          </NavLink>
                        ))}
                      </>
                    )}
                  </>
                )
              })()}
            </nav>
            <div className="border-t border-ink-200 p-3">
              <button
                type="button"
                onClick={handleLogout}
                className="btn-ghost w-full justify-start"
              >
                <LogOut className="h-4 w-4" aria-hidden />
                Sign out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- content --- */}
      <div className="lg:pl-60">
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
