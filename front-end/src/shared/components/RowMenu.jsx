import { useEffect, useRef, useState } from 'react'
import { MoreHorizontal } from 'lucide-react'

const WIDTH = 200

/**
 * Nút "⋯" chứa các thao tác ít dùng của một dòng trong bảng.
 * Danh sách đặt theo vị trí cố định trên màn hình để khung cuộn của bảng không cắt mất.
 */
export default function RowMenu({ label, items }) {
  const button = useRef(null)
  const [position, setPosition] = useState(null)

  useEffect(() => {
    if (!position) return undefined
    const close = () => setPosition(null)
    const onKey = (event) => event.key === 'Escape' && close()
    window.addEventListener('click', close)
    window.addEventListener('keydown', onKey)
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    return () => {
      window.removeEventListener('click', close)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
    }
  }, [position])

  const shown = items.filter(Boolean)

  const toggle = (event) => {
    event.stopPropagation()
    if (position) return setPosition(null)
    const box = button.current.getBoundingClientRect()
    const height = shown.length * 32 + 8
    const below = box.bottom + height < window.innerHeight
    setPosition({ left: Math.max(8, box.right - WIDTH), top: below ? box.bottom + 4 : box.top - height - 4 })
  }

  return (
    <>
      <button
        ref={button}
        type="button"
        onClick={toggle}
        title="Thao tác khác"
        aria-label={label}
        aria-expanded={Boolean(position)}
        className="rounded-md border border-gray-300 bg-white p-1 text-gray-600 hover:bg-gray-50 hover:text-blue-700"
      >
        <MoreHorizontal className="h-3.5 w-3.5" />
      </button>

      {position && (
        <div
          role="menu"
          style={{ position: 'fixed', width: WIDTH, ...position }}
          className="z-50 rounded-md border border-gray-300 bg-white py-1 text-left shadow-lg"
        >
          {shown.map(({ label: text, icon: Icon, onClick, disabled, title, danger }) => (
            <button
              key={text}
              type="button"
              role="menuitem"
              disabled={disabled}
              title={title}
              onClick={onClick}
              className={`flex h-8 w-full items-center gap-2 px-3 text-xs hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 ${
                danger ? 'text-rose-700' : 'text-gray-700'
              }`}
            >
              {Icon && <Icon className="h-3.5 w-3.5 shrink-0" />}
              <span className="truncate">{text}</span>
            </button>
          ))}
        </div>
      )}
    </>
  )
}
