import UnitManagerHome from './pages/UnitManagerHome'
import RemindersPage from '@/shared/pages/RemindersPage'
import TaskOverviewPage from '@/shared/pages/TaskOverviewPage'
import RegulationQaPage from '@/shared/pages/RegulationQaPage'

export const unitManagerRoutes = {
  path: 'unit-manager',
  children: [
    { index: true, element: <UnitManagerHome /> },
    { path: 'viec-can-lam', element: <TaskOverviewPage base="/unit-manager" /> },
    { path: 'hoi-dap', element: <RegulationQaPage /> },
    { path: 'nhac-viec', element: <RemindersPage /> },
  ],
}
