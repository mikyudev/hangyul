import { lazy, Suspense, useEffect, useState } from "react";
import { getCurrentUser, type CurrentUser } from "./lib/auth-api";
import { ApiError } from "./lib/api-client";
import { AdminSidebar } from "./components/admin-dashboard/admin-sidebar";
import {
  FACILITY_PROFILE_CHANGE_EVENT,
  isFacilityDetailReady,
  isFacilityProfileReady,
  saveFacilityProfile,
} from "./lib/facility-profile";
import { getFacility } from "./lib/management-api";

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

const GuardianPortalPage = lazy(() =>
  import("./pages/guardian-portal-page").then((module) => ({
    default: module.GuardianPortalPage,
  })),
);

const GuardianInsightPage = lazy(() =>
  import("./pages/guardian-insight-page").then((module) => ({
    default: module.GuardianInsightPage,
  })),
);

const GuardianRecordsPage = lazy(() =>
  import("./pages/guardian-records-page").then((module) => ({
    default: module.GuardianRecordsPage,
  })),
);

const GuardianPhotosPage = lazy(() =>
  import("./pages/guardian-photos-page").then((module) => ({
    default: module.GuardianPhotosPage,
  })),
);

const GuardianSupportPage = lazy(() =>
  import("./pages/guardian-support-page").then((module) => ({
    default: module.GuardianSupportPage,
  })),
);

const GuardianProgramsPage = lazy(() =>
  import("./pages/guardian-programs-page").then((module) => ({
    default: module.GuardianProgramsPage,
  })),
);

const GuardianMypagePage = lazy(() =>
  import("./pages/guardian-mypage-page").then((module) => ({
    default: module.GuardianMypagePage,
  })),
);

const LandingPage = lazy(() =>
  import("./pages/landing-page").then((module) => ({ default: module.LandingPage }))
);

const ADMIN_NAVIGATION_EVENT = "hangyeol:admin-navigate";
const ROUTE_CHANGE_EVENT = "hangyeol:route-change";

type AppLocation = {
  pathname: string;
  search: string;
};

type AdminAuthState = {
  status: "idle" | "checking" | "authenticated";
  routeKey: string;
};

type GuardianAuthState = {
  status: "idle" | "checking" | "authenticated" | "failed";
  routeKey: string;
};

type FacilityProfileState = {
  status: "idle" | "checking" | "ready" | "required" | "unavailable";
  routeKey: string;
};

function AdminRouteFallback() {
  return (
    <div className="flex min-h-[var(--app-vh)] items-center justify-center bg-white text-[#5D6B7B]">
      관리자 화면을 불러오는 중입니다.
    </div>
  );
}

function GuardianRouteFallback() {
  return (
    <div className="flex min-h-[var(--app-vh)] items-center justify-center bg-white text-[#5D6B7B]">
      불러오는 중입니다.
    </div>
  );
}

function FacilityProfileRequiredPage() {
  const goToMypage = () => {
    window.history.pushState(null, "", "/admin/mypage");
    window.dispatchEvent(new Event(ROUTE_CHANGE_EVENT));
  };

  return (
    <div className="bg-white text-[#172033]">
      <div className="flex min-h-[var(--app-vh)] items-start">
        <AdminSidebar />
        <main className="flex-1 min-w-0">
          <div className="mx-auto flex min-h-[var(--app-vh)] max-w-[980px] items-center px-5 py-10 sm:px-8">
            <section className="group relative w-full overflow-hidden border border-[#D8DEE8] bg-white px-6 py-8 shadow-[0_24px_54px_-36px_rgba(20,35,58,0.45)] transition hover:border-[#BFDCC8] hover:shadow-[0_30px_68px_-38px_rgba(47,110,67,0.34)] lg:pr-[280px]">
              <div className="relative z-10 max-w-[680px]">
                <p className="text-[13px] text-[#6E7786]" style={{ fontWeight: 720 }}>
                  시설 정보 등록 필요
                </p>
                <h1 className="mt-2 text-[26px] leading-tight text-[#172033]" style={{ fontWeight: 820 }}>
                  한결을 사용하기 전에 시설 정보를 먼저 저장해 주세요.
                </h1>
                <p className="mt-3 text-[14px] leading-relaxed text-[#5D6B7B]">
                  <span className="block">
                    알림톡 발송 문구와 보호자 상세 화면에는 시설명과 대표 연락처가 함께 사용됩니다.
                  </span>
                  <span className="block">
                    마이페이지의 시설 정보 등록·수정 항목을 한 번 저장하면 모든 기능을 이용할 수 있습니다.
                  </span>
                </p>
                <button
                  type="button"
                  onClick={goToMypage}
                  className="mt-6 inline-flex h-11 items-center justify-center bg-[#263247] px-5 text-[14px] text-white transition hover:bg-[#172033] focus:outline-none focus:ring-2 focus:ring-[#72BF86] focus:ring-offset-2"
                  style={{ fontWeight: 780 }}
                >
                  시설 정보 등록하러 가기
                </button>
              </div>

              <div
                className="pointer-events-none absolute inset-y-0 right-8 hidden w-[250px] items-center justify-center lg:flex"
                aria-hidden="true"
              >
                <div className="absolute h-32 w-36 rounded-full bg-[#E8F5EC] blur-2xl transition group-hover:bg-[#D7F0DF]" />
                <img
                  src="/icons/hangyeol-app.png"
                  alt=""
                  className="absolute left-1/2 top-1/2 h-[188px] w-[188px] -translate-x-1/2 -translate-y-1/2 object-contain opacity-100 drop-shadow-[0_18px_28px_rgba(20,35,58,0.18)] transition duration-300 ease-out group-hover:scale-95 group-hover:opacity-0 group-focus-within:scale-95 group-focus-within:opacity-0"
                />
                <img
                  src="/icons/hangyeol-bow.png"
                  alt=""
                  className="absolute left-1/2 top-1/2 h-[228px] w-[228px] -translate-x-1/2 -translate-y-1/2 scale-95 object-contain opacity-0 drop-shadow-[0_18px_28px_rgba(20,35,58,0.18)] transition duration-300 ease-out group-hover:scale-100 group-hover:opacity-100 group-focus-within:scale-100 group-focus-within:opacity-100"
                />
              </div>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}

function FacilityProfileUnavailablePage() {
  return (
    <div className="bg-white text-[#172033]">
      <div className="flex min-h-[var(--app-vh)] items-start">
        <AdminSidebar />
        <main className="flex-1 min-w-0">
          <div className="mx-auto flex min-h-[var(--app-vh)] max-w-[920px] items-center px-5 py-10 sm:px-8">
            <section className="w-full border border-[#D8DEE8] bg-white px-6 py-8 shadow-[0_24px_54px_-36px_rgba(20,35,58,0.35)]">
              <p className="text-[13px] text-[#6E7786]" style={{ fontWeight: 720 }}>
                시설 정보 확인 지연
              </p>
              <h1 className="mt-2 text-[25px] leading-tight text-[#172033]" style={{ fontWeight: 820 }}>
                서버 연결이 잠시 불안정해 시설 정보를 확인하지 못했습니다.
              </h1>
              <p className="mt-3 text-[14px] leading-relaxed text-[#5D6B7B]">
                시설 정보가 없다는 뜻은 아니에요. 잠시 후 다시 시도하면 정상 화면으로 돌아올 수 있습니다.
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-6 inline-flex h-11 items-center justify-center bg-[#263247] px-5 text-[14px] text-white transition hover:bg-[#172033] focus:outline-none focus:ring-2 focus:ring-[#72BF86] focus:ring-offset-2"
                style={{ fontWeight: 780 }}
              >
                다시 불러오기
              </button>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}

function GuardianAuthFailure() {
  return (
    <div className="flex min-h-[var(--app-vh)] flex-col items-center justify-center gap-2 bg-white px-6 text-center">
      <p className="text-[18px] text-[#111827]" style={{ fontWeight: 760 }}>
        보호자 인증을 완료하지 못했습니다.
      </p>
      <p className="text-[14px] text-[#6B7280]">
        알림톡으로 받은 상세 링크를 다시 열어 주세요.
      </p>
    </div>
  );
}

function isGuardianProtectedPath(pathname: string) {
  if (pathname === "/guardian/portal") return true;
  if (pathname === "/guardian/portal/records") return true;
  if (pathname === "/guardian/portal/photos") return true;
  if (pathname === "/guardian/portal/support") return true;
  if (pathname === "/guardian/portal/programs") return true;
  if (pathname === "/guardian/portal/mypage") return true;
  if (pathname === "/guardian/portal/insights") return true;
  if (pathname === "/guardian/detail") return true;
  if (pathname.startsWith("/guardian/portal/residents/") && pathname.includes("/details/")) {
    return true;
  }
  return false;
}

function getCurrentLocation(): AppLocation {
  return {
    pathname: window.location.pathname,
    search: window.location.search,
  };
}

function getRouteKey(location: AppLocation) {
  return `${location.pathname}${location.search}`;
}

function isFacilityUser(user: CurrentUser) {
  return user.userType === "FACILITY";
}

function isGuardianUser(user: CurrentUser) {
  return user.userType === "GUARDIAN";
}

function isFacilityProfileRequiredError(error: unknown) {
  return error instanceof ApiError && [403, 404].includes(error.status);
}

export default function App() {
  const [location, setLocation] = useState(getCurrentLocation);
  const { pathname } = location;
  const routeKey = getRouteKey(location);
  const [facilityProfileReady, setFacilityProfileReady] = useState(() => isFacilityProfileReady());
  const [facilityProfileState, setFacilityProfileState] = useState<FacilityProfileState>({
    status: "idle",
    routeKey: "",
  });
  const [adminAuth, setAdminAuth] = useState<AdminAuthState>({
    status: "idle",
    routeKey: "",
  });
  const [guardianAuth, setGuardianAuth] = useState<GuardianAuthState>({
    status: "idle",
    routeKey: "",
  });
  const requiresAdminAuth = pathname.startsWith("/admin") && pathname !== "/admin/login";
  const requiresGuardianAuth = isGuardianProtectedPath(pathname);

  useEffect(() => {
    const syncLocation = () => setLocation(getCurrentLocation());
    const originalPushState = window.history.pushState;
    const originalReplaceState = window.history.replaceState;

    window.history.pushState = function pushState(...args) {
      originalPushState.apply(window.history, args);
      window.dispatchEvent(new Event(ROUTE_CHANGE_EVENT));
    };

    window.history.replaceState = function replaceState(...args) {
      originalReplaceState.apply(window.history, args);
      window.dispatchEvent(new Event(ROUTE_CHANGE_EVENT));
    };

    window.addEventListener("popstate", syncLocation);
    window.addEventListener(ADMIN_NAVIGATION_EVENT, syncLocation);
    window.addEventListener(ROUTE_CHANGE_EVENT, syncLocation);

    return () => {
      window.history.pushState = originalPushState;
      window.history.replaceState = originalReplaceState;
      window.removeEventListener("popstate", syncLocation);
      window.removeEventListener(ADMIN_NAVIGATION_EVENT, syncLocation);
      window.removeEventListener(ROUTE_CHANGE_EVENT, syncLocation);
    };
  }, []);

  useEffect(() => {
    const refreshFacilityProfile = () => setFacilityProfileReady(isFacilityProfileReady());
    window.addEventListener("storage", refreshFacilityProfile);
    window.addEventListener(FACILITY_PROFILE_CHANGE_EVENT, refreshFacilityProfile);
    return () => {
      window.removeEventListener("storage", refreshFacilityProfile);
      window.removeEventListener(FACILITY_PROFILE_CHANGE_EVENT, refreshFacilityProfile);
    };
  }, []);

  useEffect(() => {
    if (!requiresAdminAuth) {
      if (facilityProfileState.status !== "idle" || facilityProfileState.routeKey !== "") {
        setFacilityProfileState({ status: "idle", routeKey: "" });
      }
      return;
    }
    if (adminAuth.status !== "authenticated") {
      if (facilityProfileState.status !== "idle" || facilityProfileState.routeKey !== "") {
        setFacilityProfileState({ status: "idle", routeKey: "" });
      }
      return;
    }
    if (facilityProfileState.status === "checking") {
      return;
    }
    if (facilityProfileState.status === "ready") {
      if (facilityProfileState.routeKey !== routeKey) {
        setFacilityProfileState({ status: "ready", routeKey });
      }
      return;
    }
    if (facilityProfileState.status === "required" || facilityProfileState.status === "unavailable") {
      if (facilityProfileState.routeKey !== routeKey) {
        setFacilityProfileState({ ...facilityProfileState, routeKey });
      }
      return;
    }

    if (isFacilityProfileReady()) {
      if (!facilityProfileReady) {
        setFacilityProfileReady(true);
      }
      setFacilityProfileState({ status: "ready", routeKey });
      return;
    }

    let cancelled = false;
    const checkingRouteKey = routeKey;
    setFacilityProfileState({ status: "checking", routeKey: checkingRouteKey });

    getFacility()
      .then((facility) => {
        if (cancelled) return;
        if (isFacilityDetailReady(facility)) {
          saveFacilityProfile(facility);
          setFacilityProfileReady(true);
          setFacilityProfileState({ status: "ready", routeKey: checkingRouteKey });
        } else {
          setFacilityProfileReady(false);
          setFacilityProfileState({ status: "required", routeKey: checkingRouteKey });
        }
      })
      .catch((error) => {
        if (cancelled) return;
        if (isFacilityProfileRequiredError(error)) {
          setFacilityProfileReady(false);
          setFacilityProfileState({ status: "required", routeKey: checkingRouteKey });
          return;
        }

        if (isFacilityProfileReady()) {
          setFacilityProfileReady(true);
          setFacilityProfileState({ status: "ready", routeKey: checkingRouteKey });
          return;
        }

        setFacilityProfileReady(false);
        setFacilityProfileState({ status: "unavailable", routeKey: checkingRouteKey });
      });

    return () => {
      cancelled = true;
    };
  }, [adminAuth.status, facilityProfileState, requiresAdminAuth, routeKey]);

  useEffect(() => {
    if (!requiresAdminAuth) {
      if (adminAuth.status !== "idle" || adminAuth.routeKey !== "") {
        setAdminAuth({ status: "idle", routeKey: "" });
      }
      return;
    }
    if (adminAuth.status === "authenticated") {
      if (adminAuth.routeKey !== routeKey) {
        setAdminAuth({ status: "authenticated", routeKey });
      }
      return;
    }
    if (adminAuth.status === "checking") {
      return;
    }

    let cancelled = false;
    const checkingRouteKey = routeKey;
    setAdminAuth({ status: "checking", routeKey: checkingRouteKey });

    getCurrentUser()
      .then((user) => {
        if (!cancelled) {
          if (isFacilityUser(user)) {
            setAdminAuth({ status: "authenticated", routeKey: checkingRouteKey });
            return;
          }
          window.location.href = "/admin/login";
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
  }, [adminAuth, requiresAdminAuth, routeKey]);

  useEffect(() => {
    if (!requiresGuardianAuth) {
      if (guardianAuth.status !== "idle" || guardianAuth.routeKey !== "") {
        setGuardianAuth({ status: "idle", routeKey: "" });
      }
      return;
    }
    if (guardianAuth.status === "authenticated" || guardianAuth.status === "failed") {
      if (guardianAuth.routeKey !== routeKey) {
        setGuardianAuth({ ...guardianAuth, routeKey });
      }
      return;
    }
    if (guardianAuth.status === "checking") {
      return;
    }

    let cancelled = false;
    const checkingRouteKey = routeKey;
    setGuardianAuth({ status: "checking", routeKey: checkingRouteKey });

    getCurrentUser()
      .then((user) => {
        if (!cancelled) {
          if (isGuardianUser(user)) {
            setGuardianAuth({ status: "authenticated", routeKey: checkingRouteKey });
            return;
          }
          setGuardianAuth({ status: "failed", routeKey: checkingRouteKey });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setGuardianAuth({ status: "failed", routeKey: checkingRouteKey });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [guardianAuth, requiresGuardianAuth, routeKey]);

  if (requiresAdminAuth && adminAuth.status !== "authenticated") {
    return <AdminRouteFallback />;
  }

  if (requiresGuardianAuth && guardianAuth.status === "failed") {
    return <GuardianAuthFailure />;
  }

  if (requiresGuardianAuth && guardianAuth.status !== "authenticated") {
    return <GuardianRouteFallback />;
  }

  if (requiresAdminAuth && (facilityProfileState.status === "idle" || facilityProfileState.status === "checking")) {
    return <AdminRouteFallback />;
  }

  if (
    requiresAdminAuth &&
    !facilityProfileReady &&
    facilityProfileState.status === "unavailable" &&
    pathname !== "/admin/mypage"
  ) {
    return <FacilityProfileUnavailablePage />;
  }

  if (
    requiresAdminAuth &&
    !facilityProfileReady &&
    facilityProfileState.status === "required" &&
    pathname !== "/admin/mypage"
  ) {
    return <FacilityProfileRequiredPage />;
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

  if (pathname === "/guardian/portal") {
    return (
      <Suspense fallback={<AdminRouteFallback />}>
        <GuardianPortalPage />
      </Suspense>
    );
  }

  if (pathname === "/guardian/portal/records") {
    return (
      <Suspense fallback={<AdminRouteFallback />}>
        <GuardianRecordsPage />
      </Suspense>
    );
  }

  if (pathname === "/guardian/portal/photos") {
    return (
      <Suspense fallback={<AdminRouteFallback />}>
        <GuardianPhotosPage />
      </Suspense>
    );
  }

  if (pathname === "/guardian/portal/support") {
    return (
      <Suspense fallback={<AdminRouteFallback />}>
        <GuardianSupportPage />
      </Suspense>
    );
  }

  if (pathname === "/guardian/portal/programs") {
    return (
      <Suspense fallback={<AdminRouteFallback />}>
        <GuardianProgramsPage />
      </Suspense>
    );
  }

  if (pathname === "/guardian/portal/mypage") {
    return (
      <Suspense fallback={<AdminRouteFallback />}>
        <GuardianMypagePage />
      </Suspense>
    );
  }

  if (pathname === "/guardian/portal/insights") {
    return (
      <Suspense fallback={<AdminRouteFallback />}>
        <GuardianInsightPage />
      </Suspense>
    );
  }

  if (
    pathname === "/guardian/detail" ||
    (pathname.startsWith("/guardian/portal/residents/") && pathname.includes("/details/"))
  ) {
    return (
      <Suspense fallback={<AdminRouteFallback />}>
        <GuardianCareDetailPage routeKey={routeKey} />
      </Suspense>
    );
  }

  if (pathname === "/admin/care-details/preview") {
    return (
      <Suspense fallback={<AdminRouteFallback />}>
        <GuardianCareDetailPage routeKey={routeKey} mode="admin-preview" />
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

  return (
    <Suspense fallback={<AdminRouteFallback />}>
      <LandingPage />
    </Suspense>
  );
}
