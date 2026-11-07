import { familyGroups, sortFamilyMembers } from '../data/familyRelations'
import { formatDate } from '../data/positionHistory'
import { formatMonthYear as formatTrainingMonth, sortTrainingRecords } from '../data/trainingHistory'
import { formatMonthYear, sortWorkRecords } from '../data/workHistory'

function safe(val) {
  if (val === null || val === undefined || val === '') return '................................'
  return String(val)
}

function period(start, end, formatter) {
  const s = formatter(start)
  const e = formatter(end)
  if (!s && !e) return '---'
  return `${s || '---'} đến ${e || 'nay'}`
}

export function exportStaffRecordToWord(data) {
  if (!data || !data.profile) {
    throw new Error('Không có dữ liệu lý lịch để xuất file Word.')
  }

  const profile = data.profile || {}
  const trainings = sortTrainingRecords(data.trainings || [])
  const workHistories = sortWorkRecords(data.workHistories || [])
  const familyRelations = sortFamilyMembers(data.familyRelations || [])
  const foreignLanguages = data.foreignLanguages || []

  const fullName = profile.fullName || profile.birthName || 'CanBo'
  const cleanFileName = `Mau_2C_BNV_2008_${fullName.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '_')}.doc`

  const html = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
<head>
  <meta charset="utf-8">
  <title>Mẫu 2C-BNV/2008 - ${fullName}</title>
  <!--[if gte mso 9]>
  <xml>
    <w:WordDocument>
      <w:View>Print</w:View>
      <w:Zoom>100</w:Zoom>
      <w:DoNotOptimizeForBrowser/>
    </w:WordDocument>
  </xml>
  <![endif]-->
  <style>
    @page Section1 {
      size: 21.0cm 29.7cm;
      margin: 1.5cm 1.5cm 1.5cm 1.5cm;
      mso-header-margin: 1.0cm;
      mso-footer-margin: 1.0cm;
      mso-paper-source: 0;
    }
    div.Section1 {
      page: Section1;
      font-family: 'Times New Roman', Times, serif;
      font-size: 13pt;
      line-height: 1.25;
      color: #000000;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-family: 'Times New Roman', Times, serif;
      font-size: 12pt;
      margin: 6px 0;
    }
    td, th {
      border: 1px solid #000000;
      padding: 4px 6px;
      vertical-align: top;
    }
    .header-table td {
      border: none;
      padding: 2px 4px;
    }
    .text-center { text-align: center; }
    .text-right { text-align: right; }
    .bold { font-weight: bold; }
    .italic { font-style: italic; }
    .underline { text-decoration: underline; }
    .uppercase { text-transform: uppercase; }
    .section-title {
      font-weight: bold;
      font-size: 13pt;
      margin-top: 10px;
      margin-bottom: 4px;
    }
    .field-row {
      margin-bottom: 3px;
    }
  </style>
</head>
<body>
  <div class="Section1">
    <!-- Header Cơ quan & Quốc hiệu -->
    <table class="header-table">
      <tr>
        <td style="width: 50%; text-align: left;">
          <div class="bold uppercase">${safe(profile.recruitmentAgency || 'CƠ QUAN QUẢN LÝ')}</div>
          <div class="bold uppercase">${safe(profile.workingUnit || 'ĐƠN VỊ SỬ DỤNG')}</div>
          <div style="font-size: 11pt; margin-top: 4px;">Số hiệu CBCCVC: <strong>${safe(profile.employeeCode || profile.identityNumber)}</strong></div>
        </td>
        <td style="width: 50%; text-align: center;">
          <div class="bold uppercase" style="font-size: 12pt;">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
          <div class="bold underline" style="font-size: 12pt;">Độc lập - Tự do - Hạnh phúc</div>
          <div class="italic" style="font-size: 10pt; margin-top: 4px;">Mẫu 2C-BNV/2008 (Ban hành theo QĐ số 02/2008/QĐ-BNV)</div>
        </td>
      </tr>
    </table>

    <div style="text-align: center; margin: 16px 0 10px 0;">
      <div class="bold uppercase" style="font-size: 16pt;">SƠ YẾU LÝ LỊCH VIÊN CHỨC</div>
      <div class="bold uppercase" style="font-size: 14pt; margin-top: 4px; color: #1e3a8a;">${safe(profile.fullName)}</div>
      <div class="italic" style="font-size: 11pt;">Chức vụ hiện tại: ${safe(profile.currentPosition)}</div>
    </div>

    <!-- I. BẢN THÂN -->
    <div class="section-title">I. BẢN THÂN</div>
    <div class="field-row">1) Họ và tên khai sinh: <strong>${safe(profile.fullName)}</strong></div>
    <div class="field-row">2) Tên gọi khác: ${safe(profile.otherName)}</div>
    <div class="field-row">3) Ngày, tháng, năm sinh: ${safe(formatDate(profile.dateOfBirth))} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; 4) Giới tính: ${safe(profile.gender)}</div>
    <div class="field-row">5) Nơi sinh: ${safe(profile.birthPlace)}</div>
    <div class="field-row">6) Quê quán: ${safe(profile.hometown)}</div>
    <div class="field-row">7) Dân tộc: ${safe(profile.ethnicity)} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; 8) Tôn giáo: ${safe(profile.religion)}</div>
    <div class="field-row">9) Nơi đăng ký hộ khẩu thường trú: ${safe(profile.permanentAddress)}</div>
    <div class="field-row">10) Nơi ở hiện nay: ${safe(profile.currentAddress)}</div>
    <div class="field-row">11) Số CCCD/CMND: ${safe(profile.identityNumber)} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Ngày cấp: ${safe(formatDate(profile.identityIssueDate))}</div>
    <div class="field-row">12) Số sổ bảo hiểm xã hội: ${safe(profile.socialInsuranceNumber)}</div>

    <!-- II. TUYỂN DỤNG & CHỨC VỤ -->
    <div class="section-title">II. TUYỂN DỤNG VÀ CHỨC VỤ HIỆN TẠI</div>
    <div class="field-row">13) Nghề nghiệp khi được tuyển dụng: ${safe(profile.recruitmentJob)}</div>
    <div class="field-row">14) Ngày tuyển dụng: ${safe(formatDate(profile.recruitmentDate))} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Cơ quan tuyển dụng: ${safe(profile.recruitmentAgency)}</div>
    <div class="field-row">15) Chức vụ (chức danh) hiện tại: ${safe(profile.currentPosition)} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Ngày bổ nhiệm: ${safe(formatDate(profile.appointmentDate))}</div>
    <div class="field-row">16) Công việc chính được giao: ${safe(profile.mainDuty)}</div>
    <div class="field-row">17) Ngạch viên chức: ${safe(profile.civilServiceRank)} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Mã ngạch: ${safe(profile.rankCode)}</div>
    <div class="field-row">18) Trình độ giáo dục phổ thông: ${safe(profile.educationLevel)}</div>
    <div class="field-row">19) Trình độ chuyên môn cao nhất: ${safe(profile.highestQualification)}</div>
    <div class="field-row">20) Lý luận chính trị: ${safe(profile.politicalTheory)} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; 21) Quản lý nhà nước: ${safe(profile.stateManagementLevel)}</div>
    <div class="field-row">22) Ngoại ngữ: ${safe(profile.foreignLanguage || foreignLanguages.map(l => `${l.language} (${l.level})`).join(', '))}</div>
    <div class="field-row">23) Tin học: ${safe(profile.computerSkill)}</div>

    <!-- III. ĐẢNG, ĐOÀN & TỔ CHỨC -->
    <div class="section-title">III. ĐẢNG, ĐOÀN THỂ VÀ QUÂN NGŨ</div>
    <div class="field-row">24) Ngày vào Đảng Cộng sản Việt Nam: ${safe(formatDate(profile.partyJoinDate))} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Ngày chính thức: ${safe(formatDate(profile.officialPartyDate))}</div>
    <div class="field-row">25) Ngày tham gia tổ chức chính trị - xã hội: ${safe(profile.socialOrganizationHistory)}</div>
    <div class="field-row">26) Ngày nhập ngũ: ${safe(formatDate(profile.militaryEnlistDate))} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Ngày xuất ngũ: ${safe(formatDate(profile.militaryDischargeDate))}</div>
    <div class="field-row">Quân hàm cao nhất: ${safe(profile.highestMilitaryRank)}</div>
    <div class="field-row">27) Danh hiệu được phong tặng cao nhất: ${safe(profile.highestHonorTitle)}</div>
    <div class="field-row">28) Khen thưởng: ${safe(profile.rewards)} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; 29) Kỷ luật: ${safe(profile.discipline)}</div>
    <div class="field-row">30) Tình trạng sức khỏe: ${safe(profile.healthStatus)} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Chiều cao: ${safe(profile.heightCm)} cm &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Cân nặng: ${safe(profile.weightKg)} kg &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Nhóm máu: ${safe(profile.bloodType)}</div>
    <div class="field-row">31) Là thương binh hạng: ${safe(profile.warInvalidCategory)} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; 32) Gia đình chính sách: ${safe(profile.policyFamilyStatus)}</div>

    <!-- IV. QUÁ TRÌNH ĐÀO TẠO -->
    <div class="section-title">IV. ĐÀO TẠO, BỒI DƯỠNG VỀ CHUYÊN MÔN, NGHIỆP VỤ, LÝ LUẬN CHÍNH TRỊ</div>
    <table>
      <thead>
        <tr style="background-color: #f2f2f2;">
          <th style="width: 28%; text-align: center;">Tên trường</th>
          <th style="width: 25%; text-align: center;">Chuyên ngành đào tạo</th>
          <th style="width: 17%; text-align: center;">Thời gian đào tạo</th>
          <th style="width: 15%; text-align: center;">Hình thức</th>
          <th style="width: 15%; text-align: center;">Văn bằng, chứng chỉ</th>
        </tr>
      </thead>
      <tbody>
        ${trainings.length === 0 ? `
        <tr><td colspan="5" class="text-center italic">Chưa có thông tin đào tạo bồi dưỡng.</td></tr>
        ` : trainings.map(t => `
        <tr>
          <td>${safe(t.schoolName)}</td>
          <td>${safe(t.major)}</td>
          <td class="text-center">${period(t.startMonth, t.endMonth, formatTrainingMonth)}</td>
          <td class="text-center">${safe(t.trainingForm)}</td>
          <td class="text-center">${safe(t.credential)}</td>
        </tr>
        `).join('')}
      </tbody>
    </table>

    <!-- V. QUÁ TRÌNH CÔNG TÁC -->
    <div class="section-title">V. TÓM TẮT QUÁ TRÌNH CÔNG TÁC</div>
    <table>
      <thead>
        <tr style="background-color: #f2f2f2;">
          <th style="width: 25%; text-align: center;">Từ tháng, năm đến tháng, năm</th>
          <th style="width: 40%; text-align: center;">Chức danh, chức vụ, đơn vị công tác</th>
          <th style="width: 35%; text-align: center;">Mô tả công việc chính</th>
        </tr>
      </thead>
      <tbody>
        ${workHistories.length === 0 ? `
        <tr><td colspan="3" class="text-center italic">Chưa có thông tin quá trình công tác.</td></tr>
        ` : workHistories.map(w => `
        <tr>
          <td class="text-center">${period(w.startMonth, w.endMonth, formatMonthYear)}</td>
          <td><strong>${safe(w.position)}</strong> - ${safe(w.organization)}</td>
          <td>${safe(w.jobDescription || w.notes)}</td>
        </tr>
        `).join('')}
      </tbody>
    </table>

    <!-- VI. QUAN HỆ GIA ĐÌNH -->
    <div class="section-title">VI. QUAN HỆ GIA ĐÌNH</div>
    <table>
      <thead>
        <tr style="background-color: #f2f2f2;">
          <th style="width: 15%; text-align: center;">Mối quan hệ</th>
          <th style="width: 25%; text-align: center;">Họ và tên</th>
          <th style="width: 12%; text-align: center;">Năm sinh</th>
          <th style="width: 48%; text-align: center;">Quê quán, nghề nghiệp, chức danh, đơn vị công tác, nơi ở</th>
        </tr>
      </thead>
      <tbody>
        ${familyRelations.length === 0 ? `
        <tr><td colspan="4" class="text-center italic">Chưa có thông tin quan hệ gia đình.</td></tr>
        ` : familyRelations.map(f => `
        <tr>
          <td class="text-center"><strong>${safe(f.relation)}</strong></td>
          <td>${safe(f.fullName)}</td>
          <td class="text-center">${safe(f.birthYear)}</td>
          <td>${safe(f.workplace ? `${f.occupation || ''} - ${f.workplace}. Nơi ở: ${f.address || ''}` : f.address)}</td>
        </tr>
        `).join('')}
      </tbody>
    </table>

    <!-- Chữ ký & Xác nhận -->
    <table class="header-table" style="margin-top: 30px;">
      <tr>
        <td style="width: 50%; text-align: center; vertical-align: top;">
          <div class="bold uppercase">NGƯỜI KHAI KÝ TÊN</div>
          <div class="italic" style="font-size: 11pt;">(Ký và ghi rõ họ tên)</div>
          <div style="height: 80px;"></div>
          <div class="bold">${safe(profile.fullName)}</div>
        </td>
        <td style="width: 50%; text-align: center; vertical-align: top;">
          <div class="italic" style="font-size: 11pt;">Ngày ..... tháng ..... năm 20....</div>
          <div class="bold uppercase">THỦ TRƯỞNG CƠ QUAN, ĐƠN VỊ QUẢN LÝ</div>
          <div class="italic" style="font-size: 11pt;">(Ký tên, đóng dấu)</div>
          <div style="height: 70px;"></div>
        </td>
      </tr>
    </table>
  </div>
</body>
</html>`;

  const blob = new Blob(['\ufeff' + html], { type: 'application/msword;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = cleanFileName
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
