/** Tải lỗi phải nói là lỗi, không hiện như chưa có dữ liệu. */
export default function LoadError({ what, message }) {
  return (
    <div role="alert" className="py-10 text-center text-xs text-rose-700">
      <p className="font-semibold">Không tải được {what}.</p>
      <p className="mt-1">{message}</p>
    </div>
  )
}
