import HrOfficerHome from './pages/HrOfficerHome'
import StaffDirectoryPage from './pages/StaffDirectoryPage'
import StaffPersonalDetailPage from './pages/StaffPersonalDetailPage'

export const hrOfficerRoutes = {
  path: 'hr-officer',
  children: [
    { index: true, element: <HrOfficerHome /> },
    { path: 'danh-sach-can-bo', element: <HrOfficerHome /> },
    { path: 'danh-sach-can-bo/:staffId', element: <StaffPersonalDetailPage /> },
  ],
}
