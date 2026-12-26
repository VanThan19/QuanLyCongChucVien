import { useState } from 'react'
import { FileSpreadsheet } from 'lucide-react'
import { importEmployees } from '@/shared/api/employeeImportApi'
import { useAuth } from '@/shared/auth/useAuth'

const TEMPLATE_HEADER = 'Mã cán bộ*;Họ tên*;Mã đơn vị*;Loại*;Ngày sinh;Giới tính;Số CCCD;Chức vụ;Ngạch;Mã ngạch;Trình độ'
const TEMPLATE_SAMPLE = 'CB99001;Nguyễn Văn Mẫu;DV01;Viên chức;05/03/1990;Nam;001090000001;Giảng viên;Giảng viên (hạng III);V.07.01.03;Thạc sĩ'

function downloadTemplate() {
  const blob = new Blob([`\ufeff${TEMPLATE_HEADER}\r\n${TEMPLATE_SAMPLE}\r\n`], {
    type: 'text/csv;charset=utf-8',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'mau_nhap_can_bo.csv'
  link.click()
  URL.revokeObjectURL(url)
}

export default function EmployeeImportPage() {
  const { token } = useAuth()
  const [file, setFile] = useState(null)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function run(dryRun) {
    setBusy(true)
    setError('')
    try {
      setResult(await importEmployees(file, dryRun, token))
    } catch (err) {
      setResult(null)
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const canImport = result && result.errors.length === 0 && result.imported === 0

  return (
    <div className="space-y-4 p-4 sm:p-6">
      <div>
        <h1 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
          <FileSpreadsheet className="h-5 w-5 text-brand" />
          Nhập cán bộ từ Excel
        </h1>
        <p className="text-sm text-slate-500">
          File .xlsx hoặc .csv, tối đa 500 dòng. Kiểm tra trước, còn một dòng lỗi thì không hồ sơ nào được lập.
          Hồ sơ mới ở trạng thái dự thảo.
        </p>
      </div>

      <div className="space-y-3 rounded-md border border-slate-200 bg-white p-4">
        <button type="button" onClick={downloadTemplate} className="text-sm font-medium text-brand hover:underline">
          Tải file mẫu
        </button>
        <p className="text-xs text-slate-500">
          Mã đơn vị dạng DV01. Cột Loại ghi Công chức hoặc Viên chức. Định dạng cột Số CCCD là Text để không mất số 0 ở đầu.
        </p>
        <input
          type="file"
          accept=".xlsx,.csv"
          onChange={(event) => {
            setFile(event.target.files?.[0] || null)
            setResult(null)
            setError('')
          }}
          className="block text-sm"
        />
        <div className="flex gap-2">
          <button
            type="button"
            disabled={!file || busy}
            onClick={() => run(true)}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 disabled:opacity-50"
          >
            {busy ? 'Đang xử lý...' : 'Kiểm tra'}
          </button>
          <button
            type="button"
            disabled={!canImport || busy}
            onClick={() => run(false)}
            className="rounded-md bg-brand px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
          >
            Lập {canImport ? result.total : ''} hồ sơ
          </button>
        </div>
      </div>

      {error ? <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p> : null}

      {result ? (
        <div className="space-y-3">
          {result.imported > 0 ? (
            <p className="rounded-md bg-teal-50 px-3 py-2 text-sm text-teal-900" role="status">
              Đã lập {result.imported} hồ sơ.
            </p>
          ) : result.errors.length > 0 ? (
            <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
              <p className="font-semibold">Có {result.errors.length} lỗi, hãy sửa trong file rồi kiểm tra lại:</p>
              <ul className="mt-1 list-disc pl-5">
                {result.errors.map((item, index) => (
                  <li key={index}>Dòng {item.line}: {item.message}</li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="rounded-md bg-teal-50 px-3 py-2 text-sm text-teal-900" role="status">
              {result.total} dòng hợp lệ. Xem lại danh sách rồi bấm lập hồ sơ.
            </p>
          )}

          <div className="max-h-96 overflow-auto rounded-md border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                <tr>
                  <th className="px-3 py-2">Dòng</th>
                  <th className="px-3 py-2">Mã cán bộ</th>
                  <th className="px-3 py-2">Họ tên</th>
                  <th className="px-3 py-2">Đơn vị</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {result.rows.map((row) => (
                  <tr key={row.line}>
                    <td className="px-3 py-1.5">{row.line}</td>
                    <td className="px-3 py-1.5 font-mono text-xs">{row.employeeCode}</td>
                    <td className="px-3 py-1.5">{row.fullName}</td>
                    <td className="px-3 py-1.5">{row.unitName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  )
}
