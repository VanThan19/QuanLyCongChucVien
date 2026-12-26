import { apiRequest } from '@/shared/api/http'

/** Hỏi đáp quy định: POST /api/ai/ask */
export async function askRegulation(question, token) {
  return await apiRequest('/api/ai/ask', { method: 'POST', token, body: { question } })
}
