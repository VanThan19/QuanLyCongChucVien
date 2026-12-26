import { apiRequest } from '@/shared/api/http'

export function fetchCurrentAccount(token) {
  return apiRequest('/api/auth/me', { token })
}
