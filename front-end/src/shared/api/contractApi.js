import { apiRequest } from './http';

/**
 * Lấy toàn bộ danh sách hợp đồng
 */
export async function fetchAllContracts(token, signal) {
  return await apiRequest('/api/contracts', { token, signal });
}

/**
 * Lấy danh sách hợp đồng của một cán bộ
 */
export async function fetchContractsByEmployee(employeeId, token, signal) {
  return await apiRequest(`/api/contracts/employee/${employeeId}`, { token, signal });
}

/**
 * Lấy chi tiết hợp đồng
 */
export async function fetchContractById(id, token, signal) {
  return await apiRequest(`/api/contracts/${id}`, { token, signal });
}

/**
 * Tạo hợp đồng làm việc mới
 */
export async function createContract(data, token, signal) {
  return await apiRequest('/api/contracts', {
    method: 'POST',
    token,
    signal,
    body: data,
  });
}

/**
 * Cập nhật hợp đồng
 */
export async function updateContract(id, data, token, signal) {
  return await apiRequest(`/api/contracts/${id}`, {
    method: 'PUT',
    token,
    signal,
    body: data,
  });
}

/**
 * Xóa hợp đồng
 */
export async function deleteContract(id, token, signal) {
  return await apiRequest(`/api/contracts/${id}`, {
    method: 'DELETE',
    token,
    signal,
  });
}

/**
 * Lấy danh sách cảnh báo hợp đồng sắp hết hạn (30 - 60 ngày hoặc đã hết hạn)
 */
export async function fetchExpiringContractWarnings(daysThreshold = 60, unitId = null, token, signal) {
  let url = `/api/contracts/expiring-warnings?daysThreshold=${daysThreshold}`;
  if (unitId) {
    url += `&unitId=${unitId}`;
  }
  return await apiRequest(url, { token, signal });
}
