/**
 * Mobile Reports page - matches web ReportsPage.tsx
 * Date range selection, revenue/expense charts, receivables, trip profitability
 */

import { useState, useMemo } from 'react'
import { View, Text, ScrollView, StyleSheet, Alert } from 'react-native'
import { Link, useRouter } from 'expo-router'
import { Ionicons, MaterialIcons } from '@expo/vector-icons'
import { useAuth } from '@/context/AuthContext'
import {
  PageHeader,
  Card,
  Badge,
  Button,
  Input,
  OptionSelect,
  LoadingState,
  EmptyState,
  SectionTitle,
  Colors,
  Spacing,
  BorderRadius,
  Typography,
} from '@/components/ui'
import { useFleetSummary, useReportsRevenue, useReportsExpenses, useReportsReceivables, useReportsTripProfitability } from '@/lib/queries'
import { prettyDate, formatMoney, generateClientRef } from '@/lib/utils'

const DATE_RANGE_OPTIONS = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
  { value: 'quarter', label: 'This Quarter' },
  { value: 'year', label: 'This Year' },
  { value: 'custom', label: 'Custom Range' },
]

export default function ReportsPage() {
  const { session } = useAuth()
  const canView = ['SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER', 'ACCOUNTANT'].includes(session?.role ?? '')
  const router = useRouter()

  const [dateRange, setDateRange] = useState('month')
  const [customStartDate, setCustomStartDate] = useState('')
  const [customEndDate, setCustomEndDate] = useState('')

  // Calculate date range
  const getDateRange = () => {
    const now = new Date()
    const end = now.toISOString().split('T')[0]
    let start: string

    switch (dateRange) {
      case 'today':
        start = end
        break
      case 'week':
        const weekStart = new Date(now)
        weekStart.setDate(now.getDate() - now.getDay())
        start = weekStart.toISOString().split('T')[0]
        break
      case 'month':
        start = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
        break
      case 'quarter':
        const quarter = Math.floor(now.getMonth() / 3)
        start = `${now.getFullYear()}-${String(quarter * 3 + 1).padStart(2, '0')}-01`
        break
      case 'year':
        start = `${now.getFullYear()}-01-01`
        break
      case 'custom':
        start = customStartDate || end
        break
      default:
        start = end
    }

    return { start, end: customEndDate || end }
  }

  const { start, end } = getDateRange()

  // Fetch data
  const fleetSummary = useFleetSummary()
  const revenueQuery = useReportsRevenue(start, end)
  const expensesQuery = useReportsExpenses(start, end)
  const receivablesQuery = useReportsReceivables()
  const tripProfitabilityQuery = useReportsTripProfitability(start, end)

  const revenue = revenueQuery.data
  const expenses = expensesQuery.data
  const receivables = receivablesQuery.data ?? []
  const tripProfitability = tripProfitabilityQuery.data ?? []

  const isLoading = revenueQuery.isLoading || expensesQuery.isLoading || receivablesQuery.isLoading || tripProfitabilityQuery.isLoading

  if (!canView) {
    return (
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <PageHeader title="Reports" description="Access restricted" />
        <Card style={styles.emptyCard}>
          <EmptyState
            title="Access Denied"
            description="You don't have permission to view reports."
            icon={<Ionicons name="lock-closed-outline" size={48} color={Colors.ink400} />}
          />
        </Card>
      </ScrollView>
    )
  }

  if (isLoading) return <LoadingState label="Loading reports…" />

  const summary = fleetSummary.data
  const totalRevenue = revenue?.totalRevenuePaise ?? 0
  const totalExpenses = expenses?.totalExpensesPaise ?? 0
  const netProfit = totalRevenue - totalExpenses
  const profitMargin = totalRevenue > 0 ? ((netProfit / totalRevenue) * 100).toFixed(1) : '0.0'

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      <PageHeader
        title="Reports"
        description={`${prettyDate(start)} – ${prettyDate(end)}`}
      />

      {/* Date Range Selector */}
      <Card style={styles.filterCard}>
        <View style={styles.dateRangeRow}>
          <OptionSelect
            value={dateRange}
            onChange={(v: string) => setDateRange(v)}
            options={DATE_RANGE_OPTIONS}
            placeholder="Select range"
          />
        </View>
        {dateRange === 'custom' && (
          <View style={styles.customDateRow}>
            <Input
              label="Start Date"
              placeholder="YYYY-MM-DD"
              value={customStartDate}
              onChangeText={setCustomStartDate}
              keyboardType="date-pad"
              style={styles.customDateInput}
              required
            />
            <Input
              label="End Date"
              placeholder="YYYY-MM-DD"
              value={customEndDate}
              onChangeText={setCustomEndDate}
              keyboardType="date-pad"
              style={styles.customDateInput}
              required
            />
          </View>
        )}
      </Card>

      {/* KPI Cards */}
      <View style={styles.kpiGrid}>
        <Card style={styles.kpiCard}>
          <View style={styles.kpiContent}>
            <View style={[styles.kpiIcon, { backgroundColor: Colors.successLight }]}>
              <Ionicons name="cash-outline" size={24} color={Colors.success} />
            </View>
            <View>
              <Text style={styles.kpiValue}>{formatMoney(totalRevenue)}</Text>
              <Text style={styles.kpiLabel}>Total Revenue</Text>
            </View>
          </View>
        </Card>
        <Card style={styles.kpiCard}>
          <View style={styles.kpiContent}>
            <View style={[styles.kpiIcon, { backgroundColor: Colors.dangerLight }]}>
              <Ionicons name="receipt-outline" size={24} color={Colors.danger} />
            </View>
            <View>
              <Text style={styles.kpiValue}>{formatMoney(totalExpenses)}</Text>
              <Text style={styles.kpiLabel}>Total Expenses</Text>
            </View>
          </View>
        </Card>
        <Card style={styles.kpiCard}>
          <View style={styles.kpiContent}>
            <View style={[styles.kpiIcon, { backgroundColor: netProfit >= 0 ? Colors.successLight : Colors.dangerLight }]}>
              <Ionicons name={netProfit >= 0 ? 'trending-up-outline' : 'trending-down-outline'} size={24} color={netProfit >= 0 ? Colors.success : Colors.danger} />
            </View>
            <View>
              <Text style={[styles.kpiValue, { color: netProfit >= 0 ? Colors.success : Colors.danger }]}>{formatMoney(netProfit)}</Text>
              <Text style={styles.kpiLabel}>Net Profit</Text>
            </View>
          </View>
        </Card>
        <Card style={styles.kpiCard}>
          <View style={styles.kpiContent}>
            <View style={[styles.kpiIcon, { backgroundColor: Colors.brand50 }]}>
              <Ionicons name="analytics-outline" size={24} color={Colors.brand600} />
            </View>
            <View>
              <Text style={styles.kpiValue}>{profitMargin}%</Text>
              <Text style={styles.kpiLabel}>Profit Margin</Text>
            </View>
          </View>
        </Card>
      </View>

      {/* Revenue Breakdown */}
      {revenue && (
        <View style={styles.section}>
          <SectionTitle children="Revenue Breakdown" />
          <Card style={styles.cardList}>
            {revenue.byType && Object.entries(revenue.byType).map(([type, amount]) => (
              <View key={type} style={styles.breakdownItem}>
                <View style={styles.breakdownInfo}>
                  <Text style={styles.breakdownLabel}>{type.replace(/_/g, ' ')}</Text>
                  <Text style={styles.breakdownCount}>{revenue.byTypeCount?.[type] ?? 0} trips</Text>
                </View>
                <Text style={styles.breakdownAmount}>{formatMoney(amount as number)}</Text>
              </View>
            ))}
            {revenue.byVehicle && Object.entries(revenue.byVehicle).length > 0 && (
              <>
                <View style={styles.breakdownDivider} />
                {Object.entries(revenue.byVehicle).slice(0, 5).map(([vehicle, amount]) => (
                  <View key={vehicle} style={styles.breakdownItem}>
                    <View style={styles.breakdownInfo}>
                      <Text style={styles.breakdownLabel}>{vehicle}</Text>
                    </View>
                    <Text style={styles.breakdownAmount}>{formatMoney(amount as number)}</Text>
                  </View>
                ))}
              </>
            )}
          </Card>
        </View>
      )}

      {/* Expense Breakdown */}
      {expenses && expenses.byType && Object.keys(expenses.byType).length > 0 && (
        <View style={styles.section}>
          <SectionTitle children="Expense Breakdown" />
          <Card style={styles.cardList}>
            {Object.entries(expenses.byType).map(([type, amount]) => (
              <View key={type} style={styles.breakdownItem}>
                <View style={styles.breakdownInfo}>
                  <Text style={styles.breakdownLabel}>{type}</Text>
                  <Text style={styles.breakdownCount}>{expenses.byTypeCount?.[type] ?? 0} entries</Text>
                </View>
                <Text style={[styles.breakdownAmount, { color: Colors.danger }]}>{formatMoney(amount as number)}</Text>
              </View>
            ))}
          </Card>
        </View>
      )}

      {/* Receivables */}
      {receivables.length > 0 && (
        <View style={styles.section}>
          <SectionTitle children="Outstanding Receivables" />
          <Card style={styles.cardList}>
            {receivables.slice(0, 10).map((party: any) => (
              <View key={party.id} style={styles.receivableItem}>
                <View style={styles.receivableInfo}>
                  <Text style={styles.receivableName}>{party.name}</Text>
                  <Text style={styles.receivableType}>{party.type} • {party.daysOverdue > 0 ? `${party.daysOverdue} days overdue` : 'Current'}</Text>
                </View>
                <View style={styles.receivableAmounts}>
                  <Text style={[
                    styles.receivableAmount,
                    party.balancePaise > 0 ? styles.amountPositive : styles.amountNegative
                  ]}>
                    {formatMoney(party.balancePaise)}
                  </Text>
                  {party.overdueAmountPaise > 0 && (
                    <Text style={styles.overdueAmount}>Overdue: {formatMoney(party.overdueAmountPaise)}</Text>
                  )}
                </View>
              </View>
            ))}
            {receivables.length > 10 && (
              <View style={styles.seeAll}>
                <Text style={styles.seeAllText}>+{receivables.length - 10} more parties</Text>
              </View>
            )}
          </Card>
        </View>
      )}

      {/* Trip Profitability */}
      {tripProfitability.length > 0 && (
        <View style={styles.section}>
          <SectionTitle children="Trip Profitability" />
          <Card style={styles.cardList}>
            {tripProfitability.slice(0, 10).map((trip: any) => (
              <View key={trip.id} style={styles.profitabilityItem}>
                <View style={styles.profitabilityInfo}>
                  <View style={styles.profitabilityHeader}>
                    <Text style={styles.profitabilityTripNo}>#{trip.tripNo}</Text>
                    <Badge tone={trip.profitPaise >= 0 ? 'success' : 'danger'}>
                      {trip.profitPaise >= 0 ? 'Profit' : 'Loss'}
                    </Badge>
                  </View>
                  <Text style={styles.profitabilityRoute}>{trip.startLocation} → {trip.endLocation}</Text>
                  <Text style={styles.profitabilityDate}>{prettyDate(trip.startTime)} • {trip.vehicle?.regNo ?? '—'}</Text>
                </View>
                <View style={styles.profitabilityAmounts}>
                  <Text style={[
                    styles.profitabilityProfit,
                    trip.profitPaise >= 0 ? styles.amountPositive : styles.amountNegative
                  ]}>
                    {formatMoney(trip.profitPaise)}
                  </Text>
                  <Text style={styles.profitabilityMargin}>{trip.marginPercent?.toFixed(1) ?? '—'}% margin</Text>
                </View>
              </View>
            ))}
            {tripProfitability.length > 10 && (
              <View style={styles.seeAll}>
                <Text style={styles.seeAllText}>+{tripProfitability.length - 10} more trips</Text>
              </View>
            )}
          </Card>
        </View>
      )}

      {/* Fleet Utilization Summary */}
      {summary && (
        <View style={styles.section}>
          <SectionTitle children="Fleet Utilization" />
          <Card style={styles.utilizationGrid}>
            <View style={styles.utilItem}>
              <Text style={styles.utilValue}>{summary.totalVehicles}</Text>
              <Text style={styles.utilLabel}>Total Vehicles</Text>
            </View>
            <View style={styles.utilItem}>
              <Text style={styles.utilValue}>{summary.activeVehicles}</Text>
              <Text style={styles.utilLabel}>Active</Text>
            </View>
            <View style={styles.utilItem}>
              <Text style={styles.utilValue}>{summary.idleVehicles}</Text>
              <Text style={styles.utilLabel}>Idle</Text>
            </View>
            <View style={styles.utilItem}>
              <Text style={styles.utilValue}>{summary.inServiceVehicles}</Text>
              <Text style={styles.utilLabel}>In Service</Text>
            </View>
            <View style={styles.utilItem}>
              <Text style={styles.utilValue}>{summary.totalVehicles > 0 ? ((summary.activeVehicles / summary.totalVehicles) * 100).toFixed(1) : '—'}%</Text>
              <Text style={styles.utilLabel}>Utilization</Text>
            </View>
          </Card>
        </View>
      )}

      {receivables.length === 0 && tripProfitability.length === 0 && totalRevenue === 0 && totalExpenses === 0 && (
        <Card style={styles.emptyCard}>
          <EmptyState
            title="No data for this period"
            description="Try a different date range or add trips/expenses to see reports."
            icon={<Ionicons name="bar-chart-outline" size={48} color={Colors.ink400} />}
          />
        </Card>
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  filterCard: {
    marginBottom: Spacing.md,
    padding: Spacing.md,
  },
  dateRangeRow: {
    marginBottom: Spacing.md,
  },
  dateRangeSelect: {},
  customDateRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  customDateInput: {
    flex: 1,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  kpiCard: {
    flex: 1,
    minWidth: '45%',
    padding: Spacing.md,
  },
  kpiContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  kpiIcon: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  kpiValue: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.ink900,
    lineHeight: 24,
  },
  kpiLabel: {
    fontSize: 11,
    color: Colors.ink500,
    marginTop: 2,
  },
  section: {
    marginTop: Spacing.lg,
  },
  cardList: {
    padding: 0,
  },
  breakdownItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ink200,
  },
  breakdownDivider: {
    height: 1,
    backgroundColor: Colors.ink200,
    marginHorizontal: Spacing.md,
  },
  breakdownInfo: {
    flex: 1,
  },
  breakdownLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.ink900,
  },
  breakdownCount: {
    fontSize: 11,
    color: Colors.ink400,
    marginTop: 1,
  },
  breakdownAmount: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.ink900,
    fontFamily: 'monospace',
  },
  receivableItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ink200,
  },
  receivableInfo: {
    flex: 1,
  },
  receivableName: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.ink900,
  },
  receivableType: {
    fontSize: 12,
    color: Colors.ink500,
    marginTop: 2,
  },
  receivableAmounts: {
    alignItems: 'flex-end',
  },
  receivableAmount: {
    fontSize: 15,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  amountPositive: {
    color: Colors.success,
  },
  amountNegative: {
    color: Colors.danger,
  },
  overdueAmount: {
    fontSize: 11,
    color: Colors.danger,
    marginTop: 2,
  },
  profitabilityItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ink200,
  },
  profitabilityInfo: {
    flex: 1,
  },
  profitabilityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  profitabilityTripNo: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.ink900,
    fontFamily: 'monospace',
  },
  profitabilityRoute: {
    fontSize: 13,
    color: Colors.ink600,
    marginTop: 2,
  },
  profitabilityDate: {
    fontSize: 11,
    color: Colors.ink400,
    marginTop: 1,
  },
  profitabilityAmounts: {
    alignItems: 'flex-end',
  },
  profitabilityProfit: {
    fontSize: 15,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  profitabilityMargin: {
    fontSize: 11,
    color: Colors.ink500,
    marginTop: 2,
  },
  seeAll: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.ink50,
  },
  seeAllText: {
    fontSize: 13,
    color: Colors.ink500,
    textAlign: 'center',
  },
  utilizationGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
    padding: Spacing.md,
  },
  utilItem: {
    flex: 1,
    minWidth: '30%',
    alignItems: 'center',
    paddingVertical: Spacing.md,
  },
  utilValue: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.ink900,
    lineHeight: 30,
  },
  utilLabel: {
    fontSize: 12,
    color: Colors.ink500,
    marginTop: 4,
    textAlign: 'center',
  },
  emptyCard: {
    minHeight: 300,
  },
})