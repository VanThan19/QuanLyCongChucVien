import { useEffect, useRef, useState } from 'react';
import {
  Sparkles, Upload, CheckCircle2,
  X, RefreshCw, Cpu, Award, GraduationCap, ShieldCheck,
  BookOpen, Check, FileText, Trash2, AlertTriangle
} from 'lucide-react';
import { useAuth } from '@/shared/auth/useAuth';
import { useToast } from '@/shared/toast/ToastContext';
import { parseCertificateWithAi } from '../api/aiApi';

const SAMPLE_PRESETS = [
  {
    type: 'IELTS',
    title: 'Chứng chỉ Tiếng Anh IELTS Academic 7.5',
    issuer: 'IDP / Cambridge Assessment',
    category: 'Ngoại ngữ',
    color: 'border-blue-200 bg-blue-50/60 text-blue-700',
    icon: Award,
  },
  {
    type: 'MASTER',
    title: 'Bằng Thạc sĩ Khoa học Máy tính',
    issuer: 'ĐHQG Hà Nội - Trường ĐH Công nghệ',
    category: 'Sau đại học',
    color: 'border-purple-200 bg-purple-50/60 text-purple-700',
    icon: GraduationCap,
  },
  {
    type: 'DOCTOR',
    title: 'Bằng Tiến sĩ Kinh tế học',
    issuer: 'Trường Đại học Kinh tế Quốc dân',
    category: 'Tiến sĩ',
    color: 'border-emerald-200 bg-emerald-50/60 text-emerald-700',
    icon: Award,
  },
  {
    type: 'POLITICAL_THEORY',
    title: 'Bằng Cao cấp Lý luận Chính trị',
    issuer: 'Học viện Chính trị Quốc gia Hồ Chí Minh',
    category: 'Chính trị',
    color: 'border-rose-200 bg-rose-50/60 text-rose-700',
    icon: BookOpen,
  },
  {
    type: 'MANAGEMENT',
    title: 'Chứng chỉ Quản lý nhà nước ngạch Chuyên viên chính',
    issuer: 'Học viện Hành chính Quốc gia',
    category: 'Quản lý NN',
    color: 'border-amber-200 bg-amber-50/60 text-amber-700',
    icon: ShieldCheck,
  },
];

export default function AiCertificateScannerModal({ isOpen, onClose, onApplyParsedData }) {
  const { token } = useAuth();
  const toast = useToast();

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState('IELTS');
  const [scanning, setScanning] = useState(false);
  const [scanStatus, setScanStatus] = useState('');
  const [scanError, setScanError] = useState('');
  const [parseResult, setParseResult] = useState(null);
  const resultRef = useRef(null);

  useEffect(() => {
    if (parseResult && resultRef.current) {
      resultRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [parseResult]);

  useEffect(() => {
    if (!selectedFile || !selectedFile.type?.startsWith('image/')) {
      setPreviewUrl('');
      return;
    }
    const objectUrl = URL.createObjectURL(selectedFile);
    setPreviewUrl(objectUrl);
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [selectedFile]);

  if (!isOpen) return null;

  const acceptPickedFile = (file) => {
    if (!file) return;
    const isImage = file.type?.startsWith('image/');
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
    if (!isImage && !isPdf) {
      const msg = 'Chỉ hỗ trợ tệp ảnh (PNG, JPG, WEBP) hoặc PDF.';
      setScanError(msg);
      toast.error(msg);
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      const msg = 'Dung lượng tệp vượt quá giới hạn 15MB.';
      setScanError(msg);
      toast.error(msg);
      return;
    }
    setScanError('');
    setParseResult(null);
    setSelectedFile(file);
    setSelectedPreset(null);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      acceptPickedFile(file);
    }
    e.target.value = '';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      acceptPickedFile(file);
    }
  };

  const handleClearFile = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedFile(null);
    setScanError('');
    setParseResult(null);
  };

  const extractTextFromImage = async (file) => {
    if (!file || !file.type?.startsWith('image/')) return '';
    try {
      setScanStatus('Đang nhận diện chữ trên ảnh (OCR)...');
      const { createWorker } = await import('tesseract.js');
      const worker = await createWorker('vie+eng');
      try {
        const { data } = await worker.recognize(file);
        return data?.text?.trim() || '';
      } finally {
        await worker.terminate();
      }
    } catch {
      return '';
    }
  };

  const handleScan = async () => {
    setScanning(true);
    setScanError('');
    setParseResult(null);
    setScanStatus('');
    try {
      let ocrText = '';
      if (selectedFile) {
        ocrText = await extractTextFromImage(selectedFile);
      }
      setScanStatus('Đang lấy dữ liệu mẫu...');
      const data = await parseCertificateWithAi(selectedFile, selectedPreset, token, undefined, ocrText);
      setParseResult({ ...data, hasOcrText: Boolean(ocrText) });
      toast.warning('Đây là dữ liệu mẫu, không phải nội dung văn bằng của bạn.');
    } catch (err) {
      const msg = err?.message || 'Không thể lấy dữ liệu mẫu';
      setScanError(msg);
      toast.error(msg);
    } finally {
      setScanning(false);
      setScanStatus('');
    }
  };

  const handleApply = () => {
    if (!parseResult) return;
    if (onApplyParsedData) {
      onApplyParsedData(parseResult);
    }
    toast.warning('Đã điền dữ liệu mẫu vào form. Hãy sửa lại theo văn bằng gốc trước khi gửi.');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white shadow-2xl border border-slate-200">
        {/* Modal Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white/95 px-6 py-4 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-500/20">
              <Cpu className="h-5 w-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">
                  Quét văn bằng (bản thử nghiệm)
                </h3>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 border border-amber-300">
                  <AlertTriangle className="h-3 w-3" /> DỮ LIỆU MẪU
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Chưa kết nối AI. Tên bằng, nơi cấp, số hiệu trả về là mẫu có sẵn, không đọc từ tệp của bạn.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* 1. Chọn Phương Thức: Upload File hoặc Chọn Mẫu Demo */}
          <div className="space-y-3">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
              Tải lên tệp ảnh/PDF hoặc chọn mẫu văn bằng để thử nghiệm:
            </label>

            {/* Upload Zone */}
            <label
              onDragEnter={handleDragOver}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-4 transition cursor-pointer group ${
                isDragging
                  ? 'border-blue-700 bg-blue-50/70'
                  : 'border-gray-300 bg-gray-50/70 hover:bg-gray-50 hover:border-blue-600'
              }`}
            >
              {selectedFile ? (
                <div className="w-full flex flex-col sm:flex-row items-center gap-4">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt={selectedFile.name}
                      className="h-28 w-40 shrink-0 rounded-md border border-gray-300 bg-white object-contain"
                    />
                  ) : (
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-md border border-gray-300 bg-white text-blue-700">
                      <FileText className="h-8 w-8" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1 text-center sm:text-left">
                    <p className="truncate text-xs font-semibold text-gray-900">
                      {selectedFile.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-gray-500">
                      {(selectedFile.size / 1024).toFixed(0)} KB · Nhấn để đổi tệp khác hoặc kéo thả ảnh mới
                    </p>
                    <button
                      type="button"
                      onClick={handleClearFile}
                      className="mt-2 inline-flex items-center gap-1 rounded-md border border-gray-300 bg-white px-2.5 py-1 text-[11px] font-medium text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3 w-3" />
                      Xóa tệp đã chọn
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <Upload className="h-7 w-7 text-gray-400 group-hover:text-blue-700 transition mb-1.5" />
                  <span className="text-xs font-semibold text-gray-700 group-hover:text-blue-700">
                    Nhấn để chọn ảnh hoặc kéo thả chứng chỉ vào đây
                  </span>
                  <span className="text-[11px] text-gray-500 mt-0.5">
                    Hỗ trợ PNG, JPG, PDF (Dung lượng tối đa 15MB)
                  </span>
                </>
              )}
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            {scanError ? (
              <div className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700">
                {scanError}
              </div>
            ) : null}

            {/* Presets List */}
            <div className="pt-2">
              <span className="text-xs font-semibold text-slate-500 mb-2 block">
                Hoặc chọn một mẫu có sẵn:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SAMPLE_PRESETS.map((p) => {
                  const Icon = p.icon;
                  const isSelected = selectedPreset === p.type && !selectedFile;
                  return (
                    <button
                      key={p.type}
                      type="button"
                      onClick={() => {
                        setSelectedPreset(p.type);
                        setSelectedFile(null);
                      }}
                      className={`flex items-start gap-2.5 p-3 rounded-xl border text-left transition ${
                        isSelected
                          ? 'border-purple-600 bg-purple-50/80 shadow-xs ring-1 ring-purple-600'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className={`p-2 rounded-lg shrink-0 ${p.color}`}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-slate-500 uppercase">{p.category}</span>
                          {isSelected && <Check className="h-3.5 w-3.5 text-purple-600" />}
                        </div>
                        <h4 className="text-xs font-bold text-slate-900 truncate mt-0.5">{p.title}</h4>
                        <p className="text-[11px] text-slate-500 truncate">{p.issuer}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 2. Action Scan Button */}
          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={handleScan}
              disabled={scanning || (!selectedFile && !selectedPreset)}
              className="inline-flex items-center gap-2 rounded-md bg-blue-700 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 transition"
            >
              {scanning ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  <span>{scanStatus || 'Đang xử lý...'}</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{parseResult ? 'Lấy lại dữ liệu mẫu' : 'Lấy dữ liệu mẫu'}</span>
                </>
              )}
            </button>
          </div>

          {/* 3. AI Result Card */}
          {parseResult && (
            <div ref={resultRef} className="rounded-xl border border-blue-200 bg-blue-50/30 p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-purple-100 pb-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-amber-600" />
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-900">
                    Dữ liệu mẫu, không phải văn bằng của bạn
                  </span>
                </div>
              </div>

              {parseResult.ownerMatched === false && parseResult.ownerMatchWarning ? (
                <div className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                  <span>{parseResult.ownerMatchWarning}</span>
                </div>
              ) : parseResult.ownerMatched === true ? (
                <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs text-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>Chữ trên ảnh có họ tên của bạn: <strong>{parseResult.ownerExpectedName}</strong></span>
                </div>
              ) : null}

              {/* Parsed Fields Grid */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="col-span-2 rounded-xl bg-white p-3 border border-purple-100 shadow-2xs">
                  <span className="text-slate-400 text-[11px] block font-medium">Tên văn bằng / Chứng chỉ:</span>
                  <span className="font-bold text-slate-900 text-sm">{parseResult.certificateName}</span>
                </div>

                <div className="rounded-xl bg-white p-3 border border-slate-100">
                  <span className="text-slate-400 text-[11px] block font-medium">Cơ sở đào tạo / Nơi cấp:</span>
                  <span className="font-semibold text-slate-800">{parseResult.issuer}</span>
                </div>

                <div className="rounded-xl bg-white p-3 border border-slate-100">
                  <span className="text-slate-400 text-[11px] block font-medium">Chuyên ngành đào tạo:</span>
                  <span className="font-semibold text-slate-800">{parseResult.major}</span>
                </div>

                <div className="rounded-xl bg-white p-3 border border-slate-100">
                  <span className="text-slate-400 text-[11px] block font-medium">Số hiệu văn bằng:</span>
                  <span className="font-mono font-bold text-purple-700">{parseResult.certificateNumber}</span>
                </div>

                <div className="rounded-xl bg-white p-3 border border-slate-100">
                  <span className="text-slate-400 text-[11px] block font-medium">Ngày cấp văn bằng:</span>
                  <span className="font-semibold text-slate-800">{parseResult.issueDate}</span>
                </div>

                <div className="col-span-2 rounded-xl bg-purple-50/70 p-3 border border-purple-100 text-[11px]">
                  <span className="font-bold text-purple-900">Gợi ý mục cập nhật lý lịch: </span>
                  <span className="text-purple-700">{parseResult.suggestedFieldToUpdate}</span>
                </div>
              </div>

              {/* Raw AI OCR Highlights */}
              <div className="rounded-xl bg-slate-900 text-slate-300 p-3 text-[11px] font-mono leading-relaxed">
                <span className="text-slate-500 block text-[10px] uppercase font-bold mb-1">
                  {parseResult.hasOcrText ? 'Chữ đọc được trên ảnh (OCR)' : 'Nội dung mẫu'}
                </span>
                {parseResult.rawTextSummary}
              </div>

              {/* Apply Button */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  onClick={handleApply}
                  className="inline-flex items-center gap-2 rounded-xl bg-purple-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-purple-500/20 hover:bg-purple-700 active:scale-95 transition"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Điền dữ liệu mẫu vào form</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

