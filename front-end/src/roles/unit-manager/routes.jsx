import UnitManagerHome from './pages/UnitManagerHome'
import RemindersPage from '@/shared/pages/RemindersPage'
import RegulationQaPage from '@/shared/pages/RegulationQaPage'

export const unitManagerRoutes = {
  path: 'unit-manager',
  children: [
    { index: true, element: <UnitManagerHome /> },
    { path: 'hoi-dap', element: <RegulationQaPage /> },
    { path: 'nhac-viec', element: <RemindersPage /> },
  ],
}
