import { apiRequest } from '@/shared/api/http';

/**
 * Lấy Báo cáo phân tích chiến lược đội ngũ & Dự báo hưu trí từ Trợ lý AI
 */
export async function fetchUnitExecutiveReport(year, token, signal) {
  const url = year ? `/api/ai/unit-executive-report?year=${year}` : '/api/ai/unit-executive-report';
  return await apiRequest(url, { token, signal });
}

