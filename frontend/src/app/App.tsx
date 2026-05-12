import { lazy, Suspense, useEffect, useState } from "react";
import { Nav } from "./components/nav";
import { Hero } from "./components/hero";
import { FlowSection } from "./components/flow-section";
import { TimeSaving } from "./components/time-saving";
import { Faq } from "./components/faq";
import { FinalCta } from "./components/final-cta";
import { Footer } from "./components/footer";
import { useLandingMotion } from "./hooks/use-landing-motion";
import { getCurrentUser } from "./lib/auth-api";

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

const AdminCareDetailsPage = lazy(() =>
  import("./pages/admin-care-details-page").then((module) => ({
    default: module.AdminCareDetailsPage,
  })),
);

const AdminMypagePage = lazy(() =>
  import("./pages/admin-mypage-page").then((module) => ({ default: module.AdminMypagePage }))
);

const AdminNoticesPage = lazy(() =>
  import("./pages/admin-notices-page").then((module) => ({ default: module.AdminNoticesPage }))
);

const AdminInquiryPage = lazy(() =>
  import("./pages/admin-inquiry-page").then((module) => ({ default: module.AdminInquiryPage }))
);

const FirstTimeSetupPage = lazy(() =>
  import("./pages/first-time-setup-page").then((module) => ({ default: module.FirstTimeSetupPage }))
);

const AdminSearchPage = lazy(() =>
  import("./pages/admin-search-page").then((module) => ({ default: module.AdminSearchPage }))
);

const AdminPersonDetailPage = lazy(() =>
  import("./pages/admin-person-detail-page").then((module) => ({ default: module.AdminPersonDetailPage }))
);

const PrivacyPolicyPage = lazy(() =>
  import("./pages/privacy-policy-page").then((module) => ({ default: module.PrivacyPolicyPage }))
);

const GuardianCareDetailPage = lazy(() =>
  import("./pages/guardian-care-detail-page").then((module) => ({
    default: module.GuardianCareDetailPage,
  })),
);

const GuardianSignupPage = lazy(() =>
  import("./pages/guardian-signup-page").then((module) => ({
    default: module.GuardianSignupPage,
  })),
);

const ADMIN_NAVIGATION_EVENT = "hangyeol:admin-navigate";

type AdminAuthState = {
  status: "idle" | "checking" | "authenticated";
  pathname: string;
};

function AdminRouteFallback() {
  return (
    <div className="flex min-h-[var(--app-vh)] items-center justify-center bg-white text-[#5D6B7B]">
      관리자 화면을 불러오는 중입니다.
    </div>
  );
}

function LandingPage() {
  useLandingMotion();

  return (
    <div className="min-h-[var(--app-vh)] w-full bg-white text-[#1E2A24] antialiased">
      <Nav />
      <main>
        <Hero />
        <TimeSaving />
        <FlowSection />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname);
  const [adminAuth, setAdminAuth] = useState<AdminAuthState>({
    status: "idle",
    pathname: "",
  });
  const requiresAdminAuth = pathname.startsWith("/admin") && pathname !== "/admin/login";

  useEffect(() => {
    const syncPathname = () => setPathname(window.location.pathname);

    window.addEventListener("popstate", syncPathname);
    window.addEventListener(ADMIN_NAVIGATION_EVENT, syncPathname);

    return () => {
      window.removeEventListener("popstate", syncPathname);
      window.removeEventListener(ADMIN_NAVIGATION_EVENT, syncPathname);
    };
  }, []);

  useEffect(() => {
    if (!requiresAdminAuth) {
      setAdminAuth({ status: "idle", pathname: "" });
      return;
    }

    let cancelled = false;
    const checkingPathname = pathname;
    setAdminAuth({ status: "checking", pathname: checkingPathname });

    getCurrentUser()
      .then(() => {
        if (!cancelled) {
          setAdminAuth({ status: "authenticated", pathname: checkingPathname });
        }
      })
      .catch(() => {
        if (!cancelled) {
          window.location.href = "/admin/login";
        }
      });

    return () => {
      cancelled = true;
    };
  }, [pathname, requiresAdminAuth]);

  if (
    requiresAdminAuth &&
    (adminAuth.status !== "authenticated" || adminAuth.pathname !== pathname)
  ) {
    return <AdminRouteFallback />;
  }

  if (pathname === "/admin/login") {
    return (
      <Suspense fallback={<AdminRouteFallback />}>
        <AdminLoginPage />
      </Suspense>
    );
  }

  if (pathname === "/privacy-policy") {
    return (
      <Suspense fallback={<AdminRouteFallback />}>
        <PrivacyPolicyPage />
      </Suspense>
    );
  }

  if (pathname === "/guardian/signup") {
    return (
      <Suspense fallback={<AdminRouteFallback />}>
        <GuardianSignupPage />
      </Suspense>
    );
  }

  if (
    pathname === "/care-report" ||
    pathname === "/guardian/detail" ||
    (pathname.startsWith("/guardian/portal/residents/") && pathname.includes("/details/"))
  ) {
    return (
      <Suspense fallback={<AdminRouteFallback />}>
        <GuardianCareDetailPage />
      </Suspense>
    );
  }

  if (
    pathname === "/admin/setup/residents" ||
    pathname === "/admin/setup/guardians"
  ) {
    return (
      <Suspense fallback={<AdminRouteFallback />}>
        <FirstTimeSetupPage />
      </Suspense>
    );
  }

  if (pathname === "/admin/dashboard") {
    return (
      <Suspense fallback={<AdminRouteFallback />}>
        <AdminDashboardPage />
      </Suspense>
    );
  }

  if (pathname === "/admin/workflow") {
    return (
      <Suspense fallback={<AdminRouteFallback />}>
        <AdminWorkflowPage />
      </Suspense>
    );
  }

  if (pathname === "/admin/residents") {
    return (
      <Suspense fallback={<AdminRouteFallback />}>
        <ResidentManagementPage />
      </Suspense>
    );
  }

  if (pathname === "/admin/sends") {
    return (
      <Suspense fallback={<AdminRouteFallback />}>
        <AdminSendsPage />
      </Suspense>
    );
  }

  if (pathname === "/admin/weekly") {
    return (
      <Suspense fallback={<AdminRouteFallback />}>
        <AdminWeeklyPage />
      </Suspense>
    );
  }

  if (pathname === "/admin/care-details") {
    return (
      <Suspense fallback={<AdminRouteFallback />}>
        <AdminCareDetailsPage />
      </Suspense>
    );
  }

  if (pathname === "/admin/mypage") {
    return (
      <Suspense fallback={<AdminRouteFallback />}>
        <AdminMypagePage />
      </Suspense>
    );
  }

  if (pathname === "/admin/notices") {
    return (
      <Suspense fallback={<AdminRouteFallback />}>
        <AdminNoticesPage />
      </Suspense>
    );
  }

  if (pathname === "/admin/inquiry") {
    return (
      <Suspense fallback={<AdminRouteFallback />}>
        <AdminInquiryPage />
      </Suspense>
    );
  }

  if (pathname === "/admin/search") {
    return (
      <Suspense fallback={<AdminRouteFallback />}>
        <AdminSearchPage />
      </Suspense>
    );
  }

  if (pathname.startsWith("/admin/residents/") || pathname.startsWith("/admin/guardians/")) {
    return (
      <Suspense fallback={<AdminRouteFallback />}>
        <AdminPersonDetailPage />
      </Suspense>
    );
  }

  return <LandingPage />;
}
