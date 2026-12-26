import { apiRequest } from '@/shared/api/http'

export function fetchEvaluationsByEmployee(employeeId, token, signal) {
  return apiRequest(`/api/unit-manager/evaluations/employee/${employeeId}`, { token, signal })
}
