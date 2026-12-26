import { ShieldCheck, Phone, Mail, Clock, Lock, AlertCircle, Building2 } from 'lucide-react'
import { ORGANIZATION } from '@/shared/data/organization'

export default function LoginSupport() {
  return (
    <aside className="hidden border-l border-slate-200 px-8 py-10 md:block lg:px-10 bg-slate-50/50">
      <h2 className="text-[15px] font-bold text-slate-900 flex items-center gap-2">
        <ShieldCheck className="h-5 w-5 text-blue-600" />
        Thông tin & Quy định sử dụng
      </h2>

      {/* 1. HƯỚNG DẪN BẢO MẬT */}
      <div className="mt-5 space-y-3 text-xs leading-relaxed text-slate-600">
        <div className="flex gap-2.5">
          <span className="mt-1 h-1.5 w-1.5 rounded-full shrink-0 bg-blue-600" aria-hidden="true" />
          <p>
            Đăng nhập bằng tài khoản và mật khẩu công vụ do Cơ quan cấp cho cán bộ, công chức, viên chức.
          </p>
        </div>

        <div className="flex gap-2.5">
          <span className="mt-1 h-1.5 w-1.5 rounded-full shrink-0 bg-blue-600" aria-hidden="true" />
          <p>
            Tuyệt đối không cung cấp tài khoản, mật khẩu hoặc mã xác thực cho bất kỳ ai để bảo vệ an toàn thông tin hồ sơ lý lịch.
          </p>
        </div>

        <div className="flex gap-2.5">
          <span className="mt-1 h-1.5 w-1.5 rounded-full shrink-0 bg-blue-600" aria-hidden="true" />
          <p>
            Khuyến nghị đổi mật khẩu định kỳ và luôn đăng xuất khỏi hệ thống sau khi kết thúc phiên làm việc trên máy tính công cộng.
          </p>
        </div>
      </div>

      {/* 2. KHỐI LIÊN HỆ KHI CẦN HỖ TRỢ / CẤP LẠI TÀI KHOẢN */}
      <div className="mt-6 border-t border-slate-200 pt-5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
          Bộ phận hỗ trợ kỹ thuật
        </h3>

        <div className="space-y-2.5 text-xs text-slate-700 bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <Lock className="h-4 w-4 text-amber-600 shrink-0" />
            <span>Quên mật khẩu: Liên hệ Quản trị viên để được hỗ trợ.</span>
          </div>

          <div className="flex items-center gap-2.5">
            <Clock className="h-4 w-4 text-blue-600 shrink-0" />
            <span>Giờ làm việc: 07:30 – 17:00 (Thứ 2 – Thứ 6)</span>
          </div>

          <div className="flex items-center gap-2.5">
            <Building2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>Nơi hỗ trợ: {ORGANIZATION.supportUnit}, {ORGANIZATION.name}</span>
          </div>

          {ORGANIZATION.supportPhone ? (
            <div className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>Điện thoại: <strong className="font-semibold text-slate-900">{ORGANIZATION.supportPhone}</strong></span>
            </div>
          ) : null}

          {ORGANIZATION.supportEmail ? (
            <div className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 text-indigo-600 shrink-0" />
              <span>Email: <strong className="font-semibold text-slate-900">{ORGANIZATION.supportEmail}</strong></span>
            </div>
          ) : null}
        </div>
      </div>

      {/* 3. LƯU Ý PHÁP LÝ / NGHỊ ĐỊNH */}
      <div className="mt-5 flex items-start gap-2 text-[11px] text-slate-500 bg-blue-50/60 p-2.5 rounded-lg border border-blue-100">
        <AlertCircle className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
        <p className="leading-snug">
          Hồ sơ trong hệ thống là thông tin cá nhân của cán bộ, chỉ dùng cho công tác quản lý nhân sự.
        </p>
      </div>
    </aside>
  )
}
