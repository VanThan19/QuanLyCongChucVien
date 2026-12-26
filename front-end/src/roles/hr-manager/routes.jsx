import HrOfficerHome from '@/roles/hr-officer/pages/HrOfficerHome'
import HrManagerHome from './pages/HrManagerHome'
import RemindersPage from '@/shared/pages/RemindersPage'
import EmployeeImportPage from '@/shared/pages/EmployeeImportPage'

export const hrManagerRoutes = {
  path: 'hr-manager',
  children: [
    { index: true, element: <HrManagerHome /> },
    { path: 'nhap-excel', element: <EmployeeImportPage /> },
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
    { path: 'nhac-viec', element: <RemindersPage /> },
  ],
}
