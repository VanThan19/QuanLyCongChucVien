import HrOfficerHome from '@/roles/hr-officer/pages/HrOfficerHome'
import HrManagerHome from './pages/HrManagerHome'
import RemindersPage from '@/shared/pages/RemindersPage'
import TaskOverviewPage from '@/shared/pages/TaskOverviewPage'
import EmployeeImportPage from '@/shared/pages/EmployeeImportPage'
import RegulationQaPage from '@/shared/pages/RegulationQaPage'
import DataCheckPage from '@/shared/pages/DataCheckPage'
import AppointmentPage from '@/shared/pages/AppointmentPage'

export const hrManagerRoutes = {
  path: 'hr-manager',
  children: [
    { index: true, element: <HrManagerHome /> },
    { path: 'viec-can-lam', element: <TaskOverviewPage base="/hr-manager" /> },
    { path: 'soat-ho-so', element: <DataCheckPage /> },
    { path: 'bo-nhiem', element: <AppointmentPage /> },
    { path: 'nhap-excel', element: <EmployeeImportPage /> },
    { path: 'hoi-dap', element: <RegulationQaPage /> },
    { path: 'nhac-viec', element: <RemindersPage /> },
    // Trưởng phòng TCCB dùng chung màn hình nghiệp vụ với cán bộ nhân sự
    {
      path: 'nghiep-vu',
      element: <HrOfficerHome basePath="/hr-manager/nghiep-vu" showVerification={false} />,
    },
  ],
}

export const boardRoutes = {
  path: 'board',
  children: [
    { index: true, element: <HrManagerHome board /> },
    { path: 'viec-can-lam', element: <TaskOverviewPage base="/board" /> },
    { path: 'hoi-dap', element: <RegulationQaPage /> },
    { path: 'nhac-viec', element: <RemindersPage /> },
  ],
}
