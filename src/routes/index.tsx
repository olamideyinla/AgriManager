import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { MobileShell } from '../shared/layouts/MobileShell'
import { ScrollToTop } from '../shared/components/ScrollToTop'
import { ProtectedRoute, GuestRoute, AdminRoute } from '../shared/components/ProtectedRoute'
import { CountryGate } from '../shared/components/CountryGate'
import { PartnerRoute } from '../shared/components/PartnerRoute'
import { InstitutionRoute } from '../shared/components/InstitutionRoute'
import { SEO_PAGES } from '../features/landing/config/seoPages'
import { GEO_PAGES } from '../features/landing/config/geoPages'
import { CALCULATORS } from '../features/calculators/config'
import { ARTICLES, nonEmptyCategories } from '../features/blog/content'

// Admin pages
const AdminContactsPage           = lazy(() => import('../features/admin/AdminContactsPage'))
const AdminUsersPage              = lazy(() => import('../features/admin/AdminUsersPage'))
const AdminPartnersPage           = lazy(() => import('../features/admin/AdminPartnersPage'))
const AdminUserReferralsPage      = lazy(() => import('../features/admin/AdminUserReferralsPage'))
const AdminPartnerDetailPage      = lazy(() => import('../features/admin/AdminPartnerDetailPage'))
const AdminPartnerPerformancePage = lazy(() => import('../features/admin/AdminPartnerPerformancePage'))
const AdminPartnerEnquiriesPage   = lazy(() => import('../features/admin/AdminPartnerEnquiriesPage'))
const AdminPartnerAgreementsPage      = lazy(() => import('../features/admin/AdminPartnerAgreementsPage'))
const AdminPartnerAgreementDetailPage = lazy(() => import('../features/admin/AdminPartnerAgreementDetailPage'))
const AdminAuditLogPage = lazy(() => import('../features/admin/AdminAuditLogPage'))
const AdminInstitutionsPage       = lazy(() => import('../features/admin/AdminInstitutionsPage'))
const AdminInstitutionDetailPage  = lazy(() => import('../features/admin/AdminInstitutionDetailPage'))

// Partner pages (public + portal)
const LandingPartnersPage       = lazy(() => import('../features/partners/LandingPartnersPage'))
const PartnerApplyPage          = lazy(() => import('../features/partners/PartnerApplyPage'))
const BusinessPartnerApplyPage  = lazy(() => import('../features/partners/BusinessPartnerApplyPage'))
const InstitutionalEnquiryPage  = lazy(() => import('../features/partners/InstitutionalEnquiryPage'))
const StrategicEnquiryPage      = lazy(() => import('../features/partners/StrategicEnquiryPage'))
const PartnerSignInPage     = lazy(() => import('../features/partners/PartnerSignInPage'))
const PartnerPortalLayout   = lazy(() => import('../features/partners/portal/PartnerPortalLayout'))
const PartnerDashboardPage  = lazy(() => import('../features/partners/portal/PartnerDashboardPage'))
const PartnerReferralsPage  = lazy(() => import('../features/partners/portal/PartnerReferralsPage'))
const PartnerEarningsPage   = lazy(() => import('../features/partners/portal/PartnerEarningsPage'))
const PartnerToolkitPage    = lazy(() => import('../features/partners/portal/PartnerToolkitPage'))
const PartnerNetworkPage    = lazy(() => import('../features/partners/portal/PartnerNetworkPage'))
const PartnerTeamPage       = lazy(() => import('../features/partners/portal/PartnerTeamPage'))

// Institution pages (sign-in/join + portal)
const InstitutionSignInPage     = lazy(() => import('../features/institutions/InstitutionSignInPage'))
const InstitutionJoinPage       = lazy(() => import('../features/institutions/InstitutionJoinPage'))
const InstitutionPortalLayout   = lazy(() => import('../features/institutions/portal/InstitutionPortalLayout'))
const InstitutionDashboardPage  = lazy(() => import('../features/institutions/portal/InstitutionDashboardPage'))
const ProgrammesListPage        = lazy(() => import('../features/institutions/portal/ProgrammesListPage'))
const ProgrammeDetailPage       = lazy(() => import('../features/institutions/portal/ProgrammeDetailPage'))
const FieldOfficersPage         = lazy(() => import('../features/institutions/portal/FieldOfficersPage'))
const InstitutionBillingPage    = lazy(() => import('../features/institutions/portal/BillingPage'))

// Landing pages (public)
const HomePage     = lazy(() => import('../features/landing/home/HomePage'))
const PrivacyPage  = lazy(() => import('../features/landing/PrivacyPage'))
const TermsPage    = lazy(() => import('../features/landing/TermsPage'))
const ContactPage  = lazy(() => import('../features/landing/ContactPage'))
const FeaturesPage = lazy(() => import('../features/landing/FeaturesPage'))
const WhyAgriManagerXPage = lazy(() => import('../features/landing/WhyAgriManagerXPage'))
const HowItWorksPage = lazy(() => import('../features/landing/home/HowItWorksPage'))
const SolutionPage = lazy(() => import('../features/landing/SolutionPage'))
const AboutPage    = lazy(() => import('../features/landing/AboutPage'))
const PricingPage  = lazy(() => import('../features/landing/PricingPage'))
const SeoLandingPage = lazy(() => import('../features/landing/SeoLandingPage'))
const GeoLandingPage = lazy(() => import('../features/landing/GeoLandingPage'))
const CalculatorPage = lazy(() => import('../features/calculators/CalculatorPage'))
const CalculatorsHubPage = lazy(() => import('../features/calculators/CalculatorsHubPage'))
const BlogHubPage = lazy(() => import('../features/blog/BlogHubPage'))
const BlogCategoryPage = lazy(() => import('../features/blog/CategoryPage'))
const ArticlePage = lazy(() => import('../features/blog/ArticlePage'))

// Auth pages (guest only)
const WelcomePage = lazy(() => import('../features/auth/pages/WelcomePage'))
const SignInPage = lazy(() => import('../features/auth/pages/SignInPage'))
const SignUpPage = lazy(() => import('../features/auth/pages/SignUpPage'))
const ForgotPasswordPage = lazy(() => import('../features/auth/pages/ForgotPasswordPage'))
const ResetPasswordPage  = lazy(() => import('../features/auth/pages/ResetPasswordPage'))
const AcceptInvitePage = lazy(() => import('../features/auth/pages/AcceptInvitePage'))

// Feature pages (auth required)
const FarmSetupPage = lazy(() => import('../features/farm-setup/FarmSetupPage'))
const DashboardPage = lazy(() => import('../features/dashboard/DashboardPage'))
const DailyEntryPage = lazy(() => import('../features/daily-entry/DailyEntryPage'))
const EntryFormDispatcher = lazy(() => import('../features/daily-entry/EntryFormDispatcher'))
const GridEntryScreen = lazy(() => import('../features/daily-entry/GridEntryScreen'))
const ReportsPage = lazy(() => import('../features/reports/ReportsPage'))
const InventoryPage = lazy(() => import('../features/inventory/InventoryPage'))
const MorePage = lazy(() => import('../features/settings/MorePage'))
const AlertsPage = lazy(() => import('../features/alerts/AlertsPage'))
const EnterprisesPage = lazy(() => import('../features/enterprises/EnterprisesPage'))
const EnterpriseDetailPage = lazy(() => import('../features/enterprises/EnterpriseDetailPage'))
const FinancialsPage = lazy(() => import('../features/financials/FinancialsPage'))

// Inventory sub-pages
const InventoryItemDetail  = lazy(() => import('../features/inventory/InventoryItemDetail'))
const ReceiveStockForm     = lazy(() => import('../features/inventory/forms/ReceiveStockForm'))
const IssueStockForm       = lazy(() => import('../features/inventory/forms/IssueStockForm'))
const StockAdjustmentForm  = lazy(() => import('../features/inventory/forms/StockAdjustmentForm'))
const AddInventoryItemForm = lazy(() => import('../features/inventory/forms/AddInventoryItemForm'))

// Financials sub-pages
const AccountsReceivable   = lazy(() => import('../features/financials/AccountsReceivable'))
const RecordSaleForm       = lazy(() => import('../features/financials/forms/RecordSaleForm'))
const RecordExpenseForm    = lazy(() => import('../features/financials/forms/RecordExpenseForm'))

// Reports sub-pages
const ReportConfigPage     = lazy(() => import('../features/reports/ReportConfigPage'))
const ReportViewPage       = lazy(() => import('../features/reports/ReportViewPage'))

// Alerts sub-pages
const AlertSettingsPage    = lazy(() => import('../features/alerts/AlertSettingsPage'))

// Sync page
const SyncStatusPage       = lazy(() => import('../features/sync/SyncStatusPage'))

// Worker entry page
const WorkerEntryPage      = lazy(() => import('../features/daily-entry/WorkerEntryPage'))

// Team management (owner only)
const TeamPage             = lazy(() => import('../features/settings/team/TeamPage'))
const InviteMemberForm     = lazy(() => import('../features/settings/team/InviteMemberForm'))
const MemberDetailPage     = lazy(() => import('../features/settings/team/MemberDetailPage'))

// Activity log (owner/manager)
const ActivityLogPage      = lazy(() => import('../features/settings/ActivityLogPage'))

// Data management
const DataManagement       = lazy(() => import('../features/settings/DataManagement'))

// CSV farm setup import
const SetupImportWizard    = lazy(() => import('../features/import/SetupImportWizard'))

// Labor pages
const LaborHomePage        = lazy(() => import('../features/labor/LaborHomePage'))
const WorkerDetailPage     = lazy(() => import('../features/labor/WorkerDetailPage'))

// Worker task pages
const WorkerTasksPage      = lazy(() => import('../features/worker-tasks/WorkerTasksPage'))
const WorkerHistoryPage    = lazy(() => import('../features/worker-tasks/WorkerHistoryPage'))
const SupervisorTaskDashboard = lazy(() => import('../features/worker-tasks/SupervisorTaskDashboard'))

// Task & reminder settings pages
const TaskTemplatesPage    = lazy(() => import('../features/settings/task-templates/TaskTemplatesPage'))
const WorkerReminderSettings = lazy(() => import('../features/settings/WorkerReminderSettings'))

// Health pages
const HealthSchedulePage   = lazy(() => import('../features/health/HealthSchedulePage'))
const ProtocolManagement   = lazy(() => import('../features/health/ProtocolManagement'))

// Profile settings
const ProfilePage              = lazy(() => import('../features/settings/ProfilePage'))
const FarmLocationsPage        = lazy(() => import('../features/settings/FarmLocationsPage'))
const ReferralsPage            = lazy(() => import('../features/settings/ReferralsPage'))

// Subscription pages
const SubscriptionPage         = lazy(() => import('../features/settings/SubscriptionPage'))
const SubscriptionPaymentPage  = lazy(() => import('../features/settings/SubscriptionPaymentPage'))

// Invoicing pages
const InvoicingPage        = lazy(() => import('../features/invoicing/InvoicingPage'))
const CreateInvoicePage    = lazy(() => import('../features/invoicing/CreateInvoicePage'))
const CreateReceiptPage    = lazy(() => import('../features/invoicing/CreateReceiptPage'))
const InvoiceDetailPage    = lazy(() => import('../features/invoicing/InvoiceDetailPage'))
const ReceiptDetailPage    = lazy(() => import('../features/invoicing/ReceiptDetailPage'))
const InvoiceSettingsPage  = lazy(() => import('../features/invoicing/InvoiceSettingsPage'))

// Payroll pages
const PayrollPage          = lazy(() => import('../features/payroll/PayrollPage'))
const PayrollSettingsPage  = lazy(() => import('../features/payroll/PayrollSettingsPage'))
const WorkerPayrollSetup   = lazy(() => import('../features/payroll/WorkerPayrollSetup'))
const RunPayrollFlow       = lazy(() => import('../features/payroll/RunPayrollFlow'))
const PayslipDetailPage    = lazy(() => import('../features/payroll/PayslipDetailPage'))

// Enterprise record forms
const BatchCloseoutForm   = lazy(() => import('../features/enterprises/records/BatchCloseoutForm'))
const ThinningRecordForm  = lazy(() => import('../features/enterprises/records/ThinningRecordForm'))
const PlacementRecordForm = lazy(() => import('../features/enterprises/records/PlacementRecordForm'))
const FishStockingForm    = lazy(() => import('../features/enterprises/records/FishStockingForm'))
const LitterConditionForm = lazy(() => import('../features/enterprises/records/LitterConditionForm'))
const SoilTestForm        = lazy(() => import('../features/enterprises/records/SoilTestForm'))
const PostHarvestForm     = lazy(() => import('../features/enterprises/records/PostHarvestForm'))

// Decision support tools
const DecisionToolsPage    = lazy(() => import('../features/decision-support/DecisionToolsPage'))
const BroilerSellCalculator= lazy(() => import('../features/decision-support/BroilerSellCalculator'))
const LayerDepletionAnalyzer=lazy(() => import('../features/decision-support/LayerDepletionAnalyzer'))
const BatchPlanner          = lazy(() => import('../features/decision-support/BatchPlanner'))
const BenchmarkTool         = lazy(() => import('../features/decision-support/BenchmarkTool'))
const PlanningCalendar      = lazy(() => import('../features/decision-support/PlanningCalendar'))
const BreakEvenCalculator   = lazy(() => import('../features/decision-support/BreakEvenCalculator'))
const FeedCostAnalyzer      = lazy(() => import('../features/decision-support/FeedCostAnalyzer'))

// Animal registry pages
const AnimalRegistryPage    = lazy(() => import('../features/enterprises/animals/AnimalRegistryPage'))
const RegisterAnimalForm    = lazy(() => import('../features/enterprises/animals/RegisterAnimalForm'))
const AnimalDetailPage      = lazy(() => import('../features/enterprises/animals/AnimalDetailPage'))
const AddWeightEntryForm    = lazy(() => import('../features/enterprises/animals/AddWeightEntryForm'))

// Enterprise budget
const EnterpriseBudgetForm  = lazy(() => import('../features/enterprises/budget/EnterpriseBudgetForm'))

// Recurring transactions
const RecurringTransactionsPage = lazy(() => import('../features/financials/RecurringTransactionsPage'))
const RecurringTransactionForm  = lazy(() => import('../features/financials/RecurringTransactionForm'))

// Loan readiness report
const LoanReadinessPage = lazy(() => import('../features/reports/LoanReadinessPage'))

// Phase 4 — Procurement + Budgets + Production Efficiency
const PurchaseOrdersPage       = lazy(() => import('../features/procurement/PurchaseOrdersPage'))
const CreatePurchaseOrderForm  = lazy(() => import('../features/procurement/CreatePurchaseOrderForm'))
const PurchaseOrderDetailPage  = lazy(() => import('../features/procurement/PurchaseOrderDetailPage'))
const FinancialBudgetPage      = lazy(() => import('../features/financials/FinancialBudgetPage'))
const ProductionEfficiencyPage = lazy(() => import('../features/reports/ProductionEfficiencyPage'))

// Phase 5 — Reproductive Events + Withdrawal Tracker + Batch Comparison + Market Prices
const RecordReproductiveEventForm = lazy(() => import('../features/enterprises/reproduction/RecordReproductiveEventForm'))
const WithdrawalTrackerPage       = lazy(() => import('../features/health/WithdrawalTrackerPage'))
const BatchComparisonPage         = lazy(() => import('../features/reports/BatchComparisonPage'))
const MarketPricePage             = lazy(() => import('../features/decision-support/MarketPricePage'))

// Machinery & Equipment (Pro)
const MachineryPage                 = lazy(() => import('../features/machinery/MachineryPage'))
const MachineDetailPage             = lazy(() => import('../features/machinery/MachineDetailPage'))
const AddMachineForm                = lazy(() => import('../features/machinery/forms/AddMachineForm'))
const RecordMaintenanceForm         = lazy(() => import('../features/machinery/forms/RecordMaintenanceForm'))
const AddMaintenanceScheduleForm    = lazy(() => import('../features/machinery/forms/AddMaintenanceScheduleForm'))
const AddFuelForm                   = lazy(() => import('../features/machinery/forms/AddFuelForm'))
const LogUsageForm                  = lazy(() => import('../features/machinery/forms/LogUsageForm'))
const MachineryReportPage           = lazy(() => import('../features/reports/MachineryReportPage'))

function LoadingScreen() {
  return (
    <div className="flex h-dvh items-center justify-center bg-primary-500">
      <div className="text-center text-white">
        <div className="text-4xl font-bold mb-2">🌾</div>
        <p className="text-sm opacity-80">Loading AgriManagerX…</p>
      </div>
    </div>
  )
}

export function AppRoutes() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Suspense fallback={<LoadingScreen />}>
        <Routes>
          {/* Admin */}
          <Route path="/admin"                    element={<AdminRoute><AdminContactsPage /></AdminRoute>} />
          <Route path="/admin/users"              element={<AdminRoute><AdminUsersPage /></AdminRoute>} />
          <Route path="/admin/partners"           element={<AdminRoute><AdminPartnersPage /></AdminRoute>} />
          <Route path="/admin/partners/:id"       element={<AdminRoute><AdminPartnerDetailPage /></AdminRoute>} />
          <Route path="/admin/performance"        element={<AdminRoute><AdminPartnerPerformancePage /></AdminRoute>} />
          <Route path="/admin/user-referrals"     element={<AdminRoute><AdminUserReferralsPage /></AdminRoute>} />
          <Route path="/admin/partner-enquiries"  element={<AdminRoute><AdminPartnerEnquiriesPage /></AdminRoute>} />
          <Route path="/admin/partner-agreements"       element={<AdminRoute><AdminPartnerAgreementsPage /></AdminRoute>} />
          <Route path="/admin/partner-agreements/new"   element={<AdminRoute><AdminPartnerAgreementDetailPage /></AdminRoute>} />
          <Route path="/admin/partner-agreements/:id"   element={<AdminRoute><AdminPartnerAgreementDetailPage /></AdminRoute>} />
          <Route path="/admin/audit-log"                element={<AdminRoute><AdminAuditLogPage /></AdminRoute>} />
          <Route path="/admin/institutions"             element={<AdminRoute><AdminInstitutionsPage /></AdminRoute>} />
          <Route path="/admin/institutions/:id"         element={<AdminRoute><AdminInstitutionDetailPage /></AdminRoute>} />

          {/* Landing & public pages */}
          <Route path="/" element={<GuestRoute><HomePage /></GuestRoute>} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/features" element={<FeaturesPage />} />
          <Route path="/why-agrimanagerx" element={<WhyAgriManagerXPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/solutions/:slug" element={<SolutionPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/demo" element={<Navigate to="/contact" replace />} />

          {/* SEO vertical landing pages — exact-match keyword slugs, data-driven */}
          {SEO_PAGES.map((p) => (
            <Route key={p.slug} path={`/${p.slug}`} element={<SeoLandingPage slug={p.slug} />} />
          ))}

          {/* Geographic landing pages — one per target country, data-driven */}
          {GEO_PAGES.map((p) => (
            <Route key={p.slug} path={`/${p.slug}`} element={<GeoLandingPage slug={p.slug} />} />
          ))}

          {/* Free calculators — hub + one page per tool, data-driven */}
          <Route path="/farm-calculators" element={<CalculatorsHubPage />} />
          {CALCULATORS.map((c) => (
            <Route key={c.slug} path={`/${c.slug}`} element={<CalculatorPage slug={c.slug} />} />
          ))}

          {/* Knowledge centre — hub, category pages, and articles (data-driven) */}
          <Route path="/blog" element={<BlogHubPage />} />
          {nonEmptyCategories().map((c) => (
            <Route key={c.slug} path={`/blog/category/${c.slug}`} element={<BlogCategoryPage slug={c.slug} />} />
          ))}
          {ARTICLES.map((a) => (
            <Route key={a.slug} path={`/blog/${a.slug}`} element={<ArticlePage slug={a.slug} />} />
          ))}

          {/* Partner public pages — no auth required */}
          <Route path="/partners"                element={<LandingPartnersPage />} />
          <Route path="/partners/apply"          element={<PartnerApplyPage />} />
          <Route path="/partners/apply/business" element={<BusinessPartnerApplyPage />} />
          <Route path="/partners/institutional"  element={<InstitutionalEnquiryPage />} />
          <Route path="/partners/strategic"      element={<StrategicEnquiryPage />} />
          <Route path="/partners/signin"         element={<PartnerSignInPage />} />

          {/* Partner portal — PartnerRoute guard, nested layout */}
          <Route path="/partners/portal" element={<PartnerRoute><PartnerPortalLayout /></PartnerRoute>}>
            <Route index              element={<PartnerDashboardPage />} />
            <Route path="referrals"   element={<PartnerReferralsPage />} />
            <Route path="earnings"    element={<PartnerEarningsPage />} />
            <Route path="toolkit"     element={<PartnerToolkitPage />} />
            <Route path="network"     element={<PartnerNetworkPage />} />
            <Route path="team"        element={<PartnerTeamPage />} />
          </Route>

          {/* Institution portal — sign-in/join are public, portal is InstitutionRoute-guarded */}
          <Route path="/institutions/signin" element={<InstitutionSignInPage />} />
          <Route path="/institutions/join"   element={<InstitutionJoinPage />} />
          <Route path="/institutions/portal" element={<InstitutionRoute><InstitutionPortalLayout /></InstitutionRoute>}>
            <Route index element={<InstitutionDashboardPage />} />
            <Route path="programmes" element={<ProgrammesListPage />} />
            <Route path="programmes/:id" element={<ProgrammeDetailPage />} />
            <Route path="field-officers" element={<FieldOfficersPage />} />
            <Route path="billing" element={<InstitutionBillingPage />} />
          </Route>

          {/* Auth routes — guest only */}
          <Route path="/auth/welcome" element={<GuestRoute><WelcomePage /></GuestRoute>} />
          <Route path="/auth/signin" element={<GuestRoute><SignInPage /></GuestRoute>} />
          <Route path="/auth/signup" element={<GuestRoute><SignUpPage /></GuestRoute>} />
          <Route path="/auth/forgot-password" element={<GuestRoute><ForgotPasswordPage /></GuestRoute>} />
          {/* Unprotected: lands mid-recovery-flow before a session exists yet — the page itself
              handles the "no valid session after a few seconds" invalid-link case. */}
          <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
          <Route path="/auth/accept-invite" element={<GuestRoute><AcceptInvitePage /></GuestRoute>} />

          {/* Farm setup — auth required, outside shell */}
          <Route path="/farm-setup" element={<ProtectedRoute><FarmSetupPage /></ProtectedRoute>} />

          {/* Main app shell — auth required */}
          <Route element={<ProtectedRoute><CountryGate><MobileShell /></CountryGate></ProtectedRoute>}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/daily-entry" element={<DailyEntryPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/inventory" element={<InventoryPage />} />
            <Route path="/more" element={<MorePage />} />
          </Route>

          {/* Daily entry detail routes — outside shell */}
          <Route path="/daily-entry/grid" element={<ProtectedRoute><GridEntryScreen /></ProtectedRoute>} />
          <Route path="/daily-entry/:enterpriseId" element={<ProtectedRoute><EntryFormDispatcher /></ProtectedRoute>} />

          {/* Alerts — outside shell */}
          <Route path="/alerts" element={<ProtectedRoute><AlertsPage /></ProtectedRoute>} />
          <Route path="/alerts/settings" element={<ProtectedRoute><AlertSettingsPage /></ProtectedRoute>} />

          {/* Production units — outside shell */}
          <Route path="/production" element={<ProtectedRoute><EnterprisesPage /></ProtectedRoute>} />
          {/* Back-compat: old /enterprises list URL → /production */}
          <Route path="/enterprises" element={<Navigate to="/production" replace />} />
          <Route path="/enterprises/:id" element={<ProtectedRoute><EnterpriseDetailPage /></ProtectedRoute>} />

          {/* Enterprise record forms — outside shell (specific before :id) */}
          <Route path="/enterprises/:id/records/closeout"      element={<ProtectedRoute><BatchCloseoutForm /></ProtectedRoute>} />
          <Route path="/enterprises/:id/records/thinning"      element={<ProtectedRoute><ThinningRecordForm /></ProtectedRoute>} />
          <Route path="/enterprises/:id/records/placement"     element={<ProtectedRoute><PlacementRecordForm /></ProtectedRoute>} />
          <Route path="/enterprises/:id/records/fish-stocking" element={<ProtectedRoute><FishStockingForm /></ProtectedRoute>} />
          <Route path="/enterprises/:id/records/litter"        element={<ProtectedRoute><LitterConditionForm /></ProtectedRoute>} />
          <Route path="/enterprises/:id/records/soil-test"     element={<ProtectedRoute><SoilTestForm /></ProtectedRoute>} />
          <Route path="/enterprises/:id/records/post-harvest"  element={<ProtectedRoute><PostHarvestForm /></ProtectedRoute>} />

          {/* Financials — outside shell (specific before dynamic) */}
          <Route path="/financials" element={<ProtectedRoute><FinancialsPage /></ProtectedRoute>} />
          <Route path="/financials/sale" element={<ProtectedRoute><RecordSaleForm /></ProtectedRoute>} />
          <Route path="/financials/expense" element={<ProtectedRoute><RecordExpenseForm /></ProtectedRoute>} />
          <Route path="/financials/ar" element={<ProtectedRoute><AccountsReceivable /></ProtectedRoute>} />
          <Route path="/financials/recurring" element={<ProtectedRoute><RecurringTransactionsPage /></ProtectedRoute>} />
          <Route path="/financials/recurring/new" element={<ProtectedRoute><RecurringTransactionForm /></ProtectedRoute>} />
          <Route path="/financials/recurring/:recurringId" element={<ProtectedRoute><RecurringTransactionForm /></ProtectedRoute>} />

          {/* Inventory — outside shell (specific before :id) */}
          <Route path="/inventory/receive" element={<ProtectedRoute><ReceiveStockForm /></ProtectedRoute>} />
          <Route path="/inventory/issue" element={<ProtectedRoute><IssueStockForm /></ProtectedRoute>} />
          <Route path="/inventory/adjust" element={<ProtectedRoute><StockAdjustmentForm /></ProtectedRoute>} />
          <Route path="/inventory/add-item" element={<ProtectedRoute><AddInventoryItemForm /></ProtectedRoute>} />
          <Route path="/inventory/:id" element={<ProtectedRoute><InventoryItemDetail /></ProtectedRoute>} />

          {/* Reports — outside shell */}
          <Route path="/reports/config/:reportType" element={<ProtectedRoute><ReportConfigPage /></ProtectedRoute>} />
          <Route path="/reports/view" element={<ProtectedRoute><ReportViewPage /></ProtectedRoute>} />
          <Route path="/reports/loan-readiness" element={<ProtectedRoute><LoanReadinessPage /></ProtectedRoute>} />
          <Route path="/reports/production-efficiency" element={<ProtectedRoute><ProductionEfficiencyPage /></ProtectedRoute>} />

          {/* Sync — outside shell */}
          <Route path="/sync" element={<ProtectedRoute><SyncStatusPage /></ProtectedRoute>} />

          {/* Worker entry — outside shell */}
          <Route path="/worker-entry" element={<ProtectedRoute><WorkerEntryPage /></ProtectedRoute>} />

          {/* Team management — outside shell */}
          <Route path="/team" element={<ProtectedRoute><TeamPage /></ProtectedRoute>} />
          <Route path="/team/invite" element={<ProtectedRoute><InviteMemberForm /></ProtectedRoute>} />
          <Route path="/team/:userId" element={<ProtectedRoute><MemberDetailPage /></ProtectedRoute>} />

          {/* Activity log — outside shell */}
          <Route path="/settings/activity-log" element={<ProtectedRoute><ActivityLogPage /></ProtectedRoute>} />

          {/* Data management — outside shell */}
          <Route path="/settings/data-management" element={<ProtectedRoute><DataManagement /></ProtectedRoute>} />

          {/* CSV farm setup import — owner only */}
          <Route path="/import/setup" element={<ProtectedRoute allowedRoles={['owner']}><SetupImportWizard /></ProtectedRoute>} />

          {/* Labor — outside shell */}
          <Route path="/labor" element={<ProtectedRoute><LaborHomePage /></ProtectedRoute>} />
          <Route path="/labor/worker/:id" element={<ProtectedRoute><WorkerDetailPage /></ProtectedRoute>} />

          {/* Worker tasks — outside shell */}
          <Route path="/worker/tasks"   element={<ProtectedRoute><WorkerTasksPage /></ProtectedRoute>} />
          <Route path="/worker/history" element={<ProtectedRoute><WorkerHistoryPage /></ProtectedRoute>} />

          {/* Supervisor task dashboard — outside shell */}
          <Route path="/team/tasks" element={<ProtectedRoute><SupervisorTaskDashboard /></ProtectedRoute>} />

          {/* Task templates & reminder settings — outside shell */}
          <Route path="/settings/task-templates" element={<ProtectedRoute><TaskTemplatesPage /></ProtectedRoute>} />
          <Route path="/settings/reminders"      element={<ProtectedRoute><WorkerReminderSettings /></ProtectedRoute>} />

          {/* Profile — outside shell */}
          <Route path="/settings/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="/settings/farms" element={<ProtectedRoute allowedRoles={['owner', 'manager']}><FarmLocationsPage /></ProtectedRoute>} />
          <Route path="/settings/referrals" element={<ProtectedRoute><ReferralsPage /></ProtectedRoute>} />

          {/* Subscription — outside shell */}
          <Route path="/settings/subscription"         element={<ProtectedRoute><SubscriptionPage /></ProtectedRoute>} />
          <Route path="/settings/subscription/payment" element={<ProtectedRoute><SubscriptionPaymentPage /></ProtectedRoute>} />

          {/* Health — outside shell (specific before dynamic) */}
          <Route path="/health/protocols" element={<ProtectedRoute><ProtocolManagement /></ProtectedRoute>} />
          <Route path="/health" element={<ProtectedRoute><HealthSchedulePage /></ProtectedRoute>} />

          {/* Invoicing — outside shell (specific before dynamic) */}
          <Route path="/invoicing"                    element={<ProtectedRoute><InvoicingPage /></ProtectedRoute>} />
          <Route path="/invoicing/create-invoice"     element={<ProtectedRoute><CreateInvoicePage /></ProtectedRoute>} />
          <Route path="/invoicing/create-receipt"     element={<ProtectedRoute><CreateReceiptPage /></ProtectedRoute>} />
          <Route path="/invoicing/settings"           element={<ProtectedRoute><InvoiceSettingsPage /></ProtectedRoute>} />
          <Route path="/invoicing/invoice/:id"        element={<ProtectedRoute><InvoiceDetailPage /></ProtectedRoute>} />
          <Route path="/invoicing/receipt/:id"        element={<ProtectedRoute><ReceiptDetailPage /></ProtectedRoute>} />

          {/* Payroll — outside shell (specific before dynamic) */}
          <Route path="/payroll"                  element={<ProtectedRoute><PayrollPage /></ProtectedRoute>} />
          <Route path="/payroll/settings"         element={<ProtectedRoute><PayrollSettingsPage /></ProtectedRoute>} />
          <Route path="/payroll/worker/:workerId" element={<ProtectedRoute><WorkerPayrollSetup /></ProtectedRoute>} />
          <Route path="/payroll/run"              element={<ProtectedRoute><RunPayrollFlow /></ProtectedRoute>} />
          <Route path="/payroll/run/:runId"       element={<ProtectedRoute><RunPayrollFlow /></ProtectedRoute>} />
          <Route path="/payroll/payslip/:payslipId" element={<ProtectedRoute><PayslipDetailPage /></ProtectedRoute>} />

          {/* Animal registry — outside shell (specific before :id) */}
          <Route path="/enterprises/:id/animals/register"           element={<ProtectedRoute><RegisterAnimalForm /></ProtectedRoute>} />
          <Route path="/enterprises/:id/animals/:animalId/weight"   element={<ProtectedRoute><AddWeightEntryForm /></ProtectedRoute>} />
          <Route path="/enterprises/:id/animals/:animalId"          element={<ProtectedRoute><AnimalDetailPage /></ProtectedRoute>} />
          <Route path="/enterprises/:id/animals"                    element={<ProtectedRoute><AnimalRegistryPage /></ProtectedRoute>} />

          {/* Enterprise budget — outside shell */}
          <Route path="/enterprises/:id/budget"  element={<ProtectedRoute><EnterpriseBudgetForm /></ProtectedRoute>} />

          {/* Decision support tools — outside shell */}
          <Route path="/decision"                 element={<ProtectedRoute><DecisionToolsPage /></ProtectedRoute>} />
          <Route path="/decision/broiler-sell"    element={<ProtectedRoute><BroilerSellCalculator /></ProtectedRoute>} />
          <Route path="/decision/layer-depletion" element={<ProtectedRoute><LayerDepletionAnalyzer /></ProtectedRoute>} />
          <Route path="/decision/batch-planner"   element={<ProtectedRoute><BatchPlanner /></ProtectedRoute>} />
          <Route path="/decision/benchmark"       element={<ProtectedRoute><BenchmarkTool /></ProtectedRoute>} />
          <Route path="/decision/calendar"        element={<ProtectedRoute><PlanningCalendar /></ProtectedRoute>} />
          <Route path="/decision/break-even"      element={<ProtectedRoute><BreakEvenCalculator /></ProtectedRoute>} />
          <Route path="/decision/feed-cost"       element={<ProtectedRoute><FeedCostAnalyzer /></ProtectedRoute>} />

          {/* Procurement — outside shell (specific before :id) */}
          <Route path="/procurement/orders/new"      element={<ProtectedRoute><CreatePurchaseOrderForm /></ProtectedRoute>} />
          <Route path="/procurement/orders/:id/edit" element={<ProtectedRoute><CreatePurchaseOrderForm /></ProtectedRoute>} />
          <Route path="/procurement/orders/:id"      element={<ProtectedRoute><PurchaseOrderDetailPage /></ProtectedRoute>} />
          <Route path="/procurement/orders"          element={<ProtectedRoute><PurchaseOrdersPage /></ProtectedRoute>} />

          {/* Financial budget — outside shell */}
          <Route path="/financials/budget" element={<ProtectedRoute><FinancialBudgetPage /></ProtectedRoute>} />

          {/* Phase 5 — Reproductive events + withdrawal tracker + batch comparison + market prices */}
          <Route path="/enterprises/:id/reproduction/new" element={<ProtectedRoute><RecordReproductiveEventForm /></ProtectedRoute>} />
          <Route path="/enterprises/:id/withdrawal"       element={<ProtectedRoute><WithdrawalTrackerPage /></ProtectedRoute>} />
          <Route path="/health/withdrawal"                element={<ProtectedRoute><WithdrawalTrackerPage /></ProtectedRoute>} />
          <Route path="/reports/batch-comparison"         element={<ProtectedRoute><BatchComparisonPage /></ProtectedRoute>} />
          <Route path="/decision/market-prices"           element={<ProtectedRoute><MarketPricePage /></ProtectedRoute>} />

          {/* Machinery & Equipment — outside shell (specific before :id) */}
          <Route path="/machinery"                                element={<ProtectedRoute><MachineryPage /></ProtectedRoute>} />
          <Route path="/machinery/add"                             element={<ProtectedRoute><AddMachineForm /></ProtectedRoute>} />
          <Route path="/machinery/:id/edit"                        element={<ProtectedRoute><AddMachineForm /></ProtectedRoute>} />
          <Route path="/machinery/:id/maintenance/record"          element={<ProtectedRoute><RecordMaintenanceForm /></ProtectedRoute>} />
          <Route path="/machinery/:id/maintenance/schedule/add"    element={<ProtectedRoute><AddMaintenanceScheduleForm /></ProtectedRoute>} />
          <Route path="/machinery/:id/fuel/add"                    element={<ProtectedRoute><AddFuelForm /></ProtectedRoute>} />
          <Route path="/machinery/:id/usage/add"                   element={<ProtectedRoute><LogUsageForm /></ProtectedRoute>} />
          <Route path="/machinery/:id"                             element={<ProtectedRoute><MachineDetailPage /></ProtectedRoute>} />

          {/* Machinery & Equipment report */}
          <Route path="/reports/machinery" element={<ProtectedRoute><MachineryReportPage /></ProtectedRoute>} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
