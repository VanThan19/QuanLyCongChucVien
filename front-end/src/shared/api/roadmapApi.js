import { apiRequest } from '@/shared/api/http'

export async function fetchRoadmap(scenario, token, signal) {
  return await apiRequest(`/api/me/roadmap?scenario=${scenario}`, { token, signal })
}

export async function fetchDataCheck(token, signal) {
  return await apiRequest('/api/data-check', { token, signal })
}
