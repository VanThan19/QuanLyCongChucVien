const PREVIEW_KEY = 'ccvc.rolePreview'

/** Bật khi mở /chon-quyen?test=1 để kiểm tra giao diện các phân hệ trên máy dev. */
export function enableRolePreview() {
  if (!import.meta.env.DEV) return
  sessionStorage.setItem(PREVIEW_KEY, '1')
}

export function clearRolePreview() {
  sessionStorage.removeItem(PREVIEW_KEY)
}

export function isRolePreviewEnabled() {
  return import.meta.env.DEV && sessionStorage.getItem(PREVIEW_KEY) === '1'
}