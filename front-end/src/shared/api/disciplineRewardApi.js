import { apiRequest } from './http';

/**
 * Lấy danh sách khen thưởng / kỷ luật (có thể lọc theo recordType='REWARD' hoặc 'DISCIPLINE')
 */
export async function fetchAllDisciplineAndRewards(recordType = '', token, signal) {
  const url = recordType ? `/api/discipline-rewards?recordType=${recordType}` : '/api/discipline-rewards';
  return await apiRequest(url, { token, signal });
}

/**
 * Lấy danh sách khen thưởng / kỷ luật của một cán bộ
 */
export async function fetchDisciplineAndRewardsByEmployee(employeeId, token, signal) {
  return await apiRequest(`/api/discipline-rewards/employee/${employeeId}`, { token, signal });
}

/**
 * Lấy danh sách kỷ luật đang còn hiệu lực của cán bộ
 */
export async function fetchActiveDisciplines(employeeId, token, signal) {
  return await apiRequest(`/api/discipline-rewards/employee/${employeeId}/active-disciplines`, { token, signal });
}

/**
 * Tạo quyết định khen thưởng / kỷ luật mới
 */
export async function createDisciplineAndReward(data, token, signal) {
  return await apiRequest('/api/discipline-rewards', {
    method: 'POST',
    token,
    signal,
    body: data,
  });
}

/**
 * Cập nhật quyết định khen thưởng / kỷ luật
 */
export async function updateDisciplineAndReward(id, data, token, signal) {
  return await apiRequest(`/api/discipline-rewards/${id}`, {
    method: 'PUT',
    token,
    signal,
    body: data,
  });
}

/**
 * Xóa bản ghi khen thưởng / kỷ luật
 */
export async function deleteDisciplineAndReward(id, token, signal) {
  return await apiRequest(`/api/discipline-rewards/${id}`, {
    method: 'DELETE',
    token,
    signal,
  });
}
