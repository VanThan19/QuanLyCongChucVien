export const getInitials = (fullName = '') => {
  if (!fullName) return 'CB';
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const isTccbExclusiveField = (field) => {
  if (!field) return false;
  const f = String(field).trim().toLowerCase();
  return (
    f.includes('lương') ||
    f.includes('ngạch') ||
    f.includes('bậc') ||
    f.includes('hệ số') ||
    f.includes('chức vụ') ||
    f.includes('bổ nhiệm') ||
    f.includes('khen thưởng') ||
    f.includes('kỷ luật') ||
    f.includes('cccd') ||
    f.includes('cmnd') ||
    f.includes('tuyển dụng') ||
    f.includes('hợp đồng') ||
    f.includes('họ và tên khai sinh') ||
    f.includes('ngày sinh') ||
    f.includes('giới tính') ||
    f.includes('bhxh') ||
    f.includes('vào đảng')
  );
};
