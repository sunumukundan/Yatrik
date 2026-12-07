/**
 * Platform Reports page - SUPER_ADMIN only
 * Shows platform-level analytics and reports
 */

import { useState } from 'react'
import { Calendar, Download, BarChart3, TrendingUp, Users, Building2, DollarSign } from 'lucide-react'
import { api } from '../lib/api'
import { useQuery } from '@tanstack/react-query'
import { Button, Input } from '../components/form'
import {
  ErrorState,
  LoadingState,
  PageHeader,
  SectionTitle,
  StatTile,
  Table,
  Td,
  Th,
} from '../components/ui'
import { formatCompact, formatMoney } from '../lib/money'
import { prettyDate } from './DashboardPage'

interface PlatformMetrics {
  totalOrganisations: number
  activeOrganisations: number
  totalUsers: number
  activeUsers: number
  totalTrips: number
  completedTrips: number
  totalFreight: number
  totalExpenses: number
  totalProfit: number
  monthlyGrowth: number
}

interface OrganisationPerformance {
  organisationId: string
  organisationName: string
  plan: string
  userCount: number
  tripsThisMonth: number
  freightThisMonth: number
  profitThisMonth: number
  marginPercent: number
}

export function PlatformReportsPage() {
  const [from, setFrom] = useState(() => {
    const d = new Date()
    d.setDate(1)
    return d.toISOString().split('T')[0]
  })
  const [to, setTo] = useState(() => new Date().toISOString().split('T')[0])

  const metrics = useQuery<PlatformMetrics>({
    queryKey: ['platform', 'reports', 'metrics', from, to],
    queryFn: () => api.get<PlatformMetrics>('/platform/admin/reports/metrics', { from, to }),
  })

  const orgPerformance = useQuery<OrganisationPerformance[]>({
    queryKey: ['platform', 'reports', 'org-performance', from, to],
    queryFn: () => api.get<OrganisationPerformance[]>('/platform/admin/reports/organisations', { from, to }),
  })

  const loading = metrics.isLoading || orgPerformance.isLoading
  const error = metrics.error ?? orgPerformance.error

  if (loading) return <LoadingState label="Loading platform reports…" />
  if (error) {
    return (
      <div className="space-y-4">
        <PageHeader title="Platform Reports" />
        <ErrorState message={error.message} onRetry={() => { metrics.refetch(); orgPerformance.refetch(); }} />
      </div>
    )
  }

  const m = metrics.data
  const perf = orgPerformance.data ?? []

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Reports"
        description={`${prettyDate(from)} – ${prettyDate(to)}`}
        actions={
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 border border-ink-200 rounded-lg p-2">
              <Calendar className="h-4 w-4 text-ink-500" aria-hidden />
              <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-36 bg-transparent" />
              <span className="text-ink-500">to</span>
              <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-36 bg-transparent" />
            </div>
            <Button variant="secondary">
              <Download className="h-4 w-4" aria-hidden />
              <span className="ml-1">Export</span>
            </Button>
          </div>
        }
      />

      {/* --- Key metrics --- */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatTile label="Organisations" value={m?.totalOrganisations ?? 0} sub={`${m?.activeOrganisations ?? 0} active`} icon={<Building2 className="h-5 w-5" />} tone="info" />
        <StatTile label="Users" value={m?.totalUsers ?? 0} sub={`${m?.activeUsers ?? 0} active`} icon={<Users className="h-5 w-5" />} />
        <StatTile label="Trips" value={m?.totalTrips ?? 0} sub={`${m?.completedTrips ?? 0} completed`} icon={<BarChart3 className="h-5 w-5" />} />
        <StatTile label="Total Freight" value={formatCompact(m?.totalFreight)} sub={formatMoney(m?.totalFreight)} icon={<DollarSign className="h-5 w-5" />} tone="info" />
        <StatTile label="Net Profit" value={formatCompact(m?.totalProfit)} sub={`${m?.totalFreight ? Math.round((m.totalProfit / m.totalFreight) * 100) : 0}% margin`} icon={<TrendingUp className="h-5 w-5" />} tone={(m?.totalProfit ?? 0) >= 0 ? 'success' : 'danger'} />
      </section>

      {/* --- Organisation performance table --- */}
      <section className="card overflow-hidden">
        <div className="border-b border-ink-200 px-4 py-3">
          <SectionTitle>Organisation Performance</SectionTitle>
        </div>
        <Table>
          <thead className="bg-ink-50">
            <tr>
              <Th>Organisation</Th>
              <Th>Plan</Th>
              <Th>Users</Th>
              <Th>Trips</Th>
              <Th>Freight</Th>
              <Th>Expenses</Th>
              <Th>Profit</Th>
              <Th>Margin</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {perf.slice(0, 20).map((org) => (
              <tr key={org.organisationId} className="hover:bg-ink-50">
                <Td className="font-medium">{org.organisationName}</Td>
                <Td className="text-ink-600">{org.plan}</Td>
                <Td className="tnum text-ink-600">{org.userCount}</Td>
                <Td className="tnum text-ink-600">{org.tripsThisMonth}</Td>
                <Td className="tnum text-ink-600">{formatMoney(org.freightThisMonth)}</Td>
                <Td className="tnum text-ink-600">{formatMoney(org.freightThisMonth - org.profitThisMonth)}</Td>
                <Td className="tnum font-medium text-ink-900">{formatMoney(org.profitThisMonth)}</Td>
                <Td className="tnum text-ink-600">{org.marginPercent.toFixed(1)}%</Td>
              </tr>
            ))}
            {perf.length === 0 && (
              <tr>
                <Td colSpan={8} className="py-8 text-center text-ink-500">
                  No data for the selected period
                </Td>
              </tr>
            )}
          </tbody>
        </Table>
      </section>
    </div>
  )
}