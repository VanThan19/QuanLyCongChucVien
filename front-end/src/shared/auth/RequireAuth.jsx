import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/shared/auth/useAuth'
import ChangePasswordModal from '@/shared/components/ChangePasswordModal'

export default function RequireAuth() {
  const { user } = useAuth()
  const location = useLocation()

  if (!user) {
    return <Navigate to="/dang-nhap" replace state={{ from: location }} />
  }

  // Mật khẩu do quản trị viên cấp chỉ dùng để vào lần đầu
  if (user.mustChangePassword) {
    return <ChangePasswordModal isOpen required />
  }

  return <Outlet />
}
