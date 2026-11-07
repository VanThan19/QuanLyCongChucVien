import { useEffect, useId, useState } from 'react'
import { FilePlus2, Loader2, X } from 'lucide-react'

const fieldOptions = [
  'Thông tin cá nhân',
  'Thông tin liên hệ',
  'Quá trình đào tạo',
  'Quá trình công tác',
  'Quan hệ gia đình',
  'Lịch sử chức vụ',
  'Thông tin khác',
]

const controlClass =
  'mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand focus:ring-2 focus:ring-brand/15 disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed'

export default function SupplementRequestModal({
  isOpen,
  onClose,
  onSubmit,
  submitting = false,
  initialValues = null,
}) {
  const titleId = useId()
  const [form, setForm] = useState({
    field: '',
    currentValue: '',
    requestedValue: '',
    reason: '',
  })
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (isOpen) {
      setForm({
        field: initialValues?.field || '',
        currentValue: initialValues?.currentValue || '',
        requestedValue: initialValues?.requestedValue || '',
        reason: initialValues?.reason || '',
      })
      setErrors({})
    }
  }, [isOpen, initialValues])

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === 'Escape' && !submitting) onClose()
    }
    if (isOpen) {
      document.addEventListener('keydown', onKeyDown)
      return () => document.removeEventListener('keydown', onKeyDown)
    }
  }, [isOpen, onClose, submitting])

  if (!isOpen) return null

  function updateForm(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: '' }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return

    const nextErrors = {}
    if (!form.field) nextErrors.field = 'Vui lòng chọn nhóm thông tin.'
    if (!form.requestedValue.trim()) nextErrors.requestedValue = 'Nhập nội dung đề nghị cập nhật.'
    if (!form.reason.trim()) nextErrors.reason = 'Vui lòng nêu lý do bổ sung.'

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    await onSubmit({
      field: form.field,
      currentValue: form.currentValue.trim(),
      requestedValue: form.requestedValue.trim(),
      reason: form.reason.trim(),
    })
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-xs"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) onClose()
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-brand">
              <FilePlus2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id={titleId} className="text-lg font-semibold text-slate-900">
                Tạo yêu cầu bổ sung lý lịch
              </h2>
              <p className="text-xs text-slate-500">
                Gửi đề xuất cập nhật thông tin tới đơn vị quản lý nhân sự.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <form onSubmit={handleSubmit} noValidate className="space-y-4 px-5 py-5 sm:px-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Nhóm thông tin <span className="text-rose-600">*</span>
              </label>
              <select
                name="field"
                disabled={submitting}
                value={form.field}
                onChange={updateForm}
                className={`${controlClass} ${errors.field ? 'border-rose-400' : ''}`}
              >
                <option value="">Chọn nhóm thông tin</option>
                {fieldOptions.map((field) => (
                  <option key={field} value={field}>
                    {field}
                  </option>
                ))}
              </select>
              {errors.field ? (
                <span className="mt-1 block text-xs text-rose-600">{errors.field}</span>
              ) : null}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Thông tin hiện tại (nếu có)
              </label>
              <input
                name="currentValue"
                disabled={submitting}
                value={form.currentValue}
                onChange={updateForm}
                placeholder="VD: Chức danh cũ, địa chỉ cũ..."
                className={controlClass}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              Nội dung đề nghị cập nhật <span className="text-rose-600">*</span>
            </label>
            <textarea
              name="requestedValue"
              disabled={submitting}
              value={form.requestedValue}
              onChange={updateForm}
              rows={3}
              placeholder="Nhập nội dung mới hoặc thông tin cần bổ sung..."
              className={`${controlClass} resize-y ${errors.requestedValue ? 'border-rose-400' : ''}`}
            />
            {errors.requestedValue ? (
              <span className="mt-1 block text-xs text-rose-600">{errors.requestedValue}</span>
            ) : null}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              Lý do bổ sung <span className="text-rose-600">*</span>
            </label>
            <textarea
              name="reason"
              disabled={submitting}
              value={form.reason}
              onChange={updateForm}
              rows={2}
              placeholder="Nêu lý do đề nghị cập nhật hoặc thay đổi thông tin..."
              className={`${controlClass} resize-y ${errors.reason ? 'border-rose-400' : ''}`}
            />
            {errors.reason ? (
              <span className="mt-1 block text-xs text-rose-600">{errors.reason}</span>
            ) : null}
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">
              <span className="text-rose-600">*</span> Thông tin bắt buộc
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:border-slate-400 disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand px-5 py-2 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Đang gửi...
                  </>
                ) : (
                  'Gửi yêu cầu'
                )}
              </button>
            </div>
          </div>
        </form>
      </section>
    </div>
  )
}
