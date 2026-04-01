import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { ChakraProvider, defaultSystem } from '@chakra-ui/react';
import type { ReactNode } from 'react';

// Auth Pages
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { ForgotPassword } from './pages/ForgotPassword';
import { SetPassword } from './pages/SetPassword';
import { SuccessScreen } from './pages/SuccessScreen';

// App Pages
import { ProjectPage } from './pages/ProjectPage';
import { ProjectFlowPage } from './pages/ProjectFlowPage';
import { WorkstationsPage } from './pages/WorkstationsPage';
import { WorkstationPage } from './pages/WorkstationPage';
import { PersonnelsPage } from './pages/Personnels';
import { StaffNoWorkstation } from './pages/StaffNoWorkstation';
import { TransferOrdersPage } from './pages/TransferOrdersPage';
import { WorkstationsZigzagDemoPage } from './pages/WorkstationsZigzagDemoPage';
import { WorkstationsStatsPage } from './pages/WorkstationsStatsPage';
import { ActivityLogsPage } from './pages/ActivityLogsPage';
import { AdminDashboard } from './pages/AdminDashboard';

// Layout
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { StaffRedirect } from './components/StaffRedirect';
import { queryClient } from './queryClient';
import { AuthInitializer } from './components/AuthInitializer';
import { queryClient } from './lib/queryClient';
import { queryPersistenceOptions } from './lib/queryPersistence';

function lazyPage<T extends ComponentType<object>>(
  loadModule: () => Promise<Record<string, T>>,
  exportName: string,
) {
  return lazy(async () => {
    const module = await loadModule();
    return { default: module[exportName] };
  });
}

function RouteFallback() {
  return (
    <Center minH="60vh" py={12}>
      <Spinner size="lg" color="blue.500" />
    </Center>
  );
}

function withRouteSuspense(element: ReactNode) {
  return <Suspense fallback={<RouteFallback />}>{element}</Suspense>;
}

// Auth Pages
const Login = lazyPage(() => import('./pages/Login'), 'Login');
const Register = lazyPage(() => import('./pages/Register'), 'Register');
const ForgotPassword = lazyPage(
  () => import('./pages/ForgotPassword'),
  'ForgotPassword',
);
const SetPassword = lazyPage(() => import('./pages/SetPassword'), 'SetPassword');
const SuccessScreen = lazyPage(
  () => import('./pages/SuccessScreen'),
  'SuccessScreen',
);

// App Pages
const AdminDashboard = lazyPage(
  () => import('./pages/AdminDashboard'),
  'AdminDashboard',
);
const Projects = lazyPage(() => import('./pages/Projects'), 'Projects');
const ProjectPage = lazyPage(() => import('./pages/ProjectPage'), 'ProjectPage');
const ProjectFlowPage = lazyPage(
  () => import('./pages/ProjectFlowPage'),
  'ProjectFlowPage',
);
const WorkstationsPage = lazyPage(
  () => import('./pages/WorkstationsPage'),
  'WorkstationsPage',
);
const WorkstationsZigzagDemoPage = lazyPage(
  () => import('./pages/WorkstationsZigzagDemoPage'),
  'WorkstationsZigzagDemoPage',
);
const WorkstationsStatsPage = lazyPage(
  () => import('./pages/WorkstationsStatsPage'),
  'WorkstationsStatsPage',
);
const WorkstationPage = lazyPage(
  () => import('./pages/WorkstationPage'),
  'WorkstationPage',
);
const PersonnelsPage = lazyPage(() => import('./pages/Personnels'), 'PersonnelsPage');
const TransferOrdersPage = lazyPage(
  () => import('./pages/TransferOrdersPage'),
  'TransferOrdersPage',
);
const ActivityLogsPage = lazyPage(
  () => import('./pages/ActivityLogsPage'),
  'ActivityLogsPage',
);
const StaffNoWorkstation = lazyPage(
  () => import('./pages/StaffNoWorkstation'),
  'StaffNoWorkstation',
);

interface RouteConfig {
  path: string;
  element: ReactNode;
}

// Auth routes - no sidebar
const authRoutes: RouteConfig[] = [
  { path: '/login', element: withRouteSuspense(<Login />) },
  { path: '/register', element: withRouteSuspense(<Register />) },
  { path: '/forgot-password', element: withRouteSuspense(<ForgotPassword />) },
  { path: '/set-password', element: withRouteSuspense(<SetPassword />) },
  { path: '/success', element: withRouteSuspense(<SuccessScreen />) },
];

// App routes - with sidebar/layout
const appRoutes: RouteConfig[] = [
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <StaffRedirect />
      </ProtectedRoute>
    ),
  },
  {
    path: '/dashboard',
    element: (
      <ProtectedRoute allowedRoles={['ADMIN']}>
        {withRouteSuspense(<AdminDashboard />)}
      </ProtectedRoute>
    ),
  },
  {
    path: '/projects',
    element: (
      <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER']}>
        {withRouteSuspense(<Projects />)}
      </ProtectedRoute>
    ),
  },
  {
    path: '/projects/:projectId',
    element: (
      <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER']}>
        {withRouteSuspense(<ProjectPage />)}
      </ProtectedRoute>
    ),
  },
  {
    path: '/projects/:projectId/flow',
    element: (
      <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER']}>
        {withRouteSuspense(<ProjectFlowPage />)}
      </ProtectedRoute>
    ),
  },
  {
    path: '/workstations',
    element: (
      <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER']}>
        {withRouteSuspense(<WorkstationsPage />)}
      </ProtectedRoute>
    ),
  },
  {
    path: '/workstations-zigzag-demo',
    element: (
      <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER']}>
        {withRouteSuspense(<WorkstationsZigzagDemoPage />)}
      </ProtectedRoute>
    ),
  },
  {
    path: '/workstations/stats',
    element: (
      <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER']}>
        {withRouteSuspense(<WorkstationsStatsPage />)}
      </ProtectedRoute>
    ),
  },
  {
    path: '/workstation/:workstationId',
    element: (
      <ProtectedRoute>
        {withRouteSuspense(<WorkstationPage />)}
      </ProtectedRoute>
    ),
  },
  {
    path: '/personnels',
    element: (
      <ProtectedRoute allowedRoles={['ADMIN']}>
        {withRouteSuspense(<PersonnelsPage />)}
      </ProtectedRoute>
    ),
  },
  {
    path: '/pending-requests',
    element: (
      <ProtectedRoute
        allowedRoles={['ADMIN', 'MANAGER', 'STAFF']}
        allowStaffOnlyIfTeamLead
      >
        {withRouteSuspense(<TransferOrdersPage />)}
      </ProtectedRoute>
    ),
  },
  {
    path: '/activity-logs',
    element: (
      <ProtectedRoute allowedRoles={['ADMIN']}>
        {withRouteSuspense(<ActivityLogsPage />)}
      </ProtectedRoute>
    ),
  },
  {
    path: '/staff/no-workstation',
    element: (
      <ProtectedRoute allowedRoles={['STAFF']}>
        {withRouteSuspense(<StaffNoWorkstation />)}
      </ProtectedRoute>
    ),
  },
];

function App() {
  return (
    <ChakraProvider value={defaultSystem}>
      <PersistQueryClientProvider
        client={queryClient}
        persistOptions={queryPersistenceOptions}
      >
        <BrowserRouter>
          <AuthInitializer>
            <Routes>
              {/* Auth routes - no layout/sidebar */}
              {authRoutes.map(({ path, element }) => (
                <Route key={path} path={path} element={element} />
              ))}

              {/* App routes - with layout/sidebar */}
              {appRoutes.map(({ path, element }) => (
                <Route
                  key={path}
                  path={path}
                  element={<Layout>{element}</Layout>}
                />
              ))}
            </Routes>
          </AuthInitializer>
        </BrowserRouter>
      </PersistQueryClientProvider>
    </ChakraProvider>
  );
}

export default App;
