import { useState } from 'react'
import { SCORE_LIMITS, clampScore, levelOfScore, totalScore } from '@/shared/utils/evaluationScore'

/** Chấm điểm trưởng đơn vị theo thang 100, mức xếp loại gợi ý theo tổng điểm. */
export default function LeaderRatingForm({ item, options, disabled, onSave }) {
  const [general, setGeneral] = useState(item.generalScore ?? '')
  const [result, setResult] = useState(item.resultScore ?? '')
  const [chosen, setChosen] = useState(item.classification && item.classification !== 'UNRATED' ? item.classification : '')

  const total = totalScore(general, result)
  const level = levelOfScore(total)
  // Được hạ mức khi vượt tỷ lệ trần hoặc có căn cứ không hoàn thành
  const allowed = options.filter(
    (option) => option.value === level || option.value === 'UNSATISFACTORY' || (level === 'EXCELLENT' && option.value === 'GOOD'),
  )
  const classification = allowed.some((option) => option.value === chosen) ? chosen : level
  const inputClass = 'w-16 rounded-md border border-slate-300 px-1.5 py-1 text-xs tabular-nums outline-none focus:border-[#1e40af]'

  const scoreInput = (label, key, value, setValue) => (
    <input
      type="number"
      min="0"
      max={SCORE_LIMITS[key]}
      step="0.5"
      aria-label={`${label} của ${item.fullName}`}
      placeholder={`/${SCORE_LIMITS[key]}`}
      title={`${label} (tối đa ${SCORE_LIMITS[key]})`}
      value={value}
      disabled={disabled}
      onChange={(e) => {
        setValue(clampScore(e.target.value, SCORE_LIMITS[key]))
        setChosen('')
      }}
      className={inputClass}
    />
  )

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="flex items-center gap-1">
        {scoreInput('Điểm tiêu chí chung', 'generalScore', general, setGeneral)}
        {scoreInput('Điểm kết quả nhiệm vụ', 'resultScore', result, setResult)}
        <span className="w-10 text-xs font-semibold tabular-nums">{total ?? '—'}</span>
      </div>
      {total !== null && (
        <select
          aria-label={`Xếp loại ${item.fullName}`}
          value={classification}
          disabled={disabled}
          onChange={(e) => setChosen(e.target.value)}
          className="w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
        >
          {allowed.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      )}
      <button
        type="button"
        disabled={disabled || total === null}
        onClick={() => onSave(item, classification, { generalScore: Number(general), resultScore: Number(result) })}
        className="rounded-md bg-blue-700 px-2.5 py-1 text-xs font-medium text-white disabled:opacity-50"
      >
        Lưu điểm
      </button>
    </div>
  )
}
