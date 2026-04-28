import { lazy, Suspense, useEffect } from "react";
import { Nav } from "./components/nav";
import { Hero } from "./components/hero";
import { ValueCards } from "./components/value-cards";
import { FlowSection } from "./components/flow-section";
import { TwoAudiences } from "./components/two-audiences";
import { FeatureGrid } from "./components/feature-grid";
import { PreviewSection } from "./components/preview-section";
import { TimeSaving } from "./components/time-saving";
import { Faq } from "./components/faq";
import { FinalCta } from "./components/final-cta";
import { Footer } from "./components/footer";
import { useLandingMotion } from "./hooks/use-landing-motion";
import {
  getRequiredSetupPath,
  isInitialSetupComplete,
  isResidentSetupComplete,
} from "./lib/setup-state";

const AdminLoginPage = lazy(() =>
  import("./pages/admin-login-page").then((module) => ({
    default: module.AdminLoginPage,
  })),
);

const AdminDashboardPage = lazy(() =>
  import("./pages/admin-dashboard-page").then((module) => ({
    default: module.AdminDashboardPage,
  })),
);

const AdminWorkflowPage = lazy(() =>
  import("./pages/admin-workflow-page").then((module) => ({
    default: module.AdminWorkflowPage,
  })),
);

const ResidentManagementPage = lazy(() =>
  import("./pages/resident-management-page").then((module) => ({
    default: module.ResidentManagementPage,
  })),
);

const AdminSendsPage = lazy(() =>
  import("./pages/admin-sends-page").then((module) => ({ default: module.AdminSendsPage }))
);

const AdminWeeklyPage = lazy(() =>
  import("./pages/admin-weekly-page").then((module) => ({ default: module.AdminWeeklyPage }))
);

const FirstTimeSetupPage = lazy(() =>
  import("./pages/first-time-setup-page").then((module) => ({
    default: module.FirstTimeSetupPage,
  })),
);

function AdminRouteFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F4F8FC] text-[#5D6B7B]">
      관리자 화면을 불러오는 중입니다.
    </div>
  );
}

function RedirectTo({ to }: { to: string }) {
  useEffect(() => {
    window.location.replace(to);
  }, [to]);

  return <AdminRouteFallback />;
}

function LandingPage() {
  useLandingMotion();

  return (
    <div className="min-h-screen w-full bg-[#FAFAF7] text-[#1E2A24] antialiased">
      <Nav />
      <main>
        <Hero />
        <ValueCards />
        <FlowSection />
        <TwoAudiences />
        <FeatureGrid />
        <PreviewSection />
        <TimeSaving />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  const pathname = window.location.pathname;

  if (pathname === "/admin/login") {
    return (
      <Suspense fallback={<AdminRouteFallback />}>
        <AdminLoginPage />
      </Suspense>
    );
  }

  if (
    pathname === "/admin/setup/residents" ||
    pathname === "/admin/setup/guardians"
  ) {
    if (isInitialSetupComplete()) {
      return <RedirectTo to="/admin/dashboard" />;
    }

    if (pathname === "/admin/setup/guardians" && !isResidentSetupComplete()) {
      return <RedirectTo to="/admin/setup/residents" />;
    }

    return (
      <Suspense fallback={<AdminRouteFallback />}>
        <FirstTimeSetupPage />
      </Suspense>
    );
  }

  if (pathname === "/admin/dashboard") {
    if (!isInitialSetupComplete()) {
      return <RedirectTo to={getRequiredSetupPath()} />;
    }

    return (
      <Suspense fallback={<AdminRouteFallback />}>
        <AdminDashboardPage />
      </Suspense>
    );
  }

  if (pathname === "/admin/workflow") {
    if (!isInitialSetupComplete()) {
      return <RedirectTo to={getRequiredSetupPath()} />;
    }

    return (
      <Suspense fallback={<AdminRouteFallback />}>
        <AdminWorkflowPage />
      </Suspense>
    );
  }

  if (pathname === "/admin/residents") {
    if (!isInitialSetupComplete()) {
      return <RedirectTo to={getRequiredSetupPath()} />;
    }

    return (
      <Suspense fallback={<AdminRouteFallback />}>
        <ResidentManagementPage />
      </Suspense>
    );
  }

  if (pathname === "/admin/sends") {
    if (!isInitialSetupComplete()) {
      return <RedirectTo to={getRequiredSetupPath()} />;
    }

    return (
      <Suspense fallback={<AdminRouteFallback />}>
        <AdminSendsPage />
      </Suspense>
    );
  }

  if (pathname === "/admin/weekly") {
    if (!isInitialSetupComplete()) {
      return <RedirectTo to={getRequiredSetupPath()} />;
    }

    return (
      <Suspense fallback={<AdminRouteFallback />}>
        <AdminWeeklyPage />
      </Suspense>
    );
  }

  return <LandingPage />;
}
