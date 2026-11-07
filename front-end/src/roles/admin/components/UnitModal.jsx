import { useState, useEffect } from 'react'
import { X, Building2, CheckCircle2, AlertTriangle } from 'lucide-react'
import { createUnit, updateUnit } from '../api/adminApi'

export default function UnitModal({ isOpen, onClose, unit, token, onSuccess }) {
  const isEditing = Boolean(unit)

  const [formData, setFormData] = useState({
    unitCode: '',
    unitName: '',
    description: '',
    isActive: true,
  })

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (unit) {
      setFormData({
        unitCode: unit.unitCode || '',
        unitName: unit.unitName || '',
        description: unit.description || '',
        isActive: unit.isActive ?? true,
      })
    } else {
      setFormData({
        unitCode: '',
        unitName: '',
        description: '',
        isActive: true,
      })
    }
    setError(null)
  }, [unit, isOpen])

  if (!isOpen) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.unitName.trim()) {
      setError('Tên đơn vị không được để trống')
      return
    }
    if (!isEditing && !formData.unitCode.trim()) {
      setError('Mã đơn vị không được để trống')
      return
    }

    try {
      setSubmitting(true)
      setError(null)

      if (isEditing) {
        await updateUnit(
          unit.unitId,
          {
            unitName: formData.unitName.trim(),
            description: formData.description.trim() || null,
            isActive: formData.isActive,
          },
          token
        )
        onSuccess?.('Cập nhật thông tin đơn vị thành công!')
      } else {
        await createUnit(
          {
            unitCode: formData.unitCode.trim(),
            unitName: formData.unitName.trim(),
            description: formData.description.trim() || null,
          },
          token
        )
        onSuccess?.('Tạo mới đơn vị thành công!')
      }
      onClose()
    } catch (err) {
      setError(err?.message || 'Có lỗi xảy ra khi lưu đơn vị')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-blue-700 to-indigo-800 text-white">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl backdrop-blur-md">
              <Building2 className="w-5 h-5 text-blue-100" />
            </div>
            <div>
              <h3 className="text-base font-bold">
                {isEditing ? `Chỉnh sửa: ${unit.unitName}` : 'Thêm mới đơn vị / khoa phòng'}
              </h3>
              <p className="text-xs text-blue-100">Cơ cấu tổ chức nhà trường</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-rose-700 text-xs font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Mã đơn vị <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                disabled={isEditing}
                value={formData.unitCode}
                onChange={(e) => setFormData({ ...formData, unitCode: e.target.value })}
                placeholder="VD: CNTT, TCCB, KHCN..."
                className="w-full px-3 py-2 text-xs font-mono uppercase bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none disabled:bg-slate-100 disabled:text-slate-500"
              />
            </div>

            {isEditing && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Trạng thái</label>
                <select
                  value={formData.isActive ? '1' : '0'}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.value === '1' })}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none"
                >
                  <option value="1">Đang hoạt động</option>
                  <option value="0">Tạm ngưng / Ẩn</option>
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Tên đơn vị / Khoa phòng <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={formData.unitName}
              onChange={(e) => setFormData({ ...formData, unitName: e.target.value })}
              placeholder="VD: Khoa Công Nghệ Thông Tin & Truyền Thông"
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Mô tả chức năng nhiệm vụ</label>
            <textarea
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Ghi chú về chức năng, văn phòng làm việc..."
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition disabled:opacity-50"
            >
              {submitting ? 'Đang lưu...' : isEditing ? 'Lưu Thay Đổi' : 'Tạo Đơn Vị'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

