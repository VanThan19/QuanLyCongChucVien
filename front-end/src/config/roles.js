export const ROLES = [
  {
    code: 'ADMIN',
    title: 'Quản trị hệ thống',
    description: 'Quản lý hệ thống, đơn vị, tài khoản và phân quyền',
    path: '/admin',
  },
  {
    code: 'HR_MANAGER',
    title: 'Quản lý nhân sự',
    description: 'Quản lý nghiệp vụ nhân sự và báo cáo theo phạm vi được cấp',
    path: '/hr-manager/viec-can-lam',
  },
  {
    code: 'BOARD',
    title: 'Ban Giám hiệu',
    description: 'Phê duyệt kết quả đánh giá, xếp loại trưởng đơn vị, theo dõi toàn cơ quan',
    path: '/board/viec-can-lam',
  },
  {
    code: 'UNIT_MANAGER',
    title: 'Quản lý đơn vị',
    description: 'Quản lý, xem xét hồ sơ trong đơn vị mình',
    path: '/unit-manager/viec-can-lam',
  },
  {
    code: 'HR_OFFICER',
    title: 'Cán bộ nhân sự',
    description: 'Nhập liệu, cập nhật và quản lý hồ sơ theo phạm vi được cấp',
    path: '/hr-officer/viec-can-lam',
  },
  {
    code: 'EMPLOYEE',
    title: 'Cán bộ, công chức, viên chức',
    description: 'Xem hồ sơ cá nhân và gửi yêu cầu cập nhật',
    path: '/employee/ho-so-ca-nhan',
  },
]

const ROLE_ALIASES = {
  ADMIN: 'ADMIN',
  HR_MANAGER: 'HR_MANAGER',
  HRMANAGER: 'HR_MANAGER',
  BOARD: 'BOARD',
  QLNS: 'HR_MANAGER',
  UNIT_MANAGER: 'UNIT_MANAGER',
  UNITMANAGER: 'UNIT_MANAGER',
  QUANLYDONVI: 'UNIT_MANAGER',
  QUAN_LY_DON_VI: 'UNIT_MANAGER',
  HR_OFFICER: 'HR_OFFICER',
  HROFFICER: 'HR_OFFICER',
  CBNS: 'HR_OFFICER',
  EMPLOYEE: 'EMPLOYEE',
  NHANVIEN: 'EMPLOYEE',
  NHAN_VIEN: 'EMPLOYEE',
  CANBO: 'EMPLOYEE',
}

const PATH_RULES = [
  { prefix: '/admin', role: 'ADMIN' },
  { prefix: '/hr-manager', role: 'HR_MANAGER' },
  { prefix: '/board', role: 'BOARD' },
  { prefix: '/unit-manager', role: 'UNIT_MANAGER' },
  { prefix: '/hr-officer', role: 'HR_OFFICER' },
  { prefix: '/employee', role: 'EMPLOYEE' },
  { prefix: '/ho-so-ca-nhan', role: 'EMPLOYEE' },
]

export function normalizeRoleCode(code) {
  let key = String(code ?? '')
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '_')
  if (key.startsWith('ROLE_')) key = key.slice('ROLE_'.length)
  return ROLE_ALIASES[key] ?? null
}

function rawRoleCodes(roles) {
  if (!Array.isArray(roles)) return []
  return roles.map((role) => {
    if (typeof role === 'string') return role
    if (role && typeof role === 'object') return role.roleCode || role.code || ''
    return ''
  })
}

/** Danh sách mã vai trò đã chuẩn hóa. Thiếu danh sách thì lấy từ username (ví dụ nhanvien). */
export function resolveRoles(user) {
  const seen = new Set()
  const codes = []
  const listed = rawRoleCodes(user?.roles)
    .map(normalizeRoleCode)
    .filter(Boolean)
  const fallback = listed.length > 0 ? listed : [normalizeRoleCode(user?.username)].filter(Boolean)

  for (const code of fallback) {
    if (seen.has(code)) continue
    seen.add(code)
    codes.push(code)
  }
  return codes
}

export function rolesForCodes(codes) {
  const allowed = new Set(codes ?? [])
  return ROLES.filter((role) => allowed.has(role.code))
}

export function roleRequiredForPath(pathname) {
  const path = pathname || '/'
  const match = PATH_RULES.find((rule) => path === rule.prefix || path.startsWith(`${rule.prefix}/`))
  return match?.role ?? null
}

export function canAccessPath(user, pathname) {
  const required = roleRequiredForPath(pathname)
  if (!required) return false
  return resolveRoles(user).includes(required)
}

/** Một vai trò thì vào thẳng phân hệ. Nhiều vai trò thì về trang chọn quyền. */
export function resolveHomePath(user) {
  const roles = resolveRoles(user)
  if (roles.length === 1) {
    return ROLES.find((role) => role.code === roles[0]).path
  }
  return '/'
}

function readFrom(from) {
  if (!from) return { pathname: '', search: '' }
  if (typeof from === 'string') return { pathname: from, search: '' }
  return { pathname: from.pathname || '', search: from.search || '' }
}

export function resolveDestination(user, from) {
  const { pathname, search } = readFrom(from)
  const home = resolveHomePath(user)
  const testing = new URLSearchParams(search).get('test') === '1'

  if (!pathname || pathname === '/' || pathname === '/dang-nhap') return home
  if (pathname === '/chon-quyen') {
    if (resolveRoles(user).length > 1 || testing) return `/chon-quyen${search}`
    return home
  }
  if (canAccessPath(user, pathname)) return `${pathname}${search}`
  return home
}
