import { apiRequest } from './http';

/**
 * Lấy lịch sử diễn biến ngạch bậc lương của cán bộ
 */
export async function fetchSalaryHistories(employeeId, token, signal) {
  return await apiRequest(`/api/salary/employee/${employeeId}`, { token, signal });
}

/**
 * Thêm quyết định nâng bậc lương mới
 */
export async function createSalaryRecord(data, token, signal) {
  return await apiRequest('/api/salary', {
    method: 'POST',
    token,
    signal,
    body: data,
  });
}

/**
 * Cập nhật bản ghi lương
 */
export async function updateSalaryRecord(id, data, token, signal) {
  return await apiRequest(`/api/salary/${id}`, {
    method: 'PUT',
    token,
    signal,
    body: data,
  });
}

/**
 * Xóa bản ghi lương
 */
export async function deleteSalaryRecord(id, token, signal) {
  return await apiRequest(`/api/salary/${id}`, {
    method: 'DELETE',
    token,
    signal,
  });
}

/**
 * Lấy danh sách cảnh báo cán bộ đến hạn nâng bậc lương thường xuyên
 * @param {number} months Số tháng dự kiến phía trước (mặc định 6 tháng)
 */
export async function fetchUpcomingPayRises(months = 6, token, signal) {
  return await apiRequest(`/api/salary/upcoming-pay-rises?months=${months}`, { token, signal });
}
