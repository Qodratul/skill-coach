import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import { WorkspaceLayout } from "./components/layout/WorkspaceLayout";

const LandingPage = lazy(() => import("./pages/LandingPage"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
const RegisterPage = lazy(() => import("./pages/RegisterPage"));
const VerifyEmailPage = lazy(() => import("./pages/VerifyEmailPage"));
const OnboardingPage = lazy(() => import("./pages/OnboardingPage"));
const DashboardPage = lazy(() => import("./pages/DashboardPage"));
const ProjectsPage = lazy(() => import("./pages/ProjectsPage"));
const CreateProjectPage = lazy(() => import("./pages/CreateProjectPage"));
const ProjectDetailPage = lazy(() => import("./pages/ProjectDetailPage"));
const CompareVersionsPage = lazy(() => import("./pages/CompareVersionsPage"));
const VersionReviewPage = lazy(() => import("./pages/VersionReviewPage"));
const PortfolioManagePage = lazy(() => import("./pages/PortfolioManagePage"));
const PublicPortfolioPage = lazy(() => import("./pages/PublicPortfolioPage"));
const PublicProjectStoryPage = lazy(
  () => import("./pages/PublicProjectStoryPage"),
);
const SettingsPage = lazy(() => import("./pages/SettingsPage"));
const BillingPage = lazy(() => import("./pages/BillingPage"));
const AdminPaymentsPage = lazy(() => import("./pages/AdminPaymentsPage"));
const PrivacyPage = lazy(() =>
  import("./pages/LegalPages").then((module) => ({
    default: module.PrivacyPage,
  })),
);
const TermsPage = lazy(() =>
  import("./pages/LegalPages").then((module) => ({
    default: module.TermsPage,
  })),
);

function PageLoading() {
  return (
    <div
      data-theme="skillcoach"
      className="grid min-h-[50vh] place-items-center bg-background px-4 text-center"
      role="status"
      aria-live="polite"
    >
      <div>
        <span className="loading loading-spinner loading-md text-primary" />
        <p className="mt-3 text-sm text-muted-foreground">
          Menyiapkan halaman…
        </p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route path="/p/:username" element={<PublicPortfolioPage />} />
        <Route
          path="/p/:username/projects/:projectId"
          element={<PublicProjectStoryPage />}
        />
        <Route element={<WorkspaceLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/projects/new" element={<CreateProjectPage />} />
          <Route path="/projects/:id" element={<ProjectDetailPage />} />
          <Route
            path="/projects/:id/compare"
            element={<CompareVersionsPage />}
          />
          <Route
            path="/projects/:id/versions/:versionId"
            element={<VersionReviewPage />}
          />
          <Route path="/portfolio" element={<PortfolioManagePage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/billing" element={<BillingPage />} />
          <Route path="/admin/payments" element={<AdminPaymentsPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
