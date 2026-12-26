import { TABLE_CLASSES } from '@/shared/components/DataTable'

export default function FamilyMemberTable({
  readOnly = false,
  members,
  pendingDeleteId,
  onEdit,
  onAskDelete,
  onConfirmDelete,
  onCancelDelete,
}) {
  if (members.length === 0) {
    return (
      <p className="px-4 py-8 text-center text-[13px] text-gray-500">Chưa có người thân trong nhóm này.</p>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className={`${TABLE_CLASSES.table} min-w-[760px]`}>
        <thead>
          <tr className={TABLE_CLASSES.theadRow}>
            <th className={`${TABLE_CLASSES.th} w-32`}>Mối quan hệ</th>
            <th className={`${TABLE_CLASSES.th} w-48`}>Họ và tên</th>
            <th className={`${TABLE_CLASSES.th} w-24`}>Năm sinh</th>
            <th className={TABLE_CLASSES.th}>Thông tin chi tiết</th>
            <th className={`${TABLE_CLASSES.thLast} w-32 text-right`}>Thao tác</th>
          </tr>
        </thead>
        <tbody className={TABLE_CLASSES.tbody}>
          {members.map((member) => {
            const confirming = pendingDeleteId === member.id
            const hasOccupationOrWorkplace = Boolean(member.occupation || member.workplace)
            const hasAddress = Boolean(member.address)
            const hasDetails = Boolean(member.details)

            return (
              <tr key={member.id} className={TABLE_CLASSES.tr}>
                <td className={`${TABLE_CLASSES.td} font-medium text-gray-900`}>{member.relation}</td>
                <td className={`${TABLE_CLASSES.td} text-gray-800`}>{member.fullName}</td>
                <td className={`${TABLE_CLASSES.td} text-gray-700`}>{member.birthYear || '—'}</td>
                <td className={`${TABLE_CLASSES.td} leading-5 text-gray-600`}>
                  {/* Nghề nghiệp & Nơi làm việc */}
                  {hasOccupationOrWorkplace ? (
                    <div className="font-medium text-gray-800">
                      {member.occupation}
                      {member.occupation && member.workplace && ' — '}
                      <span className="font-normal text-gray-600">{member.workplace}</span>
                    </div>
                  ) : null}

                  {/* Địa chỉ */}
                  {hasAddress ? (
                    <div className="text-xs text-gray-500">
                      <span className="font-medium text-gray-600">Địa chỉ:</span> {member.address}
                    </div>
                  ) : null}

                  {/* Thông tin chi tiết / ghi chú khác */}
                  {hasDetails ? (
                    <div className="whitespace-pre-wrap text-xs text-gray-600">
                      {member.details}
                    </div>
                  ) : null}

                  {/* Nếu không có trường thông tin nào */}
                  {!hasOccupationOrWorkplace && !hasAddress && !hasDetails ? (
                    <span className="text-gray-400">—</span>
                  ) : null}
                </td>
                <td className={`${TABLE_CLASSES.tdLast} text-right`}>
                  {readOnly ? (
                    <span className="text-xs text-gray-400 italic">Chỉ xem</span>
                  ) : confirming ? (
                    <div className="flex items-center justify-end gap-2 text-xs">
                      <span className="text-gray-500">Xóa?</span>
                      <button
                        type="button"
                        onClick={onCancelDelete}
                        className="font-medium text-gray-600 hover:text-gray-900"
                      >
                        Hủy
                      </button>
                      <button
                        type="button"
                        onClick={() => onConfirmDelete(member.id)}
                        className="font-medium text-red-600 hover:underline"
                      >
                        Xác nhận
                      </button>
                    </div>
                  ) : (
                    <div className="flex justify-end gap-3 text-[13px]">
                      <button
                        type="button"
                        onClick={() => onEdit(member)}
                        className="font-medium text-blue-700 hover:underline"
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => onAskDelete(member.id)}
                        className="font-medium text-red-600 hover:underline"
                      >
                        Xóa
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
