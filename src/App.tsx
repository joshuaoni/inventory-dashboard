import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ChakraProvider, defaultSystem } from '@chakra-ui/react';
import type { ReactNode } from 'react';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';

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
import { Projects } from './pages/Projects';
import { ProtectedRoute } from './components/ProtectedRoute';
import { StaffRedirect } from './components/StaffRedirect';
import { AuthInitializer } from './components/AuthInitializer';
import { queryClient } from './lib/queryClient';
import { queryPersistenceOptions } from './lib/queryPersistence';

interface RouteConfig {
  path: string;
  element: ReactNode;
}

// Auth routes - no sidebar
const authRoutes: RouteConfig[] = [
  { path: '/login', element: <Login /> },
  { path: '/register', element: <Register /> },
  { path: '/forgot-password', element: <ForgotPassword /> },
  { path: '/set-password', element: <SetPassword /> },
  { path: '/success', element: <SuccessScreen /> },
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
        <AdminDashboard />
      </ProtectedRoute>
    ),
  },
  {
    path: '/projects',
    element: (
      <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER']}>
        <Projects />
      </ProtectedRoute>
    ),
  },
  {
    path: '/projects/:projectId',
    element: (
      <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER']}>
        <ProjectPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/projects/:projectId/flow',
    element: (
      <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER']}>
        <ProjectFlowPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/workstations',
    element: (
      <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER']}>
        <WorkstationsPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/workstations-zigzag-demo',
    element: (
      <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER']}>
        <WorkstationsZigzagDemoPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/workstations/stats',
    element: (
      <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER']}>
        <WorkstationsStatsPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/workstation/:workstationId',
    element: (
      <ProtectedRoute>
        <WorkstationPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/personnels',
    element: (
      <ProtectedRoute allowedRoles={['ADMIN']}>
        <PersonnelsPage />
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
        <TransferOrdersPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/activity-logs',
    element: (
      <ProtectedRoute allowedRoles={['ADMIN']}>
        <ActivityLogsPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/staff/no-workstation',
    element: (
      <ProtectedRoute allowedRoles={['STAFF']}>
        <StaffNoWorkstation />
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
