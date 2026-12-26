import HrOfficerHome from './pages/HrOfficerHome'
import RemindersPage from '@/shared/pages/RemindersPage'
import TaskOverviewPage from '@/shared/pages/TaskOverviewPage'
import EmployeeImportPage from '@/shared/pages/EmployeeImportPage'
import RegulationQaPage from '@/shared/pages/RegulationQaPage'
import DataCheckPage from '@/shared/pages/DataCheckPage'
import AppointmentPage from '@/shared/pages/AppointmentPage'

export const hrOfficerRoutes = {
  path: 'hr-officer',
  children: [
    { index: true, element: <HrOfficerHome /> },
    { path: 'viec-can-lam', element: <TaskOverviewPage base="/hr-officer" /> },
    { path: 'hoi-dap', element: <RegulationQaPage /> },
    { path: 'nhac-viec', element: <RemindersPage /> },
    { path: 'soat-ho-so', element: <DataCheckPage /> },
    { path: 'bo-nhiem', element: <AppointmentPage /> },
    { path: 'nhap-excel', element: <EmployeeImportPage /> },
    { path: 'danh-sach-can-bo', element: <HrOfficerHome /> },
  ],
}
