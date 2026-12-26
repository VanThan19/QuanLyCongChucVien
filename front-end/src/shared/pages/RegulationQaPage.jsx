import { useState } from 'react'
import { useAuth } from '@/shared/auth/useAuth'
import EnterpriseHeader from '@/shared/components/EnterpriseHeader'
import { askRegulation } from '@/shared/api/regulationApi'

const EXAMPLES = [
  'Viên chức bị khiển trách thì nâng lương chậm bao lâu?',
  'Bao nhiêu điểm thì được xếp Hoàn thành xuất sắc nhiệm vụ?',
  'Năm 2027 nữ nghỉ hưu ở tuổi nào?',
]

export default function RegulationQaPage() {
  const { token } = useAuth()
  const [question, setQuestion] = useState('')
  const [history, setHistory] = useState([])
  const [asking, setAsking] = useState(false)
  const [error, setError] = useState('')

  const ask = async (text) => {
    const value = text.trim()
    if (!value || asking) return
    setAsking(true)
    setError('')
    try {
      const { answer } = await askRegulation(value, token)
      setHistory((items) => [{ question: value, answer }, ...items])
      setQuestion('')
    } catch (err) {
      setError(err.message || 'Không hỏi được.')
    } finally {
      setAsking(false)
    }
  }

  return (
    <div>
      <EnterpriseHeader title="Hỏi đáp quy định" />
      <div className="mx-auto max-w-3xl space-y-4 p-4">
      <div>
        <p className="mt-1 text-xs text-gray-600">
          AI trả lời theo bản tóm lược quy định của hệ thống và có thể sai. Việc quan trọng hãy đối chiếu văn bản gốc.
          Không nhập thông tin cá nhân vào câu hỏi: nội dung được gửi tới Google Gemini.
        </p>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault()
          ask(question)
        }}
        className="flex gap-2"
      >
        <input
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          maxLength={500}
          placeholder="Nhập câu hỏi về quy định..."
          className="min-w-0 flex-1 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={asking || !question.trim()}
          className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
        >
          {asking ? 'Đang trả lời...' : 'Hỏi'}
        </button>
      </form>

      <div className="flex flex-wrap gap-2">
        {EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            disabled={asking}
            onClick={() => ask(example)}
            className="rounded-full border border-gray-300 bg-white px-3 py-1 text-xs text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            {example}
          </button>
        ))}
      </div>

      {error && <p className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      {history.map((item, index) => (
        <div key={history.length - index} className="rounded-md border border-gray-300 bg-white p-4">
          <p className="text-sm font-semibold text-gray-900">{item.question}</p>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-gray-700">{item.answer}</p>
        </div>
      ))}
      </div>
    </div>
  )
}
