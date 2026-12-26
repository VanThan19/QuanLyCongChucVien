function readChange(requestedChanges) {
  if (!requestedChanges) return null
  if (typeof requestedChanges === 'object') return requestedChanges
  try {
    const parsed = JSON.parse(requestedChanges)
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

/** Nội dung một yêu cầu bổ sung lý lịch, để người duyệt thấy đúng thứ sẽ được ghi vào hồ sơ. */
export default function RequestedChangePreview({ request }) {
  const change = readChange(request?.requestedChanges)
  const rows = [
    ['Mục cập nhật', change?.field || request?.requestTitle],
    ['Hiện tại', change?.currentValue],
    ['Đề nghị ghi vào hồ sơ', change?.requestedValue],
    ['Lý do', request?.requestDescription],
  ]

  return (
    <dl className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt className="text-slate-500">{label}</dt>
          <dd className="mt-0.5 whitespace-pre-wrap break-words font-medium text-slate-900">{value || '—'}</dd>
        </div>
      ))}
    </dl>
  )
}
