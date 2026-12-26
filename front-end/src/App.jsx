import { BrowserRouter, Navigate, useRoutes } from 'react-router-dom'
import { adminRoutes } from '@/roles/admin/routes'
import { employeeRoutes } from '@/roles/employee/routes'
import LegacyProfileRedirect from '@/roles/employee/pages/LegacyProfileRedirect'
import { hrManagerRoutes, boardRoutes } from '@/roles/hr-manager/routes'
import { hrOfficerRoutes } from '@/roles/hr-officer/routes'
import { unitManagerRoutes } from '@/roles/unit-manager/routes'
import { AuthProvider } from '@/shared/auth/AuthProvider'
import { ToastProvider } from '@/shared/toast/ToastContext'
import GuestOnly from '@/shared/auth/GuestOnly'
import RequireAuth from '@/shared/auth/RequireAuth'
import RequireRole from '@/shared/auth/RequireRole'
import LoginPage from '@/shared/pages/login/LoginPage'
import { ChooseRolePage, RoleHomeRedirect } from '@/shared/pages/RoleEntry'
import AppMasterLayout from '@/shared/layout/AppMasterLayout'

function AppRoutes() {
  return useRoutes([
    {
      element: <GuestOnly />,
      children: [{ path: '/dang-nhap', element: <LoginPage /> }],
    },
    {
      element: <RequireAuth />,
      children: [
        { path: '/', element: <RoleHomeRedirect /> },
        { path: '/chon-quyen', element: <ChooseRolePage /> },
        {
          element: <AppMasterLayout />,
          children: [
            { element: <RequireRole allow={['ADMIN']} />, children: [adminRoutes] },
            { element: <RequireRole allow={['HR_MANAGER']} />, children: [hrManagerRoutes] },
            { element: <RequireRole allow={['BOARD']} />, children: [boardRoutes] },
            { element: <RequireRole allow={['UNIT_MANAGER']} />, children: [unitManagerRoutes] },
            { element: <RequireRole allow={['HR_OFFICER']} />, children: [hrOfficerRoutes] },
            {
              element: <RequireRole allow={['EMPLOYEE']} />,
              children: [
                employeeRoutes,
                { path: '/ho-so-ca-nhan', element: <LegacyProfileRedirect /> },
                { path: '/ho-so-ca-nhan/:sectionId', element: <LegacyProfileRedirect /> },
              ],
            },
          ],
        },
        { path: '*', element: <Navigate to="/" replace /> },
      ],
    },
  ])
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  )
}
