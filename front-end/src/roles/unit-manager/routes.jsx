import UnitManagerHome from './pages/UnitManagerHome'
import RemindersPage from '@/shared/pages/RemindersPage'

export const unitManagerRoutes = {
  path: 'unit-manager',
  children: [
    { index: true, element: <UnitManagerHome /> },
    { path: 'nhac-viec', element: <RemindersPage /> },
  ],
}
