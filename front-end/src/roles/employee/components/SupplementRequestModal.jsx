import { useEffect, useId, useState } from 'react'
import { AlertTriangle, FilePlus2, Loader2, X } from 'lucide-react'
import {
  findProfileField,
  profileFieldGroups,
  recordGroups,
  validateRecord,
} from '../data/supplementFields'

const controlClass =
  'mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand focus:ring-2 focus:ring-brand/15 disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed'

function FieldControl({ id, field, value, data, disabled, hasError, onChange }) {
  const className = `${controlClass} ${hasError ? 'border-rose-400' : ''}`
  const common = { id, value, disabled, onChange: (event) => onChange(event.target.value), className }

  if (field.type === 'select') {
    const options = typeof field.options === 'function' ? field.options(data) : field.options
    return (
      <select {...common}>
        <option value="">Chọn</option>
        {options.map((option) => {
          const item = typeof option === 'string' ? { value: option, label: option } : option
          return (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          )
        })}
      </select>
    )
  }
  if (field.type === 'textarea') {
    return <textarea {...common} rows={3} maxLength={field.maxLength} className={`${className} resize-y`} />
  }
  return (
    <input {...common} type={field.type || 'text'} maxLength={field.maxLength} min={field.min} max={field.max} />
  )
}

export default function SupplementRequestModal({
  isOpen,
  onClose,
  onSubmit,
  submitting = false,
  submitError = '',
  initialValues = null,
}) {
  const titleId = useId()
  const [form, setForm] = useState({
    field: '',
    currentValue: '',
    requestedValue: '',
    reason: '',
    data: {},
  })
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (isOpen) {
      setForm({
        field: initialValues?.field || '',
        currentValue: initialValues?.currentValue || '',
        requestedValue: initialValues?.requestedValue || '',
        reason: initialValues?.reason || '',
        data: initialValues?.data || {},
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

  const recordFields = recordGroups[form.field] ?? null
  const profileField = findProfileField(form.field)

  function updateForm(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: '' }))
  }

  function changeField(event) {
    setForm((current) => ({ ...current, field: event.target.value, currentValue: '', requestedValue: '', data: {} }))
    setErrors({})
  }

  function updateRecord(name, value) {
    setForm((current) => {
      const data = { ...current.data, [name]: value }
      if (name === 'side') data.relationship = ''
      return { ...current, data }
    })
    setErrors((current) => ({ ...current, [name]: '' }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return

    const nextErrors = recordFields ? validateRecord(form.field, form.data) : {}
    if (!form.field) nextErrors.field = 'Vui lòng chọn mục cần cập nhật.'
    if (profileField && !form.requestedValue.trim()) {
      nextErrors.requestedValue = 'Nhập nội dung đề nghị cập nhật.'
    }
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
      data: recordFields
        ? Object.fromEntries(
            recordFields
              .map((field) => [field.name, String(form.data[field.name] ?? '').trim()])
              .filter(([, value]) => value),
          )
        : null,
    })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-xs"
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
          {submitError ? (
            <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {submitError}
            </p>
          ) : null}

          {initialValues?.sampleData ? (
            <p className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Các ô dưới đây đang điền sẵn <strong>dữ liệu mẫu</strong>, không phải nội dung văn bằng của bạn. Hãy
                sửa lại theo bản gốc trước khi gửi.
              </span>
            </p>
          ) : null}

          <div>
            <label htmlFor={`${titleId}-field`} className="block text-sm font-medium text-slate-700">
              Mục cần cập nhật <span className="text-rose-600">*</span>
            </label>
            <select
              id={`${titleId}-field`}
              name="field"
              disabled={submitting}
              value={form.field}
              onChange={changeField}
              className={`${controlClass} ${errors.field ? 'border-rose-400' : ''}`}
            >
              <option value="">Chọn mục cần cập nhật</option>
              <optgroup label="Thêm một dòng vào hồ sơ">
                {Object.keys(recordGroups).map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </optgroup>
              {profileFieldGroups.map((group) => (
                <optgroup key={group.title} label={group.title}>
                  {group.fields.map((field) => (
                    <option key={field.name} value={field.name}>
                      {field.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            {errors.field ? <span className="mt-1 block text-xs text-rose-600">{errors.field}</span> : null}
            <span className="mt-1 block text-xs text-slate-500">
              Muốn đổi email hoặc số điện thoại, vào trang Thông tin tài khoản.
            </span>
          </div>

          {recordFields ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {recordFields.map((field) => {
                const inputId = `${titleId}-${field.name}`
                return (
                  <div key={field.name} className={field.wide ? 'sm:col-span-2' : ''}>
                    <label htmlFor={inputId} className="block text-sm font-medium text-slate-700">
                      {field.label} {field.required ? <span className="text-rose-600">*</span> : null}
                    </label>
                    <FieldControl
                      id={inputId}
                      field={field}
                      data={form.data}
                      value={form.data[field.name] ?? ''}
                      disabled={submitting}
                      hasError={Boolean(errors[field.name])}
                      onChange={(value) => updateRecord(field.name, value)}
                    />
                    {errors[field.name] ? (
                      <span className="mt-1 block text-xs text-rose-600">{errors[field.name]}</span>
                    ) : null}
                  </div>
                )
              })}
            </div>
          ) : null}

          {profileField ? (
            <>
              <div>
                <label htmlFor={`${titleId}-current`} className="block text-sm font-medium text-slate-700">
                  Thông tin hiện tại (nếu có)
                </label>
                <input
                  id={`${titleId}-current`}
                  name="currentValue"
                  disabled={submitting}
                  value={form.currentValue}
                  onChange={updateForm}
                  className={controlClass}
                />
              </div>
              <div>
                <label htmlFor={`${titleId}-requested`} className="block text-sm font-medium text-slate-700">
                  Nội dung đề nghị cập nhật <span className="text-rose-600">*</span>
                </label>
                <FieldControl
                  id={`${titleId}-requested`}
                  field={profileField}
                  value={form.requestedValue}
                  disabled={submitting}
                  hasError={Boolean(errors.requestedValue)}
                  onChange={(value) => updateForm({ target: { name: 'requestedValue', value } })}
                />
                {errors.requestedValue ? (
                  <span className="mt-1 block text-xs text-rose-600">{errors.requestedValue}</span>
                ) : null}
              </div>
            </>
          ) : null}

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
