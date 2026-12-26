import { apiRequest } from './http';

/**
 * Lấy nhật ký thay đổi hồ sơ (Audit Trail) có phân trang
 */
export async function fetchAllAuditLogs(page = 0, size = 20, token, signal) {
  return await apiRequest(`/api/audit-logs?page=${page}&size=${size}`, { token, signal });
}
