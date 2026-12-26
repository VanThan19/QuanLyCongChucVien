import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import LoginForm from '@/shared/pages/login/LoginForm'
import LoginSupport from '@/shared/pages/login/LoginSupport'
import SystemMark from '@/shared/pages/login/SystemMark'
import TetDecor, { TetGreeting } from '@/shared/pages/login/TetDecor'

export default function LoginPage() {
  const location = useLocation()

  useEffect(() => {
    const previous = document.title
    document.title = 'Đăng nhập | Hệ thống quản lý hồ sơ công chức, viên chức'
    return () => {
      document.title = previous
    }
  }, [])

  return (
    <div className="relative flex min-h-dvh flex-col bg-gradient-to-b from-[#b04a4e] via-[#94333a] to-[#70222c]">
      <TetDecor />
      <main className="relative flex flex-1 flex-col px-4 py-8">
        <div className="m-auto w-full max-w-[440px] md:max-w-[880px]">
          <TetGreeting />
          <section className="grid w-full overflow-hidden rounded-md bg-white shadow-[0_22px_55px_rgba(8,24,64,0.28)] md:grid-cols-2">
            <div className="px-6 py-9 sm:px-10 sm:py-10">
              <SystemMark />
              <h1 className="mx-auto mt-3 max-w-[280px] text-center text-[13.5px] leading-5 font-semibold tracking-[0.04em] text-[#1e3a8a] uppercase">
                Hệ thống quản lý hồ sơ
                <span className="mt-0.5 block">công chức, viên chức</span>
              </h1>
              <LoginForm from={location.state?.from} />
            </div>
            <LoginSupport />
          </section>
        </div>
      </main>
      <footer className="relative pb-6 text-center text-sm text-white/90">
        © Hệ thống quản lý hồ sơ công chức, viên chức
      </footer>
    </div>
  )
}
