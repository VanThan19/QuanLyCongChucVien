import HrOfficerHome from './pages/HrOfficerHome'
import RemindersPage from '@/shared/pages/RemindersPage'
import EmployeeImportPage from '@/shared/pages/EmployeeImportPage'

export const hrOfficerRoutes = {
  path: 'hr-officer',
  children: [
    { index: true, element: <HrOfficerHome /> },
    { path: 'nhac-viec', element: <RemindersPage /> },
    { path: 'nhap-excel', element: <EmployeeImportPage /> },
    { path: 'danh-sach-can-bo', element: <HrOfficerHome /> },
  ],
}
