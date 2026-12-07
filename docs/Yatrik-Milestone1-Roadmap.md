# Yatrik — Next Milestone Roadmap

**Milestone:** Role-based fleet operations, licensing, and white-label organisations  
**Outcome:** Move Yatrik from a working multi-tenant foundation to a usable operational product for platform operators, customer organisations, fleet owners, and drivers.

## Milestone goal

Deliver secure role-based fleet operations with organisation-specific branding and centrally managed Admin and Fleet Owner licenses. Each person sees only the right organisation and fleet data; platform operators control subscriptions and tenant lifecycle; customer teams can onboard users and run trips under their own brand.

## Roles and access boundaries

| Role | Scope | Primary capabilities |
|---|---|---|
| **Super Admin** | Entire Yatrik platform | Create, suspend, and inspect organisations; manage platform-wide configuration; set license plans, seat limits, status, and expiry for each organisation Admin and Fleet Owner; assign or revoke licensed seats; manage white-label defaults; view platform health and aggregate usage; audit administrative actions. No routine access to tenant operational data unless explicitly authorised and audited. |
| **Admin** | One organisation | Manage organisation profile, users, role assignments, and access; invite Fleet Owners and Drivers within available license/seat limits; view organisation-wide vehicles, trips, ledger, and reports; configure permitted organisation settings and branding. Cannot access another organisation or change license entitlements. |
| **Fleet Owner** | Assigned fleet(s) within an organisation | With an active license, manage assigned vehicles and drivers; create and dispatch trips; monitor trip status; record operational expenses; review fleet-level reports. Cannot administer platform, organisation-wide users/settings, or license entitlements. |
| **Driver** | Own profile and assigned trips | View assigned trips and essential trip details; accept/decline or acknowledge assignments; update trip lifecycle (start, stop, complete); submit odometer, notes, and proof/expense details where enabled; view own trip history. Cannot browse other drivers' or fleet-wide records. |

**Access rule:** Every request must be authorised by role and resource scope. Organisation membership and `organisation_id` must be enforced server-side; hiding a screen or button is not security. Fleet Owner access should be limited to explicitly assigned fleets/vehicles. Driver access should be limited to the authenticated driver and assigned trips.

## White-label and license model

- **White-label scope:** Each organisation can set its display name, logo, primary/accent colours, and support contact. Apply the brand to sign-in, invitation, navigation, and notification templates while retaining Yatrik platform ownership and required legal/security notices.
- **Domain and email branding:** Treat custom domains, branded sender domains, and per-organisation email delivery as a later extension unless required for initial launch; they need domain verification, certificate, and deliverability workflows.
- **License owner:** Super Admin controls each organisation's commercial entitlement and the named Admin/Fleet Owner license seats. Admins can invite eligible users only within assigned seat limits and cannot raise limits, change plans, or bypass expiry/suspension.
- **Entitlement fields:** Plan/tier, licensed Admin seats, licensed Fleet Owner seats, start/end dates, status (trial, active, grace, suspended, expired), and optional feature entitlements. Drivers can be included as non-billable operational users in the initial model; make this configurable if the business model differs.
- **Enforcement:** Check license and seat availability on invite, activation, privileged actions, and session issuance/refresh. Decide the grace-period policy. On expiry or suspension, block licensed role access and preserve tenant data for renewal/reactivation; do not silently delete data. Define whether drivers can continue active trips during grace/suspension.
- **Audit and visibility:** Record who changed a license, old/new values, reason, and timestamp. Show Admins their current limits and usage, remaining seats, and renewal status; show Super Admin the full license ledger and organisation status.

## Proposed delivery sequence

### 1. Identity, roles, and tenant-safe authorisation — P0

- Define canonical roles and permissions, including a documented mapping from existing user records/roles.
- Add organisation membership and, if needed, fleet assignment relationships for users.
- Issue role and organisation claims in access tokens, or load authoritative membership during request authorisation; define how permission changes take effect when tokens are still valid.
- Add shared gateway/service authorisation conventions and enforce checks in each owning service, not only at the gateway.
- Add audit events for role changes, organisation suspension, invitations, and privileged access.
- Define safe bootstrap for the first Super Admin and prevent tenant users from self-assigning privileged roles.

**Acceptance:** A user cannot read or mutate another organisation's data by changing an identifier in a URL, request body, or query. A user without a required role receives a consistent 403; unauthenticated requests receive 401. Privilege changes and organisation suspension take effect within the agreed token/session policy.

### 2. Organisation onboarding, licensing, and user administration — P0

- Super Admin assigns an organisation plan and explicit Admin/Fleet Owner seat limits, dates, and status when creating or updating an organisation.
- Provide a license overview with seat usage, remaining seats, expiry, and renewal/suspension actions. Enforce one active licensed seat per Admin/Fleet Owner identity in the organisation.
- Admin can invite eligible users only within the available role-specific seat allowance; prevent duplicate active seats and define how deactivation releases a seat.
- Provide clear upgrade/contact-Super-Admin states when a seat limit is reached or a license expires.

- Super Admin can create an organisation, assign its first licensed Admin, suspend/reactivate it, inspect status, and change its license entitlements.
- Admin can invite users, assign permitted roles, deactivate/reactivate users, and resend/revoke invitations.
- Use the existing OTP/email authentication paths for account verification and onboarding; define invitation expiry and one-time use.
- Show membership, role, license seat status, account status, and last sign-in where available; record who made administrative changes.
- Admin can configure allowed white-label fields and preview the organisation-branded sign-in/invitation experience.

**Acceptance:** New users can complete a verified invite and land in the correct organisation. Suspended organisations and deactivated users cannot obtain usable sessions. Admins cannot grant Super Admin or access another organisation. Invites cannot exceed role-specific licensed seat limits; expiry/suspension blocks licensed access under the agreed grace policy; the branded experience displays the correct organisation identity.

### 3. Fleet Owner operations — P0

- Provide Fleet Owner dashboard with assigned fleet summary and actionable trip status.
- Support vehicle and driver assignment, trip creation, driver assignment, dispatch, cancellation, and operational status visibility using existing Fleet and Trip services.
- Apply explicit vehicle/fleet ownership or assignment checks to all list, detail, and mutation endpoints.
- Connect relevant Ledger entries to the organisation and fleet/trip context; provide basic fleet-level totals.

**Acceptance:** Fleet Owners only see and operate assigned assets; dispatch cannot create overlapping active assignments for the same vehicle/driver unless the product explicitly allows it; trip and ledger changes are attributable to an actor.

### 4. Driver trip workflow — P0

- Deliver a mobile-friendly driver experience (responsive web first unless a native app is already planned).
- Show assigned trip, pickup/destination and operational instructions, plus vehicle details needed to perform the trip.
- Support assignment acknowledgement, start, progress update, completion, and exception reporting (for example delay, breakdown, or unable to complete).
- Capture timestamps and actor identity; preserve a trip event history. Make offline behavior explicit if connectivity is unavailable.

**Acceptance:** Drivers can only access their own profile and assigned trips. Invalid state transitions are rejected. A completed trip retains a timestamped history and is visible to authorised Admins/Fleet Owners.

### 5. Role-aware reporting, reliability, and release — P1

- Tailor dashboards and reports to platform, organisation, fleet, or driver scope.
- Add filtering and pagination to operational lists; provide empty, loading, and error states in the React app.
- Add service-level audit/diagnostic visibility for authentication failures and denied access without logging secrets or OTPs.
- Verify PostgreSQL/Docker configuration, migrations, environment secrets, health checks, and deployment runbook for the full service set.
- Add automated integration coverage for role and tenant boundaries, refresh-token rotation/revocation, invitations, and trip state transitions.

**Acceptance:** Reports use the same tenant and role boundaries as source records. A clean deployment can start all services against PostgreSQL, and health checks distinguish ready from unavailable dependencies.

## Suggested prioritisation

**Release blocker (P0):** tenant-safe RBAC; Super Admin organisation lifecycle and Admin/Fleet Owner license controls; seat enforcement and expiry behavior; Admin invitations and role management; baseline organisation branding; Fleet Owner vehicle/driver/trip dispatch workflows; Driver trip lifecycle; audit trail for privileged changes.

**Follow-up (P1):** custom domains and branded sender domains; richer dashboards and reports; exports; notifications; driver document capture; configurable organisation policies; production observability and operational hardening.

**Defer until validated (P2):** live GPS tracking, route optimisation, payroll, maintenance planning, advanced analytics, native driver apps, and complex approval workflows. These add meaningful scope and should be prioritised from customer feedback and operational needs.

## Suggested milestone checkpoints

1. **Foundation:** role/permission matrix agreed; tenant and fleet ownership model documented; API threat scenarios reviewed.
2. **Administration:** organisation lifecycle, invitations, membership management, and audit events work end to end.
3. **Operations:** Fleet Owner dispatch and Driver trip workflows work against the existing services.
4. **Commercial and brand readiness:** license assignment, seat usage, expiry handling, audit trail, and organisation branding work end to end.
5. **Release candidate:** role-specific frontend navigation, tenant isolation coverage, PostgreSQL/Docker deployment path, and release notes are ready.

## Cross-cutting requirements

- **Security:** deny by default; validate access in the service that owns the data; avoid trusting client-supplied `organisation_id`; protect refresh-token rotation and revoke sessions on suspension/deactivation according to policy.
- **Data model:** define whether a person can belong to multiple organisations and whether Fleet Owners can manage multiple fleets before finalising membership constraints. Model licenses separately from roles so subscription status and role assignment can be audited and changed independently.
- **Auditability:** capture actor, action, resource, organisation, timestamp, and outcome for privileged and operational state changes; never store OTPs or tokens in audit logs.
- **UX:** role-specific navigation should reflect permissions, but API enforcement remains authoritative; make denied access and expired invitations understandable.
- **Compatibility:** establish migration/backfill behavior for existing users and records before enabling enforcement in production. Assign existing Admins and Fleet Owners a documented initial license state.
- **White-label safety:** constrain logo formats/size and theme values, maintain accessible contrast, and provide a platform fallback if an organisation brand asset is unavailable.

## Decisions to confirm during planning

1. Can a user belong to more than one organisation, or is membership strictly one-to-one?
2. Does Admin manage every fleet in an organisation, or can access also be restricted to selected fleets?
3. Should a driver acknowledge/accept assignments, or are dispatch assignments immediately binding?
4. Is responsive web sufficient for this milestone, or is a native/mobile app required?
5. What operational data is mandatory at trip completion (odometer, proof of delivery, expenses, signatures, photos)?
6. Are licenses per named Admin/Fleet Owner seat, per organisation, or both? Are Drivers billable or included?
7. What are the plan tiers, seat limits, grace period, renewal process, and behavior for active trips after expiry/suspension?
8. Which white-label elements are required at launch, and are custom domains required in this milestone?

## Definition of done

- All four roles have documented permissions and role-appropriate user journeys.
- Super Admin can assign, change, suspend, and audit Admin and Fleet Owner licenses; seat limits and license status are enforced in backend workflows.
- Organisation branding is applied consistently to the agreed customer-facing touchpoints and remains tenant-scoped.
- Tenant and resource-level access is enforced in backend services and covered by automated integration checks.
- Organisation and user lifecycle actions are audited and have defined effects on active sessions.
- Fleet Owner and Driver trip workflows complete end to end through the gateway and frontend.
- PostgreSQL Docker deployment and the development H2 setup both start with documented configuration.
- Product decisions above are resolved or explicitly recorded as out of scope for this release.

