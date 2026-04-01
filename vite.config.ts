import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const adminRouteModules = [
  '/src/pages/ActivityLogsPage.tsx',
  '/src/pages/Personnels.tsx',
]

const analyticsRouteModules = [
  '/src/pages/AdminDashboard.tsx',
  '/src/pages/WorkstationsStatsPage.tsx',
]

const projectRouteModules = [
  '/src/pages/Projects.tsx',
  '/src/pages/ProjectPage.tsx',
  '/src/pages/ProjectFlowPage.tsx',
]

const workstationRouteModules = [
  '/src/pages/WorkstationsPage.tsx',
  '/src/pages/WorkstationsZigzagDemoPage.tsx',
  '/src/pages/WorkstationPage.tsx',
]

function matchesAnyModule(id: string, modules: string[]) {
  return modules.some((modulePath) => id.includes(modulePath))
}

function isChartDependency(id: string) {
  return [
    '/node_modules/recharts/',
    '/node_modules/victory-vendor/',
    '/node_modules/d3-',
    '/node_modules/internmap/',
  ].some((segment) => id.includes(segment))
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            isChartDependency(id) ||
            matchesAnyModule(id, analyticsRouteModules)
          ) {
            return 'analytics-pages'
          }

          if (matchesAnyModule(id, adminRouteModules)) {
            return 'admin-pages'
          }

          if (matchesAnyModule(id, projectRouteModules)) {
            return 'project-pages'
          }

          if (matchesAnyModule(id, workstationRouteModules)) {
            return 'workstation-pages'
          }
        },
      },
    },
  },
})
