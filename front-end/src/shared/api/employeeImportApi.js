import { ApiError } from '@/shared/auth/authApi'

export async function importEmployees(file, dryRun, token) {
  const body = new FormData()
  body.append('file', file)
  const response = await fetch(`/api/employees/import?dryRun=${dryRun}`, {
    method: 'POST',
    headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
    body,
  })
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError(data?.detail || data?.title || 'Không nhập được file.', response.status)
  }
  return data
}
