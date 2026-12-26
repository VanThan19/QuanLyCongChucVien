import { useState } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '@/shared/auth/useAuth';
import { formatDate } from '@/shared/data/positionHistory';
import { parseCertificateWithAi } from '../api/aiApi';

const FIELDS = [
  ['certificateName', 'Tên văn bằng, chứng chỉ'],
  ['holderName', 'Họ tên trên văn bằng'],
  ['issuer', 'Nơi cấp'],
  ['major', 'Chuyên ngành'],
  ['degreeClassification', 'Xếp loại'],
  ['certificateNumber', 'Số hiệu'],
  ['issueDate', 'Ngày cấp'],
];

export default function AiCertificateScannerModal({ isOpen, onClose, onApplyParsedData }) {
  const { token } = useAuth();
  const [file, setFile] = useState(null);
  const [consent, setConsent] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  if (!isOpen) return null;

  const pickFile = (event) => {
    const picked = event.target.files?.[0] || null;
    setResult(null);
    setError(picked && picked.size > 10 * 1024 * 1024 ? 'Tệp lớn hơn 10MB.' : '');
    setFile(picked && picked.size <= 10 * 1024 * 1024 ? picked : null);
  };

  const handleScan = async () => {
    setScanning(true);
    setError('');
    setResult(null);
    try {
      setResult(await parseCertificateWithAi(file, token));
    } catch (err) {
      setError(err.message || 'Không đọc được văn bằng.');
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-md border border-gray-300 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3">
          <h3 className="text-sm font-semibold text-gray-900">Quét văn bằng, chứng chỉ bằng AI</h3>
          <button type="button" onClick={onClose} aria-label="Đóng" className="text-gray-500 hover:text-gray-800">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3 p-5 text-sm">
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,application/pdf"
            onChange={pickFile}
            className="block w-full rounded-md border border-gray-300 p-2 text-xs"
          />
          <label className="flex items-start gap-2 text-xs text-gray-700">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" />
            <span>
              Tôi đồng ý gửi tệp này tới Google Gemini để đọc chữ. Ở mức miễn phí, Google có thể dùng nội dung gửi lên
              để cải thiện dịch vụ.
            </span>
          </label>
          <button
            type="button"
            onClick={handleScan}
            disabled={!file || !consent || scanning}
            className="rounded-md bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {scanning ? 'Đang đọc...' : 'Đọc văn bằng'}
          </button>

          {error && <p className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}

          {result && (
            <div className="space-y-2 rounded-md border border-gray-300 p-3">
              {result.ownerMatched === false && (
                <p className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  {result.ownerMatchWarning}
                </p>
              )}
              <dl className="grid grid-cols-[140px_1fr] gap-x-3 gap-y-1 text-xs">
                {FIELDS.map(([key, label]) => (
                  <div key={key} className="contents">
                    <dt className="text-gray-500">{label}</dt>
                    <dd className="font-medium text-gray-900">
                      {(key === 'issueDate' ? formatDate(result[key]) : result[key]) || 'Không đọc được'}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="text-xs text-gray-600">AI có thể đọc sai. Hãy đối chiếu với bản gốc trước khi gửi.</p>
              <button
                type="button"
                onClick={() => {
                  onApplyParsedData?.(result);
                  onClose();
                }}
                className="rounded-md border border-blue-700 px-4 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50"
              >
                Điền vào form yêu cầu
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
