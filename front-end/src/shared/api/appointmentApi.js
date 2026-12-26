import { apiRequest } from '@/shared/api/http'

export async function fetchAppointments(token, signal) {
  return await apiRequest('/api/appointments', { token, signal })
}

export async function recordAppointment(employeeId, body, token) {
  return await apiRequest(`/api/appointments/${employeeId}`, { method: 'POST', token, body })
}
