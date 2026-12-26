import { useEffect, useState } from 'react'
import { useAuth } from '@/shared/auth/useAuth'
import { getEmployee, resolveEmployeeId } from '@/shared/api/personalProfileApi'

export function useProfileStatus() {
  const { user, token } = useAuth()
  const [profile, setProfile] = useState(null)
  const [loadingStatus, setLoadingStatus] = useState(true)

  useEffect(() => {
    let active = true
    const controller = new AbortController()

    async function checkStatus() {
      if (!token) {
        setLoadingStatus(false)
        return
      }
      try {
        let empId = Number(user?.employeeId)
        if (!Number.isInteger(empId) || empId <= 0) {
          empId = await resolveEmployeeId(user, token, controller.signal)
        }
        if (!active || !empId) {
          setLoadingStatus(false)
          return
        }
        const data = await getEmployee(empId, token, controller.signal)
        if (active) {
          setProfile(data)
        }
      } catch {
        // Fallback
      } finally {
        if (active) setLoadingStatus(false)
      }
    }

    checkStatus()
    return () => {
      active = false
      controller.abort()
    }
  }, [user, token])

  const status = profile?.profileStatus || 'DRAFT'
  const isPending = status === 'PENDING'
  const isApproved = status === 'APPROVED' || status === 'ACTIVE'
  const isDraft = status === 'DRAFT' || status === 'REJECTED'
  const isEditWindowActive = Boolean(profile?.isEditWindowActive)
  // Phòng TCCB mở cổng thì các mục trong hồ sơ sửa được dù hồ sơ đã duyệt hoặc đang chờ duyệt
  const isLocked = (isPending || isApproved) && !isEditWindowActive

  return {
    profile,
    status,
    isPending,
    isApproved,
    isDraft,
    isLocked,
    isEditWindowActive,
    editWindowUntil: profile?.editWindowUntil ?? null,
    isRejected: status === 'REJECTED',
    rejectReason: profile?.rejectReason ?? '',
    loadingStatus,
  }
}
