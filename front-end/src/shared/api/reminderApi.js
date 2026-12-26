import { apiRequest } from './http'

export async function fetchReminders(token, signal) {
  return await apiRequest('/api/reminders', { token, signal })
}
