import { useEffect, useId } from 'react'
import { Loader2, X } from 'lucide-react'
import { languageLevels } from '../data/foreignLanguages'

const controlClass =
  'w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20 disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed'

function Field({ label, error, children, className = '' }) {
  return (
    <label className={`block text-sm text-slate-500 ${className}`}>
      {label}
      {children}
      {error ? <span className="mt-1 block text-xs text-red-600">{error}</span> : null}
    </label>
  )
}

function Required({ text }) {
  return (
    <>
      {text}
      <span className="text-red-600"> *</span>
    </>
  )
}

export default function ForeignLanguageForm({
  draft,
  errors,
  onChange,
  onSubmit,
  onClose,
  submitting = false,
}) {
  const titleId = useId()
  const isEdit = Boolean(draft.id)

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === 'Escape' && !submitting) onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onClose, submitting])

  function update(name, value) {
    onChange({ ...draft, [name]: value })
  }

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/40 p-4">
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onSubmit={onSubmit}
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-md bg-white shadow-[0_20px_50px_rgba(15,23,42,0.2)]"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 id={titleId} className="text-base font-semibold text-slate-900">
            {isEdit ? 'Sửa thông tin ngoại ngữ' : 'Thêm thông tin ngoại ngữ'}
          </h2>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50"
            aria-label="Đóng"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-4 px-5 py-5 sm:grid-cols-2">
          <Field label={<Required text="Tên ngoại ngữ" />} error={errors.language}>
            <input
              name="language"
              autoFocus
              disabled={submitting}
              value={draft.language}
              onChange={(event) => update('language', event.target.value)}
              className={`${controlClass} mt-1.5 ${errors.language ? 'border-red-400' : ''}`}
            />
          </Field>
          <Field label={<Required text="Trình độ" />} error={errors.level}>
            <select
              name="level"
              disabled={submitting}
              value={draft.level}
              onChange={(event) => update('level', event.target.value)}
              className={`${controlClass} mt-1.5 ${errors.level ? 'border-red-400' : ''}`}
            >
              <option value="">Chọn trình độ</option>
              {languageLevels.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </Field>
          <Field
            label={<Required text="Nơi cấp chứng chỉ" />}
            error={errors.issuer}
            className="sm:col-span-2"
          >
            <input
              name="issuer"
              disabled={submitting}
              value={draft.issuer}
              onChange={(event) => update('issuer', event.target.value)}
              className={`${controlClass} mt-1.5 ${errors.issuer ? 'border-red-400' : ''}`}
            />
          </Field>
          <Field label={<Required text="Năm cấp" />} error={errors.year}>
            <input
              name="year"
              inputMode="numeric"
              maxLength={4}
              disabled={submitting}
              value={draft.year}
              onChange={(event) => update('year', event.target.value.replace(/\D/g, '').slice(0, 4))}
              className={`${controlClass} mt-1.5 ${errors.year ? 'border-red-400' : ''}`}
            />
          </Field>
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-4">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:border-slate-400 disabled:opacity-50"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-md bg-brand px-3.5 py-2 text-sm font-medium text-white hover:bg-[#1e3a8a] disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Đang lưu...
              </>
            ) : (
              'Lưu'
            )}
          </button>
        </div>
      </form>
    </div>
  )
}
