import {
  Shield,
  Building2,
  KeyRound,
  Lock,
  Unlock,
  Search,
  RefreshCw,
} from 'lucide-react'
import LoadError from '@/shared/components/LoadError'
import { TABLE_CLASSES } from '@/shared/components/DataTable'
import {
  getInitials,
  ROLE_LABELS,
} from '@/roles/admin/utils/adminHelpers'

export default function UsersTab({
  selectedUnitFilter,
  setSelectedUnitFilter,
  units,
  selectedRoleFilter,
  setSelectedRoleFilter,
  setKeyword,
  searchInput,
  setSearchInput,
  users,
  loadingUsers,
  usersError,
  setSelectedUser,
  setUserModalOpen,
  setResetTargetUser,
  setResetModalOpen,
  handleToggleStatus,
  user,
}) {
  return (
    <div className="space-y-2.5">
      {/* Bộ lọc và Tìm kiếm */}
      <div className="border border-gray-200 bg-white px-3 py-2 flex flex-col md:flex-row md:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-gray-400" />
            <select
              value={selectedUnitFilter}
              onChange={(e) => setSelectedUnitFilter(e.target.value)}
              className="px-2.5 py-1 text-xs font-medium bg-white border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-700 focus:border-blue-700 outline-none"
            >
              <option value="">-- Tất cả đơn vị --</option>
              {units.map((u) => (
                <option key={u.unitId} value={String(u.unitId)}>
                  {u.unitName}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-gray-400" />
            <select
              value={selectedRoleFilter}
              onChange={(e) => setSelectedRoleFilter(e.target.value)}
              className="px-2.5 py-1 text-xs font-medium bg-white border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-700 focus:border-blue-700 outline-none"
            >
              <option value="">-- Tất cả vai trò --</option>
              <option value="ADMIN">Quản trị hệ thống</option>
              <option value="HR_MANAGER">Trưởng phòng TCCB</option>
              <option value="BOARD">Ban Giám hiệu</option>
              <option value="UNIT_MANAGER">Trưởng đơn vị</option>
              <option value="HR_OFFICER">Chuyên viên nhân sự</option>
              <option value="EMPLOYEE">Cán bộ, công chức, viên chức</option>
            </select>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              setKeyword(searchInput)
            }}
            className="flex items-center gap-1.5"
          >
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1.5 pointer-events-none" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Tìm username, họ tên, email..."
                className="w-52 pl-8 pr-2.5 py-1 text-xs bg-white border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-700 focus:border-blue-700 outline-none"
              />
            </div>
            <button
              type="submit"
              className="px-3 py-1 bg-blue-700 hover:bg-blue-800 text-white rounded-md text-xs font-medium transition"
            >
              Tìm
            </button>
          </form>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="text-xs text-gray-500 tabular-nums">
            Tổng: <strong className="text-gray-900">{users.length}</strong> tài khoản
          </div>
        </div>
      </div>

      {/* Bảng người dùng */}
      <div className={TABLE_CLASSES.wrapper}>
        {loadingUsers ? (
          <div className="py-12 text-center text-gray-400 flex flex-col items-center justify-center gap-2">
            <RefreshCw className="w-5 h-5 animate-spin text-blue-700" />
            <p className="text-xs">Đang tải danh sách người dùng...</p>
          </div>
        ) : usersError ? (
          <LoadError what="danh sách tài khoản" message={usersError} />
        ) : users.length === 0 ? (
          <div className="py-12 text-center text-xs text-gray-400">
            Không tìm thấy tài khoản người dùng nào.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className={TABLE_CLASSES.table}>
              <thead>
                <tr className={TABLE_CLASSES.theadRow}>
                  <th className={TABLE_CLASSES.th}>Tài khoản / cán bộ</th>
                  <th className={TABLE_CLASSES.th}>Đơn vị công tác</th>
                  <th className={TABLE_CLASSES.th}>Liên hệ</th>
                  <th className={TABLE_CLASSES.th}>Vai trò</th>
                  <th className={`${TABLE_CLASSES.th} text-center`}>Trạng thái</th>
                  <th className={`${TABLE_CLASSES.thLast} text-center`}>Thao tác</th>
                </tr>
              </thead>
              <tbody className={TABLE_CLASSES.tbody}>
                {users.map((u) => (
                  <tr key={u.userId} className={TABLE_CLASSES.tr}>
                    <td className={TABLE_CLASSES.td}>
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-md bg-gray-100 border border-gray-300 text-gray-700 font-semibold flex items-center justify-center text-xs shrink-0">
                          {getInitials(u.fullName)}
                        </div>
                        <div>
                          <div className="font-medium text-gray-900 leading-tight">{u.fullName}</div>
                          <div className="text-xs font-mono text-gray-500">@{u.username}</div>
                        </div>
                      </div>
                    </td>
                    <td className={`${TABLE_CLASSES.td} text-xs text-gray-700`}>
                      {u.unitName || '—'}
                    </td>
                    <td className={`${TABLE_CLASSES.td} text-xs text-gray-600`}>
                      <div>{u.email || '—'}</div>
                      <div className="text-xs text-gray-400">{u.phone || '—'}</div>
                    </td>
                    <td className={TABLE_CLASSES.td}>
                      <div className="flex flex-wrap gap-1">
                        {(u.roleCodes || []).map((code) => (
                          <span
                            key={code}
                            className="px-1.5 py-0 rounded-md text-xs font-medium bg-gray-100 text-gray-700 border border-gray-300 leading-5"
                          >
                            {ROLE_LABELS[code] || code}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className={`${TABLE_CLASSES.td} text-center`}>
                      <span
                        className={`inline-block px-1.5 py-0 rounded-md text-xs font-medium border leading-5 ${
                          u.active
                            ? 'bg-gray-100 text-gray-800 border-gray-300'
                            : 'bg-rose-50 text-rose-700 border-rose-300'
                        }`}
                      >
                        {u.active ? 'Hoạt động' : 'Đã khóa'}
                      </span>
                    </td>
                    <td className={`${TABLE_CLASSES.tdLast} text-center`}>
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => {
                            setSelectedUser(u)
                            setUserModalOpen(true)
                          }}
                          className="text-xs text-blue-700 hover:underline px-1"
                        >
                          Sửa
                        </button>
                        <span className="text-gray-300">|</span>
                        <button
                          onClick={() => {
                            setResetTargetUser(u)
                            setResetModalOpen(true)
                          }}
                          title="Cấp lại mật khẩu"
                          className="inline-flex items-center gap-0.5 text-xs text-gray-600 hover:text-gray-900 hover:underline px-1"
                        >
                          <KeyRound className="w-3 h-3" />
                          <span>Đổi MK</span>
                        </button>
                        <button
                          onClick={() => handleToggleStatus(u)}
                          disabled={u.userId === user?.userId}
                          title={u.userId === user?.userId ? 'Không thể tự khóa tài khoản đang đăng nhập' : undefined}
                          className={`disabled:cursor-not-allowed disabled:opacity-40 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium text-white transition ${
                            u.active
                              ? 'bg-gray-800 hover:bg-gray-900'
                              : 'bg-blue-700 hover:bg-blue-800'
                          }`}
                        >
                          {u.active ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                          <span>{u.active ? 'Khóa' : 'Mở khóa'}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
