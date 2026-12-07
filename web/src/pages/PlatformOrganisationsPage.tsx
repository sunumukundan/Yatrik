/**
 * Platform Organisations page - SUPER_ADMIN only
 * Lists all organisations across the platform with white-label management
 */

import { useState, FormEvent, useEffect } from 'react'
import { Search, Eye, Edit2, Building2, Plus, X, Save, Loader2 } from 'lucide-react'
import {
  usePlatformOrganisations,
  usePlatformOrganisation,
  useCreateOrganisation,
  useUpdateOrganisation,
  useUpdateOrganisationSettings,
  useSuspendOrganisation,
  useActivateOrganisation,
} from '../lib/queries'
import type { OrganisationWhiteLabel, OrganisationCreate, OrganisationUpdate } from '../lib/types'
import { OptionSelect } from '../components/form'
import {
  Badge,
  LoadingState,
  ErrorState,
  EmptyState,
  PageHeader,
  Table,
  Td,
  Th,
  Modal,
  ORG_STATUS_TONE,
} from '../components/ui'
import { label } from '../lib/labels'
import { prettyDate } from './DashboardPage'
import { clsx } from 'clsx'

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'TRIAL', label: 'Trial' },
  { value: 'GRACE', label: 'Grace' },
  { value: 'SUSPENDED', label: 'Suspended' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

const PLAN_OPTIONS = [
  { value: '', label: 'All plans' },
  { value: 'FREE', label: 'Free' },
  { value: 'STARTER', label: 'Starter' },
  { value: 'GROWTH', label: 'Growth' },
  { value: 'ENTERPRISE', label: 'Enterprise' },
]

const LANGUAGE_OPTIONS = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'Hindi' },
  { value: 'ta', label: 'Tamil' },
  { value: 'te', label: 'Telugu' },
  { value: 'kn', label: 'Kannada' },
  { value: 'ml', label: 'Malayalam' },
  { value: 'mr', label: 'Marathi' },
  { value: 'gu', label: 'Gujarati' },
  { value: 'bn', label: 'Bengali' },
]

const PLAN_TONE: Record<string, 'neutral' | 'success' | 'warning' | 'danger' | 'info'> = {
  FREE: 'neutral',
  STARTER: 'info',
  GROWTH: 'warning',
  ENTERPRISE: 'success',
}

function defaultOrgCreate(): OrganisationCreate {
  return {
    name: '',
    gstNo: '',
    status: 'TRIAL',
    plan: 'FREE',
    defaultLanguage: 'en',
    displayName: '',
    logoUrl: '',
    primaryColor: '#3B82F6',
    accentColor: '#10B981',
    supportEmail: '',
    supportPhone: '',
    faviconUrl: '',
    customDomain: '',
    enableBrandedLogin: false,
    enableCustomDomain: false,
    termsOfServiceUrl: '',
    privacyPolicyUrl: '',
    licenseAdminSeats: 5,
    licenseFleetOwnerSeats: 10,
    licenseStartDate: '',
    licenseEndDate: '',
    licenseGracePeriodDays: 30,
    featureDriversBillable: false,
    featureCustomDomain: false,
    featureBrandedSender: false,
  }
}

function defaultOrgUpdate(): OrganisationUpdate {
  return {
    status: 'TRIAL',
    plan: 'FREE',
    defaultLanguage: 'en',
    displayName: '',
    logoUrl: '',
    primaryColor: '#3B82F6',
    accentColor: '#10B981',
    supportEmail: '',
    supportPhone: '',
    faviconUrl: '',
    customDomain: '',
    enableBrandedLogin: false,
    enableCustomDomain: false,
    termsOfServiceUrl: '',
    privacyPolicyUrl: '',
    licenseAdminSeats: 5,
    licenseFleetOwnerSeats: 10,
    licenseStartDate: '',
    licenseEndDate: '',
    licenseGracePeriodDays: 30,
    featureDriversBillable: false,
    featureCustomDomain: false,
    featureBrandedSender: false,
  }
}

function Input({ id, type = 'text', value, onChange, placeholder, className = '', required, min, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { id: string; value?: string | number | readonly string[] }) {
  return (
    <input
      id={id}
      type={type}
      value={value ?? ''}
      onChange={onChange}
      placeholder={placeholder}
      required={required}
      min={min}
      className={clsx('input', className)}
      {...props}
    />
  )
}

function LabelInput({ id, label: labelText, children, required, className = '' }: {
  id: string
  label: string
  children: React.ReactNode
  required?: boolean
  className?: string
}) {
  return (
    <div className={clsx('space-y-1', className)}>
      <label htmlFor={id} className="label">{labelText}{required && <span className="text-red-500 ml-1">*</span>}</label>
      {children}
    </div>
  )
}

function LabelCheckbox({ id, label: labelText, checked, onChange }: {
  id: string
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <label className={clsx('flex items-center gap-2 cursor-pointer', 'label')}>
      <input
        type="checkbox"
        id={id}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="checkbox"
      />
      <span>{labelText}</span>
    </label>
  )
}

function ColorInput({ id, label: labelText, value, onChange }: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="label">{labelText}</label>
      <input
        id={id}
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-20 cursor-pointer border border-ink-200 rounded"
      />
    </div>
  )
}

export function PlatformOrganisationsPage() {
  const orgs = usePlatformOrganisations()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [planFilter, setPlanFilter] = useState('')
  const [viewOrgId, setViewOrgId] = useState<string | null>(null)
  const [editOrgId, setEditOrgId] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)

  // Form state for create
  const [createForm, setCreateForm] = useState<OrganisationCreate>(defaultOrgCreate)
  // Form state for edit
  const [editForm, setEditForm] = useState<OrganisationUpdate>(defaultOrgUpdate)
  const [editSettingsForm, setEditSettingsForm] = useState<OrganisationUpdate>(defaultOrgUpdate)

  const createMutation = useCreateOrganisation()
  const updateMutation = useUpdateOrganisation()
  const updateSettingsMutation = useUpdateOrganisationSettings()
  const suspendMutation = useSuspendOrganisation()
  const activateMutation = useActivateOrganisation()

  // Load organisation details when viewing/editing
  const viewQuery = usePlatformOrganisation(viewOrgId ?? undefined)
  const editQuery = usePlatformOrganisation(editOrgId ?? undefined)

  // Sync edit form when data loads
  useEffect(() => {
    if (editQuery.data && editOrgId) {
      setEditForm({
        displayName: editQuery.data.displayName ?? '',
        logoUrl: editQuery.data.logoUrl ?? '',
        primaryColor: editQuery.data.primaryColor ?? '#3B82F6',
        accentColor: editQuery.data.accentColor ?? '#10B981',
        supportEmail: editQuery.data.supportEmail ?? '',
        supportPhone: editQuery.data.supportPhone ?? '',
        faviconUrl: editQuery.data.faviconUrl ?? '',
        customDomain: editQuery.data.customDomain ?? '',
        enableBrandedLogin: editQuery.data.enableBrandedLogin ?? false,
        enableCustomDomain: editQuery.data.enableCustomDomain ?? false,
        termsOfServiceUrl: editQuery.data.termsOfServiceUrl ?? '',
        privacyPolicyUrl: editQuery.data.privacyPolicyUrl ?? '',
        licenseAdminSeats: editQuery.data.licenseAdminSeats ?? 5,
        licenseFleetOwnerSeats: editQuery.data.licenseFleetOwnerSeats ?? 10,
        licenseStartDate: editQuery.data.licenseStartDate ?? '',
        licenseEndDate: editQuery.data.licenseEndDate ?? '',
        licenseGracePeriodDays: editQuery.data.licenseGracePeriodDays ?? 30,
        featureDriversBillable: editQuery.data.featureDriversBillable ?? false,
        featureCustomDomain: editQuery.data.featureCustomDomain ?? false,
        featureBrandedSender: editQuery.data.featureBrandedSender ?? false,
      })
      setEditSettingsForm({
        status: editQuery.data.status,
        plan: editQuery.data.plan,
        defaultLanguage: editQuery.data.defaultLanguage,
        licenseAdminSeats: editQuery.data.licenseAdminSeats ?? 5,
        licenseFleetOwnerSeats: editQuery.data.licenseFleetOwnerSeats ?? 10,
        licenseStartDate: editQuery.data.licenseStartDate ?? '',
        licenseEndDate: editQuery.data.licenseEndDate ?? '',
        licenseGracePeriodDays: editQuery.data.licenseGracePeriodDays ?? 30,
        featureDriversBillable: editQuery.data.featureDriversBillable ?? false,
        featureCustomDomain: editQuery.data.featureCustomDomain ?? false,
        featureBrandedSender: editQuery.data.featureBrandedSender ?? false,
      })
    }
  }, [editQuery.data, editOrgId])

  if (orgs.isLoading) return <LoadingState label="Loading organisations…" />
  if (orgs.error) {
    return (
      <div className="space-y-4">
        <PageHeader title="Organisations" />
        <ErrorState message={orgs.error.message} onRetry={() => orgs.refetch()} />
      </div>
    )
  }

  const orgList = Array.isArray(orgs.data) ? orgs.data : []

  const filtered = orgList.filter((o) => {
    if (statusFilter && o.status !== statusFilter) return false
    if (planFilter && o.plan !== planFilter) return false
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      o.name.toLowerCase().includes(q) ||
      o.id.toLowerCase().includes(q) ||
      (o.gstNo?.toLowerCase().includes(q) ?? false)
    )
  })

  const handleCreateSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const dto: OrganisationCreate = {
      ...createForm,
      gstNo: createForm.gstNo || undefined,
      licenseStartDate: createForm.licenseStartDate || undefined,
      licenseEndDate: createForm.licenseEndDate || undefined,
    }
    await createMutation.mutateAsync(dto)
    setShowCreateModal(false)
    setCreateForm(defaultOrgCreate())
  }

  const handleWhiteLabelSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!editOrgId) return
    const dto: OrganisationUpdate = {
      ...editForm,
      licenseStartDate: editForm.licenseStartDate || undefined,
      licenseEndDate: editForm.licenseEndDate || undefined,
    }
    await updateMutation.mutateAsync({ id: editOrgId, dto })
    setEditOrgId(null)
    setEditForm(defaultOrgUpdate())
  }

  const handleSettingsSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!editOrgId) return
    const dto: OrganisationUpdate = {
      ...editSettingsForm,
      licenseStartDate: editSettingsForm.licenseStartDate || undefined,
      licenseEndDate: editSettingsForm.licenseEndDate || undefined,
    }
    await updateSettingsMutation.mutateAsync({ id: editOrgId, dto })
    setEditOrgId(null)
    setEditSettingsForm(defaultOrgUpdate())
  }

  const handleSuspend = async (id: string) => {
    if (!confirm('Suspend this organisation?')) return
    await suspendMutation.mutateAsync(id)
  }

  const handleActivate = async (id: string) => {
    await activateMutation.mutateAsync(id)
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <PageHeader
          title="Organisations"
          description={`${orgList.length} organisations on the platform`}
        />
        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="btn-primary"
        >
          <Plus className="h-4 w-4 mr-2" aria-hidden />
          Add Organisation
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" aria-hidden />
          <Input
            id="search"
            className="pl-9"
            placeholder="Search by name, ID or GST number"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search organisations"
          />
        </div>
        <div className="sm:w-48">
          <OptionSelect
            value={statusFilter}
            onChange={setStatusFilter}
            options={STATUS_OPTIONS}
            placeholder="All statuses"
          />
        </div>
        <div className="sm:w-48">
          <OptionSelect
            value={planFilter}
            onChange={setPlanFilter}
            options={PLAN_OPTIONS}
            placeholder="All plans"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            title={orgList.length ? 'No organisations match' : 'No organisations yet'}
            description={
              orgList.length
                ? 'Try a different search term or clear the filters.'
                : 'Organisations will appear here as they sign up.'
            }
          />
        </div>
      ) : (
        <div className="card overflow-hidden">
          <Table>
            <thead className="bg-ink-50">
              <tr>
                <Th>Organisation</Th>
                <Th>Status</Th>
                <Th>Plan</Th>
                <Th>Users</Th>
                <Th>Admin Seats</Th>
                <Th>Fleet Owner Seats</Th>
                <Th>Created</Th>
                <Th />
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {filtered.map((org) => (
                <tr key={org.id} className="hover:bg-ink-50">
                  <Td className="font-medium">
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-ink-400" aria-hidden />
                      <span>{org.name}</span>
                    </div>
                  </Td>
                  <Td>
                    <Badge tone={ORG_STATUS_TONE[org.status ?? 'ACTIVE'] ?? 'neutral'}>
                      {label.orgStatus(org.status ?? 'ACTIVE')}
                    </Badge>
                  </Td>
                  <Td>
                    <Badge tone={PLAN_TONE[org.plan ?? 'FREE'] ?? 'neutral'}>
                      {label.subscriptionPlan(org.plan ?? 'FREE')}
                    </Badge>
                  </Td>
                  <Td className="tnum text-ink-600">
                    {org.userCount} total ({org.adminCount} admin)
                  </Td>
                  <Td className="tnum text-ink-600">
                    {org.adminCount} / {org.licenseAdminSeats}
                  </Td>
                  <Td className="tnum text-ink-600">
                    &ndash; / {org.licenseFleetOwnerSeats}
                  </Td>
                  <Td className="tnum text-ink-500 text-xs">{prettyDate(org.createdAt)}</Td>
                  <Td className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setViewOrgId(org.id)}
                        className="btn-ghost px-2"
                        title="View details"
                      >
                        <Eye className="h-4 w-4" aria-hidden />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditOrgId(org.id)}
                        className="btn-ghost px-2"
                        title="Edit white-label"
                      >
                        <Edit2 className="h-4 w-4" aria-hidden />
                      </button>
                      {org.status === 'ACTIVE' ? (
                        <button
                          type="button"
                          onClick={() => handleSuspend(org.id)}
                          className="btn-ghost px-2 text-red-600 hover:text-red-700"
                          title="Suspend"
                        >
                          <X className="h-4 w-4" aria-hidden />
                        </button>
                      ) : org.status === 'SUSPENDED' ? (
                        <button
                          type="button"
                          onClick={() => handleActivate(org.id)}
                          className="btn-ghost px-2 text-green-600 hover:text-green-700"
                          title="Activate"
                        >
                          <Eye className="h-4 w-4" aria-hidden />
                        </button>
                      ) : null}
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      )}

      {/* View Modal */}
      {viewOrgId && viewQuery.data && (
        <ViewOrganisationModal
          org={viewQuery.data}
          onClose={() => setViewOrgId(null)}
          isLoading={viewQuery.isLoading}
        />
      )}

      {/* Edit White-label Modal */}
      {editOrgId && editQuery.data && (
        <EditOrganisationModal
          org={editQuery.data}
          form={editForm}
          setForm={setEditForm}
          settingsForm={editSettingsForm}
          setSettingsForm={setEditSettingsForm}
          onClose={() => { setEditOrgId(null); setEditForm(defaultOrgUpdate()); setEditSettingsForm(defaultOrgUpdate()); }}
          onWhiteLabelSubmit={handleWhiteLabelSubmit}
          onSettingsSubmit={handleSettingsSubmit}
          isWhiteLabelPending={updateMutation.isPending}
          isSettingsPending={updateSettingsMutation.isPending}
        />
      )}

      {/* Create Organisation Modal */}
      {showCreateModal && (
        <CreateOrganisationModal
          form={createForm}
          setForm={setCreateForm}
          onClose={() => { setShowCreateModal(false); setCreateForm(defaultOrgCreate()); }}
          onSubmit={handleCreateSubmit}
          isPending={createMutation.isPending}
        />
      )}
    </div>
  )
}

// ============================================================
// View Organisation Modal
// ============================================================
function ViewOrganisationModal({ org, onClose, isLoading }: {
  org: OrganisationWhiteLabel
  onClose: () => void
  isLoading: boolean
}) {
  if (isLoading) return <LoadingState label="Loading organisation…" />

  return (
    <Modal open title={`Organisation: ${org.name}`} onClose={onClose}>
      <div className="space-y-6 max-h-[70vh] overflow-y-auto">
        {/* Basic Info */}
        <section className="space-y-4">
          <h3 className="text-lg font-semibold text-ink-900 border-b border-ink-200 pb-2">Basic Information</h3>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div><dt className="text-ink-500">ID</dt><dd className="font-mono text-ink-900">{org.id}</dd></div>
            <div><dt className="text-ink-500">Name</dt><dd className="font-medium text-ink-900">{org.name}</dd></div>
            <div><dt className="text-ink-500">GST No</dt><dd className="text-ink-900">{org.gstNo ?? '—'}</dd></div>
            <div><dt className="text-ink-500">Status</dt><dd className="text-ink-900">
              <Badge tone={ORG_STATUS_TONE[org.status as keyof typeof ORG_STATUS_TONE] ?? 'neutral'}>{label.orgStatus(org.status)}</Badge>
            </dd></div>
            <div><dt className="text-ink-500">Plan</dt><dd className="text-ink-900">
              <Badge tone={PLAN_TONE[org.plan as keyof typeof PLAN_TONE] ?? 'neutral'}>{label.subscriptionPlan(org.plan)}</Badge>
            </dd></div>
            <div><dt className="text-ink-500">Language</dt><dd className="text-ink-900">{org.defaultLanguage}</dd></div>
            <div><dt className="text-ink-500">Created</dt><dd className="text-ink-900">{prettyDate(org.createdAt)}</dd></div>
            <div><dt className="text-ink-500">Updated</dt><dd className="text-ink-900">{prettyDate(org.updatedAt)}</dd></div>
          </dl>
        </section>

        {/* White-label */}
        <section className="space-y-4 border-t border-ink-200 pt-4">
          <h3 className="text-lg font-semibold text-ink-900">White-label Configuration</h3>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div><dt className="text-ink-500">Display Name</dt><dd className="text-ink-900">{org.displayName ?? '—'}</dd></div>
            <div><dt className="text-ink-500">Logo URL</dt><dd className="text-ink-900 truncate max-w-xs">{org.logoUrl ?? '—'}</dd></div>
            <div><dt className="text-ink-500">Primary Color</dt><dd className="flex items-center gap-2"><span className="w-6 h-6 rounded border border-ink-200" style={{ backgroundColor: org.primaryColor ?? '#3B82F6' }}></span><code className="text-ink-900">{org.primaryColor ?? '#3B82F6'}</code></dd></div>
            <div><dt className="text-ink-500">Accent Color</dt><dd className="flex items-center gap-2"><span className="w-6 h-6 rounded border border-ink-200" style={{ backgroundColor: org.accentColor ?? '#10B981' }}></span><code className="text-ink-900">{org.accentColor ?? '#10B981'}</code></dd></div>
            <div className="sm:col-span-2"><dt className="text-ink-500">Support Email</dt><dd className="text-ink-900">{org.supportEmail ?? '—'}</dd></div>
            <div className="sm:col-span-2"><dt className="text-ink-500">Support Phone</dt><dd className="text-ink-900">{org.supportPhone ?? '—'}</dd></div>
            <div className="sm:col-span-2"><dt className="text-ink-500">Favicon URL</dt><dd className="text-ink-900 truncate max-w-xs">{org.faviconUrl ?? '—'}</dd></div>
            <div className="sm:col-span-2"><dt className="text-ink-500">Custom Domain</dt><dd className="text-ink-900">{org.customDomain ?? '—'}</dd></div>
            <div><dt className="text-ink-500">Branded Login</dt><dd className="text-ink-900">{org.enableBrandedLogin ? 'Enabled' : 'Disabled'}</dd></div>
            <div><dt className="text-ink-500">Custom Domain Feature</dt><dd className="text-ink-900">{org.enableCustomDomain ? 'Enabled' : 'Disabled'}</dd></div>
            <div className="sm:col-span-2"><dt className="text-ink-500">Terms of Service URL</dt><dd className="text-ink-900 truncate max-w-xs">{org.termsOfServiceUrl ?? '—'}</dd></div>
            <div className="sm:col-span-2"><dt className="text-ink-500">Privacy Policy URL</dt><dd className="text-ink-900 truncate max-w-xs">{org.privacyPolicyUrl ?? '—'}</dd></div>
          </dl>
        </section>

        {/* License */}
        <section className="space-y-4 border-t border-ink-200 pt-4">
          <h3 className="text-lg font-semibold text-ink-900">License & Seats</h3>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div><dt className="text-ink-500">Admin Seats</dt><dd className="text-ink-900">{org.licenseAdminSeats ?? '—'}</dd></div>
            <div><dt className="text-ink-500">Fleet Owner Seats</dt><dd className="text-ink-900">{org.licenseFleetOwnerSeats ?? '—'}</dd></div>
            <div><dt className="text-ink-500">Start Date</dt><dd className="text-ink-900">{org.licenseStartDate ? prettyDate(org.licenseStartDate) : '—'}</dd></div>
            <div><dt className="text-ink-500">End Date</dt><dd className="text-ink-900">{org.licenseEndDate ? prettyDate(org.licenseEndDate) : '—'}</dd></div>
            <div><dt className="text-ink-500">Grace Period (days)</dt><dd className="text-ink-900">{org.licenseGracePeriodDays ?? '—'}</dd></div>
          </dl>
        </section>

        {/* Features */}
        <section className="space-y-4 border-t border-ink-200 pt-4">
          <h3 className="text-lg font-semibold text-ink-900">Feature Flags</h3>
          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div><dt className="text-ink-500">Drivers Billable</dt><dd className="text-ink-900">{org.featureDriversBillable ? 'Enabled' : 'Disabled'}</dd></div>
            <div><dt className="text-ink-500">Custom Domain</dt><dd className="text-ink-900">{org.featureCustomDomain ? 'Enabled' : 'Disabled'}</dd></div>
            <div><dt className="text-ink-500">Branded Sender</dt><dd className="text-ink-900">{org.featureBrandedSender ? 'Enabled' : 'Disabled'}</dd></div>
          </dl>
        </section>
      </div>
      <div className="mt-4 flex justify-end">
        <button type="button" onClick={onClose} className="btn-ghost">Close</button>
      </div>
    </Modal>
  )
}

// ============================================================
// Edit Organisation Modal (White-label + Settings tabs)
// ============================================================
function EditOrganisationModal({
  org,
  form,
  setForm,
  settingsForm,
  setSettingsForm,
  onClose,
  onWhiteLabelSubmit,
  onSettingsSubmit,
  isWhiteLabelPending,
  isSettingsPending,
}: {
  org: OrganisationWhiteLabel
  form: OrganisationUpdate
  setForm: React.Dispatch<React.SetStateAction<OrganisationUpdate>>
  settingsForm: OrganisationUpdate
  setSettingsForm: React.Dispatch<React.SetStateAction<OrganisationUpdate>>
  onClose: () => void
  onWhiteLabelSubmit: (e: FormEvent) => Promise<void>
  onSettingsSubmit: (e: FormEvent) => Promise<void>
  isWhiteLabelPending: boolean
  isSettingsPending: boolean
}) {
  const [activeTab, setActiveTab] = useState<'whiteLabel' | 'settings'>('whiteLabel')

  return (
    <Modal open title={`Edit: ${org.name}`} onClose={onClose}>
      <div className="border-b border-ink-200 mb-4">
        <nav className="flex gap-1" role="tablist">
          <button
            role="tab"
            aria-selected={activeTab === 'whiteLabel'}
            onClick={() => setActiveTab('whiteLabel')}
            className={clsx('px-4 py-2 text-sm font-medium rounded-t transition-colors', activeTab === 'whiteLabel'
              ? 'bg-white text-brand-600 border-b-2 border-brand-600'
              : 'text-ink-500 hover:text-ink-700')}
          >
            White-label
          </button>
          <button
            role="tab"
            aria-selected={activeTab === 'settings'}
            onClick={() => setActiveTab('settings')}
            className={clsx('px-4 py-2 text-sm font-medium rounded-t transition-colors', activeTab === 'settings'
              ? 'bg-white text-brand-600 border-b-2 border-brand-600'
              : 'text-ink-500 hover:text-ink-700')}
          >
            Settings & License
          </button>
        </nav>
      </div>

      {activeTab === 'whiteLabel' && (
        <form onSubmit={onWhiteLabelSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <LabelInput id="displayName" label="Display Name">
              <Input id="displayName" value={form.displayName ?? ''} onChange={(e) => setForm({ ...form, displayName: e.target.value })} placeholder="Customer-facing name" />
            </LabelInput>
            <LabelInput id="logoUrl" label="Logo URL">
              <Input id="logoUrl" type="url" value={form.logoUrl ?? ''} onChange={(e) => setForm({ ...form, logoUrl: e.target.value })} placeholder="https://example.com/logo.png" />
            </LabelInput>
            <ColorInput id="primaryColor" label="Primary Color" value={form.primaryColor ?? '#3B82F6'} onChange={(v) => setForm({ ...form, primaryColor: v })} />
            <ColorInput id="accentColor" label="Accent Color" value={form.accentColor ?? '#10B981'} onChange={(v) => setForm({ ...form, accentColor: v })} />
            <LabelInput id="supportEmail" label="Support Email" className="sm:col-span-2">
              <Input id="supportEmail" type="email" value={form.supportEmail ?? ''} onChange={(e) => setForm({ ...form, supportEmail: e.target.value })} placeholder="support@example.com" />
            </LabelInput>
            <LabelInput id="supportPhone" label="Support Phone" className="sm:col-span-2">
              <Input id="supportPhone" value={form.supportPhone ?? ''} onChange={(e) => setForm({ ...form, supportPhone: e.target.value })} placeholder="+91 98765 43210" />
            </LabelInput>
            <LabelInput id="faviconUrl" label="Favicon URL" className="sm:col-span-2">
              <Input id="faviconUrl" type="url" value={form.faviconUrl ?? ''} onChange={(e) => setForm({ ...form, faviconUrl: e.target.value })} placeholder="https://example.com/favicon.ico" />
            </LabelInput>
            <LabelInput id="customDomain" label="Custom Domain" className="sm:col-span-2">
              <Input id="customDomain" value={form.customDomain ?? ''} onChange={(e) => setForm({ ...form, customDomain: e.target.value })} placeholder="app.example.com" />
            </LabelInput>
            <LabelInput id="termsOfServiceUrl" label="Terms of Service URL" className="sm:col-span-2">
              <Input id="termsOfServiceUrl" type="url" value={form.termsOfServiceUrl ?? ''} onChange={(e) => setForm({ ...form, termsOfServiceUrl: e.target.value })} placeholder="https://example.com/terms" />
            </LabelInput>
            <LabelInput id="privacyPolicyUrl" label="Privacy Policy URL" className="sm:col-span-2">
              <Input id="privacyPolicyUrl" type="url" value={form.privacyPolicyUrl ?? ''} onChange={(e) => setForm({ ...form, privacyPolicyUrl: e.target.value })} placeholder="https://example.com/privacy" />
            </LabelInput>
            <div className="sm:col-span-2">
              <LabelCheckbox
                id="enableBrandedLogin"
                label="Enable Branded Login Page"
                checked={form.enableBrandedLogin ?? false}
                onChange={(checked) => setForm({ ...form, enableBrandedLogin: checked })}
              />
            </div>
            <div className="sm:col-span-2">
              <LabelCheckbox
                id="enableCustomDomain"
                label="Enable Custom Domain"
                checked={form.enableCustomDomain ?? false}
                onChange={(checked) => setForm({ ...form, enableCustomDomain: checked })}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-4 border-t border-ink-200">
            <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
            <button type="submit" disabled={isWhiteLabelPending} className="btn-primary">
              {isWhiteLabelPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <>Save <Save className="h-4 w-4 ml-1" aria-hidden /></>}
            </button>
          </div>
        </form>
      )}

      {activeTab === 'settings' && (
        <form onSubmit={onSettingsSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <LabelInput id="status" label="Status">
              <OptionSelect
                id="status"
                value={settingsForm.status}
                onChange={(v) => setSettingsForm({ ...settingsForm, status: v as any })}
                options={STATUS_OPTIONS.filter(o => o.value)}
                placeholder="Select status"
              />
            </LabelInput>
            <LabelInput id="plan" label="Plan">
              <OptionSelect
                id="plan"
                value={settingsForm.plan}
                onChange={(v) => setSettingsForm({ ...settingsForm, plan: v as any })}
                options={PLAN_OPTIONS.filter(o => o.value)}
                placeholder="Select plan"
              />
            </LabelInput>
            <LabelInput id="defaultLanguage" label="Default Language">
              <OptionSelect
                id="defaultLanguage"
                value={settingsForm.defaultLanguage}
                onChange={(v) => setSettingsForm({ ...settingsForm, defaultLanguage: v })}
                options={LANGUAGE_OPTIONS}
                placeholder="Select language"
              />
            </LabelInput>
            <LabelInput id="licenseAdminSeats" label="Admin Seats">
              <Input id="licenseAdminSeats" type="number" min="0" value={settingsForm.licenseAdminSeats ?? 5} onChange={(e) => setSettingsForm({ ...settingsForm, licenseAdminSeats: parseInt(e.target.value) || 0 })} />
            </LabelInput>
            <LabelInput id="licenseFleetOwnerSeats" label="Fleet Owner Seats">
              <Input id="licenseFleetOwnerSeats" type="number" min="0" value={settingsForm.licenseFleetOwnerSeats ?? 10} onChange={(e) => setSettingsForm({ ...settingsForm, licenseFleetOwnerSeats: parseInt(e.target.value) || 0 })} />
            </LabelInput>
            <LabelInput id="licenseStartDate" label="License Start">
              <Input id="licenseStartDate" type="date" value={settingsForm.licenseStartDate ? settingsForm.licenseStartDate.split('T')[0] : ''} onChange={(e) => setSettingsForm({ ...settingsForm, licenseStartDate: e.target.value ? new Date(e.target.value).toISOString() : '' })} />
            </LabelInput>
            <LabelInput id="licenseEndDate" label="License End">
              <Input id="licenseEndDate" type="date" value={settingsForm.licenseEndDate ? settingsForm.licenseEndDate.split('T')[0] : ''} onChange={(e) => setSettingsForm({ ...settingsForm, licenseEndDate: e.target.value ? new Date(e.target.value).toISOString() : '' })} />
            </LabelInput>
            <LabelInput id="licenseGracePeriodDays" label="Grace Period (days)">
              <Input id="licenseGracePeriodDays" type="number" min="0" value={settingsForm.licenseGracePeriodDays ?? 30} onChange={(e) => setSettingsForm({ ...settingsForm, licenseGracePeriodDays: parseInt(e.target.value) || 0 })} />
            </LabelInput>
            <div>
              <LabelCheckbox
                id="featureDriversBillable"
                label="Drivers Billable"
                checked={settingsForm.featureDriversBillable ?? false}
                onChange={(checked) => setSettingsForm({ ...settingsForm, featureDriversBillable: checked })}
              />
            </div>
            <div>
              <LabelCheckbox
                id="featureCustomDomain"
                label="Custom Domain Feature"
                checked={settingsForm.featureCustomDomain ?? false}
                onChange={(checked) => setSettingsForm({ ...settingsForm, featureCustomDomain: checked })}
              />
            </div>
            <div>
              <LabelCheckbox
                id="featureBrandedSender"
                label="Branded Sender"
                checked={settingsForm.featureBrandedSender ?? false}
                onChange={(checked) => setSettingsForm({ ...settingsForm, featureBrandedSender: checked })}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-4 border-t border-ink-200">
            <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
            <button type="submit" disabled={isSettingsPending} className="btn-primary">
              {isSettingsPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <>Save <Save className="h-4 w-4 ml-1" aria-hidden /></>}
            </button>
          </div>
        </form>
      )}
    </Modal>
  )
}

// ============================================================
// Create Organisation Modal
// ============================================================
function CreateOrganisationModal({
  form,
  setForm,
  onClose,
  onSubmit,
  isPending,
}: {
  form: OrganisationCreate
  setForm: React.Dispatch<React.SetStateAction<OrganisationCreate>>
  onClose: () => void
  onSubmit: (e: FormEvent) => Promise<void>
  isPending: boolean
}) {
  return (
    <Modal open title="Create New Organisation" onClose={onClose}>
      <form onSubmit={onSubmit} className="space-y-4 max-h-[80vh] overflow-y-auto">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Basic */}
          <div className="sm:col-span-2 border-b border-ink-200 pb-4">
            <h3 className="text-lg font-semibold text-ink-900 mb-3">Basic Information</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <LabelInput id="name" label="Organisation Name" required>
                <Input id="name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Acme Logistics" />
              </LabelInput>
              <LabelInput id="gstNo" label="GST Number">
                <Input id="gstNo" value={form.gstNo ?? ''} onChange={(e) => setForm({ ...form, gstNo: e.target.value })} placeholder="29AAACA1234A1Z5" />
              </LabelInput>
              <LabelInput id="status" label="Status">
                <OptionSelect
                  id="status"
                  value={form.status}
                  onChange={(v) => setForm({ ...form, status: v as any })}
                  options={STATUS_OPTIONS.filter(o => o.value)}
                  placeholder="Select status"
                />
              </LabelInput>
              <LabelInput id="plan" label="Plan">
                <OptionSelect
                  id="plan"
                  value={form.plan}
                  onChange={(v) => setForm({ ...form, plan: v as any })}
                  options={PLAN_OPTIONS.filter(o => o.value)}
                  placeholder="Select plan"
                />
              </LabelInput>
              <LabelInput id="defaultLanguage" label="Default Language">
                <OptionSelect
                  id="defaultLanguage"
                  value={form.defaultLanguage ?? 'en'}
                  onChange={(v) => setForm({ ...form, defaultLanguage: v })}
                  options={LANGUAGE_OPTIONS}
                  placeholder="Select language"
                />
              </LabelInput>
            </div>
          </div>

          {/* White-label */}
          <div className="sm:col-span-2 border-b border-ink-200 pb-4">
            <h3 className="text-lg font-semibold text-ink-900 mb-3">White-label Configuration</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <LabelInput id="displayName" label="Display Name">
                <Input id="displayName" value={form.displayName ?? ''} onChange={(e) => setForm({ ...form, displayName: e.target.value })} placeholder="Acme Fleet" />
              </LabelInput>
              <LabelInput id="logoUrl" label="Logo URL">
                <Input id="logoUrl" type="url" value={form.logoUrl ?? ''} onChange={(e) => setForm({ ...form, logoUrl: e.target.value })} placeholder="https://example.com/logo.png" />
              </LabelInput>
              <ColorInput id="primaryColor" label="Primary Color" value={form.primaryColor ?? '#3B82F6'} onChange={(v) => setForm({ ...form, primaryColor: v })} />
              <ColorInput id="accentColor" label="Accent Color" value={form.accentColor ?? '#10B981'} onChange={(v) => setForm({ ...form, accentColor: v })} />
              <LabelInput id="supportEmail" label="Support Email" className="sm:col-span-2">
                <Input id="supportEmail" type="email" value={form.supportEmail ?? ''} onChange={(e) => setForm({ ...form, supportEmail: e.target.value })} placeholder="support@example.com" />
              </LabelInput>
              <LabelInput id="supportPhone" label="Support Phone" className="sm:col-span-2">
                <Input id="supportPhone" value={form.supportPhone ?? ''} onChange={(e) => setForm({ ...form, supportPhone: e.target.value })} placeholder="+91 98765 43210" />
              </LabelInput>
              <LabelInput id="faviconUrl" label="Favicon URL" className="sm:col-span-2">
                <Input id="faviconUrl" type="url" value={form.faviconUrl ?? ''} onChange={(e) => setForm({ ...form, faviconUrl: e.target.value })} placeholder="https://example.com/favicon.ico" />
              </LabelInput>
              <LabelInput id="customDomain" label="Custom Domain" className="sm:col-span-2">
                <Input id="customDomain" value={form.customDomain ?? ''} onChange={(e) => setForm({ ...form, customDomain: e.target.value })} placeholder="app.example.com" />
              </LabelInput>
              <LabelInput id="termsOfServiceUrl" label="Terms of Service URL" className="sm:col-span-2">
                <Input id="termsOfServiceUrl" type="url" value={form.termsOfServiceUrl ?? ''} onChange={(e) => setForm({ ...form, termsOfServiceUrl: e.target.value })} placeholder="https://example.com/terms" />
              </LabelInput>
              <LabelInput id="privacyPolicyUrl" label="Privacy Policy URL" className="sm:col-span-2">
                <Input id="privacyPolicyUrl" type="url" value={form.privacyPolicyUrl ?? ''} onChange={(e) => setForm({ ...form, privacyPolicyUrl: e.target.value })} placeholder="https://example.com/privacy" />
              </LabelInput>
              <div className="sm:col-span-2">
                <LabelCheckbox
                  id="enableBrandedLogin"
                  label="Enable Branded Login Page"
                  checked={form.enableBrandedLogin ?? false}
                  onChange={(checked) => setForm({ ...form, enableBrandedLogin: checked })}
                />
              </div>
              <div className="sm:col-span-2">
                <LabelCheckbox
                  id="enableCustomDomain"
                  label="Enable Custom Domain"
                  checked={form.enableCustomDomain ?? false}
                  onChange={(checked) => setForm({ ...form, enableCustomDomain: checked })}
                />
              </div>
            </div>
          </div>

          {/* License & Features */}
          <div className="sm:col-span-2">
            <h3 className="text-lg font-semibold text-ink-900 mb-3">License & Features</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <LabelInput id="licenseAdminSeats" label="Admin Seats">
                <Input id="licenseAdminSeats" type="number" min="0" value={form.licenseAdminSeats ?? 5} onChange={(e) => setForm({ ...form, licenseAdminSeats: parseInt(e.target.value) || 0 })} />
              </LabelInput>
              <LabelInput id="licenseFleetOwnerSeats" label="Fleet Owner Seats">
                <Input id="licenseFleetOwnerSeats" type="number" min="0" value={form.licenseFleetOwnerSeats ?? 10} onChange={(e) => setForm({ ...form, licenseFleetOwnerSeats: parseInt(e.target.value) || 0 })} />
              </LabelInput>
              <LabelInput id="licenseStartDate" label="License Start">
                <Input id="licenseStartDate" type="date" value={form.licenseStartDate ? form.licenseStartDate.split('T')[0] : ''} onChange={(e) => setForm({ ...form, licenseStartDate: e.target.value ? new Date(e.target.value).toISOString() : '' })} />
              </LabelInput>
              <LabelInput id="licenseEndDate" label="License End">
                <Input id="licenseEndDate" type="date" value={form.licenseEndDate ? form.licenseEndDate.split('T')[0] : ''} onChange={(e) => setForm({ ...form, licenseEndDate: e.target.value ? new Date(e.target.value).toISOString() : '' })} />
              </LabelInput>
              <LabelInput id="licenseGracePeriodDays" label="Grace Period (days)">
                <Input id="licenseGracePeriodDays" type="number" min="0" value={form.licenseGracePeriodDays ?? 30} onChange={(e) => setForm({ ...form, licenseGracePeriodDays: parseInt(e.target.value) || 0 })} />
              </LabelInput>
              <div>
                <LabelCheckbox
                  id="featureDriversBillable"
                  label="Drivers Billable"
                  checked={form.featureDriversBillable ?? false}
                  onChange={(checked) => setForm({ ...form, featureDriversBillable: checked })}
                />
              </div>
              <div>
                <LabelCheckbox
                  id="featureCustomDomain"
                  label="Custom Domain Feature"
                  checked={form.featureCustomDomain ?? false}
                  onChange={(checked) => setForm({ ...form, featureCustomDomain: checked })}
                />
              </div>
              <div>
                <LabelCheckbox
                  id="featureBrandedSender"
                  label="Branded Sender"
                  checked={form.featureBrandedSender ?? false}
                  onChange={(checked) => setForm({ ...form, featureBrandedSender: checked })}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t border-ink-200">
          <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
          <button type="submit" disabled={isPending} className="btn-primary">
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <>Create <Save className="h-4 w-4 ml-1" aria-hidden /></>}
          </button>
        </div>
      </form>
    </Modal>
  )
}