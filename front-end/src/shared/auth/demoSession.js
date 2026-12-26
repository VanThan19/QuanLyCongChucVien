import { resolveRoles } from '@/config/roles'

const DAY_MS = 24 * 60 * 60 * 1000

const ALL_ROLES = ['ADMIN', 'HR_MANAGER', 'BOARD', 'UNIT_MANAGER', 'HR_OFFICER', 'EMPLOYEE']

const DEMO_ROLES = {
  admin: ['ADMIN'],
  nhanvien: ['EMPLOYEE'],
  employee: ['EMPLOYEE'],
  unit_manager: ['UNIT_MANAGER'],
  'unit-manager': ['UNIT_MANAGER'],
  quanlydonvi: ['UNIT_MANAGER'],
  'quan-ly-don-vi': ['UNIT_MANAGER'],
  hr_manager: ['HR_MANAGER'],
  'hr-manager': ['HR_MANAGER'],
  qlns: ['HR_MANAGER'],
  hr_officer: ['HR_OFFICER'],
  'hr-officer': ['HR_OFFICER'],
  cbns: ['HR_OFFICER'],
  test: ALL_ROLES,
  demo: ALL_ROLES,
}

/** Phiên cục bộ khi máy chủ đăng nhập không chạy, chỉ dùng ở môi trường dev. */
export function createDemoSession(username) {
  const name = username.trim()
  const key = name.toLowerCase()
  const roles = DEMO_ROLES[key] ?? ALL_ROLES

  return {
    token: `demo.${key}.${Date.now()}`,
    tokenType: 'Bearer',
    expiresAt: Date.now() + DAY_MS,
    user: {
      userId: null,
      username: name,
      fullName: name,
      email: '',
      phone: '',
      unitId: null,
      mustChangePassword: false,
      roles: resolveRoles({ username: name, roles }),
      authSource: 'demo',
    },
  }
}