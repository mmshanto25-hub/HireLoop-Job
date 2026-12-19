import { lazy, Suspense } from "react";
import { Route, Routes, Navigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { RequireAuth, RequireRole } from "@/components/auth/RequireAuth";

const HomePage = lazy(() =>
  import("@/pages/HomePage").then(({ HomePage }) => ({ default: HomePage })),
);
const DesignSystemPage = lazy(() =>
  import("@/pages/DesignSystemPage").then(({ DesignSystemPage }) => ({
    default: DesignSystemPage,
  })),
);
const NotFoundPage = lazy(() =>
  import("@/pages/NotFoundPage").then(({ NotFoundPage }) => ({ default: NotFoundPage })),
);
const LoginPage = lazy(() =>
  import("@/pages/auth/LoginPage").then(({ LoginPage }) => ({ default: LoginPage })),
);
const SignupPage = lazy(() =>
  import("@/pages/auth/SignupPage").then(({ SignupPage }) => ({ default: SignupPage })),
);
const ForgotPasswordPage = lazy(() =>
  import("@/pages/auth/ForgotPasswordPage").then(({ ForgotPasswordPage }) => ({
    default: ForgotPasswordPage,
  })),
);
const ResetPasswordPage = lazy(() =>
  import("@/pages/auth/ResetPasswordPage").then(({ ResetPasswordPage }) => ({
    default: ResetPasswordPage,
  })),
);
const VerifyEmailPage = lazy(() =>
  import("@/pages/auth/VerifyEmailPage").then(({ VerifyEmailPage }) => ({
    default: VerifyEmailPage,
  })),
);
const JobsPage = lazy(() =>
  import("@/pages/jobs/JobsPage").then(({ JobsPage }) => ({ default: JobsPage })),
);
const JobDetailsPage = lazy(() =>
  import("@/pages/jobs/JobDetailsPage").then(({ JobDetailsPage }) => ({ default: JobDetailsPage })),
);
const CompaniesPage = lazy(() =>
  import("@/pages/companies/CompaniesPage").then(({ CompaniesPage }) => ({
    default: CompaniesPage,
  })),
);
const CompanyProfilePage = lazy(() =>
  import("@/pages/companies/CompanyProfilePage").then(({ CompanyProfilePage }) => ({
    default: CompanyProfilePage,
  })),
);
const PricingPage = lazy(() =>
  import("@/pages/PricingPage").then(({ PricingPage }) => ({ default: PricingPage })),
);
const AboutPage = lazy(() =>
  import("@/pages/AboutPage").then(({ AboutPage }) => ({ default: AboutPage })),
);
const ContactPage = lazy(() =>
  import("@/pages/ContactPage").then(({ ContactPage }) => ({ default: ContactPage })),
);
const PrivacyPolicyPage = lazy(() =>
  import("@/pages/PrivacyPolicyPage").then(({ PrivacyPolicyPage }) => ({
    default: PrivacyPolicyPage,
  })),
);
const TermsOfServicePage = lazy(() =>
  import("@/pages/TermsOfServicePage").then(({ TermsOfServicePage }) => ({
    default: TermsOfServicePage,
  })),
);
const CompanyManagementPage = lazy(() =>
  import("@/pages/dashboard/recruiter/CompanyManagementPage").then(({ CompanyManagementPage }) => ({
    default: CompanyManagementPage,
  })),
);
const ManageJobsPage = lazy(() =>
  import("@/pages/dashboard/recruiter/ManageJobsPage").then(({ ManageJobsPage }) => ({
    default: ManageJobsPage,
  })),
);
const JobFormPage = lazy(() =>
  import("@/pages/dashboard/recruiter/JobFormPage").then(({ JobFormPage }) => ({
    default: JobFormPage,
  })),
);
const ApplicantManagementPage = lazy(() =>
  import("@/pages/dashboard/recruiter/ApplicantManagementPage").then(
    ({ ApplicantManagementPage }) => ({
      default: ApplicantManagementPage,
    }),
  ),
);
const RecruiterOverviewPage = lazy(() =>
  import("@/pages/dashboard/recruiter/RecruiterOverviewPage").then(({ RecruiterOverviewPage }) => ({
    default: RecruiterOverviewPage,
  })),
);
const RecruiterAnalyticsPage = lazy(() =>
  import("@/pages/dashboard/recruiter/RecruiterAnalyticsPage").then(
    ({ RecruiterAnalyticsPage }) => ({
      default: RecruiterAnalyticsPage,
    }),
  ),
);
const RecruiterProfilePage = lazy(() =>
  import("@/pages/dashboard/recruiter/RecruiterProfilePage").then(({ RecruiterProfilePage }) => ({
    default: RecruiterProfilePage,
  })),
);
const SeekerOverviewPage = lazy(() =>
  import("@/pages/dashboard/seeker/SeekerOverviewPage").then(({ SeekerOverviewPage }) => ({
    default: SeekerOverviewPage,
  })),
);
const SeekerSettingsPage = lazy(() =>
  import("@/pages/dashboard/seeker/SeekerSettingsPage").then(({ SeekerSettingsPage }) => ({
    default: SeekerSettingsPage,
  })),
);
const SeekerApplicationsPage = lazy(() =>
  import("@/pages/dashboard/seeker/SeekerApplicationsPage").then(({ SeekerApplicationsPage }) => ({
    default: SeekerApplicationsPage,
  })),
);
const SavedJobsPage = lazy(() =>
  import("@/pages/dashboard/seeker/SavedJobsPage").then(({ SavedJobsPage }) => ({
    default: SavedJobsPage,
  })),
);
const MessagesPage = lazy(() =>
  import("@/pages/MessagesPage").then(({ MessagesPage }) => ({ default: MessagesPage })),
);
const OpenSourceWorkPage = lazy(() =>
  import("@/pages/OpenSourceWorkPage").then(({ OpenSourceWorkPage }) => ({
    default: OpenSourceWorkPage,
  })),
);
const AdminOverviewPage = lazy(() =>
  import("@/pages/dashboard/admin/AdminOverviewPage").then(({ AdminOverviewPage }) => ({
    default: AdminOverviewPage,
  })),
);
const AdminUsersPage = lazy(() =>
  import("@/pages/dashboard/admin/AdminUsersPage").then(({ AdminUsersPage }) => ({
    default: AdminUsersPage,
  })),
);
const AdminCompaniesPage = lazy(() =>
  import("@/pages/dashboard/admin/AdminCompaniesPage").then(({ AdminCompaniesPage }) => ({
    default: AdminCompaniesPage,
  })),
);
const AdminJobsPage = lazy(() =>
  import("@/pages/dashboard/admin/AdminJobsPage").then(({ AdminJobsPage }) => ({
    default: AdminJobsPage,
  })),
);
const AdminPaymentsPage = lazy(() =>
  import("@/pages/dashboard/admin/AdminPaymentsPage").then(({ AdminPaymentsPage }) => ({
    default: AdminPaymentsPage,
  })),
);
const AdminSiteContentPage = lazy(() =>
  import("@/pages/dashboard/admin/AdminSiteContentPage").then(({ AdminSiteContentPage }) => ({
    default: AdminSiteContentPage,
  })),
);
const AdminProfilePage = lazy(() =>
  import("@/pages/dashboard/admin/AdminProfilePage").then(({ AdminProfilePage }) => ({
    default: AdminProfilePage,
  })),
);
const OpenSourceWorkDashboardPage = lazy(() =>
  import("@/pages/dashboard/OpenSourceWorkDashboardPage").then(
    ({ OpenSourceWorkDashboardPage }) => ({ default: OpenSourceWorkDashboardPage }),
  ),
);
const DashboardRedirect = lazy(() =>
  import("@/pages/dashboard/DashboardPages").then(({ DashboardRedirect }) => ({
    default: DashboardRedirect,
  })),
);
const ProfileRedirect = lazy(() =>
  import("@/pages/dashboard/DashboardPages").then(({ ProfileRedirect }) => ({
    default: ProfileRedirect,
  })),
);

export function App() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center" role="status">
          Loading page...
        </div>
      }
    >
      <Routes>
        {/* Public Pages wrapped in AppLayout (with SiteHeader & Footer) */}
        <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />
          <Route path="jobs" element={<JobsPage />} />
          <Route path="jobs/:slugOrId" element={<JobDetailsPage />} />
          <Route path="open-source-work" element={<OpenSourceWorkPage />} />
          <Route path="companies" element={<CompaniesPage />} />
          <Route path="companies/:slug" element={<CompanyProfilePage />} />
          <Route path="pricing" element={<PricingPage />} />
          <Route path="about" element={<AboutPage />} />
          <Route path="contact" element={<ContactPage />} />
          <Route path="privacy" element={<PrivacyPolicyPage />} />
          <Route path="terms" element={<TermsOfServicePage />} />
          <Route path="design-system" element={<DesignSystemPage />} />

          {/* Auth pages & aliases */}
          <Route path="login" element={<LoginPage />} />
          <Route path="signup" element={<SignupPage />} />
          <Route path="register" element={<SignupPage />} />
          <Route path="forgot-password" element={<ForgotPasswordPage />} />
          <Route path="reset-password" element={<ResetPasswordPage />} />
          <Route path="verify-email" element={<VerifyEmailPage />} />

          {/* /auth/* path aliases for complete backward-compatibility */}
          <Route path="auth/login" element={<LoginPage />} />
          <Route path="auth/signup" element={<SignupPage />} />
          <Route path="auth/register" element={<SignupPage />} />
          <Route path="auth/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="auth/reset-password" element={<ResetPasswordPage />} />
          <Route path="auth/verify-email" element={<VerifyEmailPage />} />
          <Route path="auth" element={<Navigate to="/login" replace />} />

          {/* Singular aliases for convenience */}
          <Route path="job" element={<JobsPage />} />
          <Route path="job/:slugOrId" element={<JobDetailsPage />} />
          <Route path="company" element={<CompaniesPage />} />
          <Route path="company/:slug" element={<CompanyProfilePage />} />

          {/* Direct profile & settings redirects */}
          <Route path="profile" element={<ProfileRedirect />} />
          <Route path="settings" element={<ProfileRedirect />} />
          <Route element={<RequireAuth />}>
            <Route element={<RequireRole roles={["seeker", "recruiter", "admin"]} />}>
              <Route path="messages" element={<MessagesPage />} />
            </Route>
          </Route>
        </Route>

        {/* Authenticated Dashboard Routes wrapped in DashboardLayout (with Collapsible Sidebar & Header) */}
        <Route element={<RequireAuth />}>
          <Route path="dashboard" element={<DashboardRedirect />} />
          <Route path="dashboard/profile" element={<ProfileRedirect />} />
          <Route path="dashboard/settings" element={<ProfileRedirect />} />

          <Route element={<DashboardLayout />}>
            <Route path="dashboard/open-source-work" element={<OpenSourceWorkDashboardPage />} />

            {/* Seeker Dashboard */}
            <Route element={<RequireRole roles={["seeker"]} />}>
              <Route path="dashboard/seeker" element={<SeekerOverviewPage />} />
              <Route path="dashboard/seeker/applications" element={<SeekerApplicationsPage />} />
              <Route path="dashboard/seeker/saved" element={<SavedJobsPage />} />
              <Route path="dashboard/seeker/settings" element={<SeekerSettingsPage />} />
            </Route>

            {/* Recruiter Dashboard */}
            <Route element={<RequireRole roles={["recruiter"]} />}>
              <Route path="dashboard/recruiter" element={<RecruiterOverviewPage />} />
              <Route path="dashboard/recruiter/company" element={<CompanyManagementPage />} />
              <Route path="dashboard/recruiter/jobs" element={<ManageJobsPage />} />
              <Route path="dashboard/recruiter/jobs/new" element={<JobFormPage />} />
              <Route path="dashboard/recruiter/jobs/:jobId/edit" element={<JobFormPage />} />
              <Route
                path="dashboard/recruiter/jobs/:jobId/applicants"
                element={<ApplicantManagementPage />}
              />
              <Route path="dashboard/recruiter/analytics" element={<RecruiterAnalyticsPage />} />
              <Route path="dashboard/recruiter/profile" element={<RecruiterProfilePage />} />
              <Route path="dashboard/recruiter/settings" element={<RecruiterProfilePage />} />
            </Route>

            {/* Admin Dashboard */}
            <Route element={<RequireRole roles={["admin"]} />}>
              <Route path="dashboard/admin" element={<AdminOverviewPage />} />
              <Route path="dashboard/admin/users" element={<AdminUsersPage />} />
              <Route path="dashboard/admin/companies" element={<AdminCompaniesPage />} />
              <Route path="dashboard/admin/jobs" element={<AdminJobsPage />} />
              <Route path="dashboard/admin/payments" element={<AdminPaymentsPage />} />
              <Route path="dashboard/admin/site-content" element={<AdminSiteContentPage />} />
              <Route path="dashboard/admin/profile" element={<AdminProfilePage />} />
              <Route path="dashboard/admin/settings" element={<AdminProfilePage />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
