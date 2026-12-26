const BUTTON = 'rounded-md border px-4 py-2 text-sm font-semibold'

/**
 * Hộp thoại hỏi lại trước một việc khó hoàn tác, thay cho window.confirm của trình duyệt.
 * Trả về Promise<boolean>. Dùng thẻ <dialog> nên tự khóa nền, giữ tiêu điểm và đóng được bằng Esc.
 */
export function confirmDialog(message, { title = 'Xác nhận', confirmLabel = 'Đồng ý', danger = false } = {}) {
  return new Promise((resolve) => {
    const dialog = document.createElement('dialog')
    dialog.className =
      'm-auto w-[min(440px,calc(100vw-32px))] rounded-md border border-gray-300 bg-white p-0 text-gray-900 shadow-xl backdrop:bg-slate-900/50'

    const add = (parent, tag, className, text) => {
      const element = document.createElement(tag)
      element.className = className
      if (text) element.textContent = text
      parent.appendChild(element)
      return element
    }

    add(dialog, 'h2', 'border-b border-gray-200 px-5 py-3 text-sm font-semibold', title)
    add(dialog, 'p', 'whitespace-pre-line px-5 py-4 text-sm leading-6', message)
    const actions = add(dialog, 'div', 'flex justify-end gap-2 px-5 pb-4')
    const cancel = add(actions, 'button', `${BUTTON} border-gray-300 bg-white text-gray-700`, 'Hủy')
    const accept = add(
      actions,
      'button',
      `${BUTTON} text-white ${danger ? 'border-rose-700 bg-rose-700' : 'border-blue-700 bg-blue-700'}`,
      confirmLabel,
    )
    cancel.type = accept.type = 'button'
    cancel.onclick = () => dialog.close()
    accept.onclick = () => dialog.close('ok')

    dialog.addEventListener('close', () => {
      dialog.remove()
      resolve(dialog.returnValue === 'ok')
    })
    document.body.appendChild(dialog)
    dialog.showModal()
    cancel.focus()
  })
}
