import { BrowserRouter, Routes, Route } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { ChakraProvider, defaultSystem } from "@chakra-ui/react";
import { lazy, Suspense, type ReactNode } from "react";

// Auth Pages (small — keep eager)
import { Login } from "./pages/Login";
import { Register } from "./pages/Register";
import { ForgotPassword } from "./pages/ForgotPassword";
import { SetPassword } from "./pages/SetPassword";
import { SuccessScreen } from "./pages/SuccessScreen";
import { StaffNoWorkstation } from "./pages/StaffNoWorkstation";

// Heavy app pages — code-split
const ProjectPage = lazy(() =>
  import("./pages/ProjectPage").then((m) => ({ default: m.ProjectPage })),
);
const ProjectFlowPage = lazy(() =>
  import("./pages/ProjectFlowPage").then((m) => ({
    default: m.ProjectFlowPage,
  })),
);
const WorkstationsPage = lazy(() =>
  import("./pages/WorkstationsPage").then((m) => ({
    default: m.WorkstationsPage,
  })),
);
const WorkstationPage = lazy(() =>
  import("./pages/WorkstationPage").then((m) => ({
    default: m.WorkstationPage,
  })),
);
const PersonnelsPage = lazy(() =>
  import("./pages/Personnels").then((m) => ({ default: m.PersonnelsPage })),
);
const TransferOrdersPage = lazy(() =>
  import("./pages/TransferOrdersPage").then((m) => ({
    default: m.TransferOrdersPage,
  })),
);
const WorkstationsStatsPage = lazy(() =>
  import("./pages/WorkstationsStatsPage").then((m) => ({
    default: m.WorkstationsStatsPage,
  })),
);
const ActivityLogsPage = lazy(() =>
  import("./pages/ActivityLogsPage").then((m) => ({
    default: m.ActivityLogsPage,
  })),
);
const AdminDashboard = lazy(() =>
  import("./pages/AdminDashboard").then((m) => ({ default: m.AdminDashboard })),
);
const Projects = lazy(() =>
  import("./pages/Projects").then((m) => ({ default: m.Projects })),
);
const MyTasksPage = lazy(() =>
  import("./pages/MyTasksPage").then((m) => ({ default: m.MyTasksPage })),
);
const SupportDesk = lazy(() =>
  import("./pages/SupportDesk").then((m) => ({ default: m.SupportDesk })),
);
const NotFoundPage = lazy(() =>
  import("./pages/NotFoundPage").then((m) => ({ default: m.NotFoundPage })),
);

// Layout
import { Layout } from "./components/Layout";
import { PageShell } from "./components/PageShell";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { StaffRedirect } from "./components/StaffRedirect";
import { queryClient } from "./queryClient";
import { AuthInitializer } from "./components/AuthInitializer";
import { usePageLoading } from "./hooks/usePageLoading";

// Holds the global loader on while a lazy chunk is downloading
function SuspenseFallback() {
  usePageLoading(true);
  return null;
}

interface RouteConfig {
  path: string;
  element: ReactNode;
  /** When true, the page fills the full layout width with no padding wrapper. */
  fullBleed?: boolean;
}

// Auth routes - no sidebar
const authRoutes: RouteConfig[] = [
{ path: "/login", element: <Login /> },
  { path: "/register", element: <Register /> },
  { path: "/forgot-password", element: <ForgotPassword /> },
  { path: "/set-password", element: <SetPassword /> },
  { path: "/success", element: <SuccessScreen /> },
];

// App routes - with sidebar/layout
const appRoutes: RouteConfig[] = [
  {
    path: "/",
    element: (
      <ProtectedRoute>
        <StaffRedirect />
      </ProtectedRoute>
    ),
  },
  {
    path: "/dashboard",
    element: (
      <ProtectedRoute allowedRoles={["ADMIN"]}>
        <AdminDashboard />
      </ProtectedRoute>
    ),
  },
  {
    path: "/projects",
    element: (
      <ProtectedRoute allowedRoles={["ADMIN", "MANAGER"]}>
        <Projects />
      </ProtectedRoute>
    ),
  },
  {
    path: "/projects/:projectId",
    fullBleed: true,
    element: (
      <ProtectedRoute allowedRoles={["ADMIN", "MANAGER"]}>
        <ProjectPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/projects/:projectId/flow",
    element: (
      <ProtectedRoute allowedRoles={["ADMIN", "MANAGER"]}>
        <ProjectFlowPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/workstations",
    fullBleed: true,
    element: (
      <ProtectedRoute allowedRoles={["ADMIN", "MANAGER"]}>
        <WorkstationsPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/workstations/stats",
    element: (
      <ProtectedRoute allowedRoles={["ADMIN", "MANAGER"]}>
        <WorkstationsStatsPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/workstation/:workstationId",
    element: (
      <ProtectedRoute>
        <WorkstationPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/personnels",
    element: (
      <ProtectedRoute allowedRoles={["ADMIN"]}>
        <PersonnelsPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/pending-requests",
    element: (
      <ProtectedRoute
        allowedRoles={["ADMIN", "MANAGER", "STAFF"]}
        allowStaffOnlyIfTeamLead>
        <TransferOrdersPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/activity-logs",
    element: (
      <ProtectedRoute allowedRoles={["ADMIN"]}>
        <ActivityLogsPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/staff/no-workstation",
    element: (
      <ProtectedRoute allowedRoles={["STAFF"]}>
        <StaffNoWorkstation />
      </ProtectedRoute>
    ),
  },
  {
    path: "/staff/tasks",
    element: (
      <ProtectedRoute allowedRoles={["STAFF"]}>
        <MyTasksPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/support-desk",
    element: (
      <ProtectedRoute allowedRoles={["ADMIN", "MANAGER", "STAFF"]}>
        <SupportDesk />
      </ProtectedRoute>
    ),
  },
];

function App() {
  return (
    <ChakraProvider value={defaultSystem}>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AuthInitializer>
            <Suspense fallback={<SuspenseFallback />}>
              <Routes>
                {/* Auth routes - no layout/sidebar */}
                {authRoutes.map(({ path, element }) => (
                  <Route key={path} path={path} element={element} />
                ))}

                {/* App routes - with layout/sidebar */}
                {appRoutes.map(({ path, element, fullBleed }) => (
                  <Route
                    key={path}
                    path={path}
                    element={
                      <Layout>
                        {fullBleed ? element : <PageShell>{element}</PageShell>}
                      </Layout>
                    }
                  />
                ))}

                {/* 404 catch-all */}
                <Route
                  path="*"
                  element={
                    <Layout>
                      <PageShell>
                        <NotFoundPage />
                      </PageShell>
                    </Layout>
                  }
                />
              </Routes>
            </Suspense>
          </AuthInitializer>
        </BrowserRouter>
      </QueryClientProvider>
    </ChakraProvider>
  );
}

export default App;
