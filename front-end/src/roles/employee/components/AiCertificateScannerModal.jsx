import { useState } from 'react';
import {
  Sparkles, Upload, FileText, CheckCircle2, AlertCircle,
  X, RefreshCw, Cpu, Award, GraduationCap, ShieldCheck,
  ArrowRight, BookOpen, ExternalLink, Check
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
  const [selectedPreset, setSelectedPreset] = useState('IELTS');
  const [scanning, setScanning] = useState(false);
  const [parseResult, setParseResult] = useState(null);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setSelectedPreset(null);
    }
  };

  const handleScan = async () => {
    setScanning(true);
    setParseResult(null);
    try {
      const data = await parseCertificateWithAi(selectedFile, selectedPreset, token);
      setParseResult(data);
      toast.success('AI đã bóc tách dữ liệu văn bằng thành công với độ chính xác ' + (data.confidenceScore || 99) + '%!');
    } catch (err) {
      toast.error(err?.message || 'Không thể bóc tách văn bằng bằng AI');
    } finally {
      setScanning(false);
    }
  };

  const handleApply = () => {
    if (!parseResult) return;
    if (onApplyParsedData) {
      onApplyParsedData(parseResult);
    }
    toast.success('Đã tự động điền dữ liệu bóc tách vào form đề xuất bổ sung!');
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
                  Trợ Lý AI Scan & Bóc Tách Văn Bằng
                </h3>
                <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2 py-0.5 text-[10px] font-bold text-purple-700 border border-purple-200">
                  <Sparkles className="h-3 w-3" /> AI OCR v2.5
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Tự động nhận diện trường đào tạo, ngày cấp, số hiệu bằng và điền vào hồ sơ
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
              1. Tải lên tệp ảnh/PDF hoặc chọn Mẫu văn bằng để thử nghiệm:
            </label>

            {/* Upload Zone */}
            <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/60 p-5 hover:bg-slate-50 hover:border-purple-300 transition cursor-pointer group">
              <Upload className="h-8 w-8 text-slate-400 group-hover:text-purple-600 transition mb-2" />
              <span className="text-xs font-semibold text-slate-700 group-hover:text-purple-700">
                {selectedFile ? selectedFile.name : 'Nhấn để chọn ảnh hoặc kéo thả chứng chỉ vào đây'}
              </span>
              <span className="text-[11px] text-slate-400 mt-0.5">
                Hỗ trợ PNG, JPG, PDF (Dung lượng tối đa 15MB)
              </span>
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            {/* Presets List */}
            <div className="pt-2">
              <span className="text-xs font-semibold text-slate-500 mb-2 block">
                Hoặc chọn nhanh mẫu chứng chỉ thực tế có sẵn:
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
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-purple-500/25 hover:from-purple-700 hover:to-indigo-700 active:scale-95 disabled:opacity-50 transition"
            >
              {scanning ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <span>Đang quét & Bóc tách dữ liệu AI...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Bắt Đầu Bóc Tách Bằng AI</span>
                </>
              )}
            </button>
          </div>

          {/* 3. AI Result Card */}
          {parseResult && (
            <div className="rounded-2xl border border-purple-200 bg-gradient-to-b from-purple-50/50 to-white p-5 space-y-4 shadow-sm animate-in fade-in duration-300">
              <div className="flex items-center justify-between border-b border-purple-100 pb-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  <span className="text-xs font-bold uppercase tracking-wider text-purple-900">
                    Kết Quả Bóc Tách Thông Minh
                  </span>
                </div>
                <div className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 border border-emerald-200">
                  <span>Độ tin cậy: {parseResult.confidenceScore}%</span>
                </div>
              </div>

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
                <span className="text-slate-500 block text-[10px] uppercase font-bold mb-1">// AI OCR Text Preview</span>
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
                  <span>Áp Dụng Vào Đề Nghị Bổ Sung Lý Lịch</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

