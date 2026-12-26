import { apiRequest } from '@/shared/api/http';

/**
 * Báo cáo đơn vị. analysis=true thì máy chủ gửi số liệu tổng hợp cho AI viết phần nhận định.
 */
export async function fetchUnitExecutiveReport(year, token, signal, analysis = false) {
  return await apiRequest(`/api/ai/unit-executive-report?year=${year}&analysis=${analysis}`, { token, signal });
}
