const ACTION_LABELS = {
  CREATE: 'Thêm mới',
  UPDATE: 'Sửa',
  DELETE: 'Xóa',
  TRANSFER: 'Điều chuyển',
  SEPARATE: 'Cho nghỉ',
  BACKUP: 'Sao lưu dữ liệu',
  SUBMIT_PROFILE: 'Nộp hồ sơ',
  APPROVE_PROFILE: 'Duyệt hồ sơ',
  REJECT_PROFILE: 'Trả lại hồ sơ',
  UNLOCK_PROFILE: 'Mở cổng sửa hồ sơ',
  LOCK_PROFILE: 'Đóng cổng sửa hồ sơ',
  DELETE_PROFILE: 'Xóa hồ sơ',
  RESTORE_PROFILE: 'Khôi phục hồ sơ',
  APPROVE_PROFILE_UPDATE: 'Duyệt yêu cầu sửa hồ sơ',
  SUBMIT_EVALUATION: 'Gửi bảng đánh giá',
  WITHDRAW_EVALUATION: 'Rút bảng đánh giá',
  APPROVE_EVALUATION: 'Duyệt bảng đánh giá',
  REJECT_EVALUATION: 'Trả lại bảng đánh giá',
  RATE_UNIT_LEADER: 'Xếp loại trưởng đơn vị',
  RESET_PASSWORD: 'Đặt lại mật khẩu',
  LOCK_ACCOUNT: 'Khóa tài khoản',
  UNLOCK_ACCOUNT: 'Mở khóa tài khoản',
}

const ENTITY_LABELS = {
  EmployeeProfile: 'Hồ sơ cán bộ',
  EmployeeProfiles: 'Hồ sơ cán bộ',
  SalaryHistory: 'Quá trình lương',
  Contract: 'Hợp đồng',
  DisciplineAndReward: 'Khen thưởng, kỷ luật',
  StaffEvaluation: 'Xếp loại cá nhân',
  UnitEvaluation: 'Bảng đánh giá đơn vị',
  User: 'Tài khoản',
  Unit: 'Đơn vị',
  Database: 'Cơ sở dữ liệu',
}

export const auditActionLabel = (action) => ACTION_LABELS[action] || action || ''
export const auditEntityLabel = (entity) => ENTITY_LABELS[entity] || entity || ''
