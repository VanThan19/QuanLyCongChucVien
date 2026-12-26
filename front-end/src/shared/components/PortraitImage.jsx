import { useEffect, useState } from 'react'
import { useAuth } from '@/shared/auth/useAuth'
import { fetchPortraitBlob } from '@/shared/api/personalProfileApi'

const STORED_PORTRAIT = /^\/api\/employees\/(\d+)\/portrait/

/** Ảnh đã lưu phải tải kèm token vì máy chủ chỉ cho người có quyền xem hồ sơ. Ảnh vừa chọn thì hiện thẳng. */
export default function PortraitImage({ src, alt, className, fallback = null }) {
  const { token } = useAuth()
  const [loaded, setLoaded] = useState({ src: '', url: '' })
  const employeeId = src?.match(STORED_PORTRAIT)?.[1]

  useEffect(() => {
    if (!employeeId) return undefined
    const controller = new AbortController()
    let objectUrl = null

    async function loadPortrait() {
      try {
        const url = await fetchPortraitBlob(employeeId, token, controller.signal)
        if (!url) return
        if (controller.signal.aborted) {
          URL.revokeObjectURL(url)
          return
        }
        objectUrl = url
        setLoaded({ src, url })
      } catch {
        // Đã chuyển sang ảnh khác
      }
    }

    loadPortrait()
    return () => {
      controller.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [employeeId, src, token])

  const shown = employeeId ? (loaded.src === src ? loaded.url : '') : src
  return shown ? <img src={shown} alt={alt} className={className} /> : fallback
}
