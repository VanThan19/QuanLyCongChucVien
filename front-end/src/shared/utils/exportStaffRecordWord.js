import { familyGroups, sortFamilyMembers } from '@/shared/data/familyRelations'
import { formatDate, sortPositionRecords } from '@/shared/data/positionHistory'
import { formatMonthYear as formatTrainingMonth, sortTrainingRecords } from '@/shared/data/trainingHistory'
import { formatMonthYear, sortWorkRecords } from '@/shared/data/workHistory'
import { decisionText, gradeLabel } from '@/shared/api/staffRecordExtras'
import { ORGANIZATION } from '@/shared/data/organization'

function safe(val) {
  if (val === null || val === undefined || val === '') return '................................'
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\r?\n/g, '<br/>')
}

function period(start, end, formatter) {
  const s = formatter(start)
  const e = formatter(end)
  if (!s && !e) return '---'
  return `${s || '---'} đến ${e || 'nay'}`
}

const BOUNDARY = 'ccvc-2c-part'
const PORTRAIT_NAME = 'anh-chan-dung'

/** Ảnh đang hiển thị trên bản lý lịch, đã được tải kèm quyền truy cập. Không có thì xuất ô trống. */
async function readPortrait() {
  const image = document.querySelector('img[alt^="Ảnh chân dung của"]')
  if (!image?.src) return null
  try {
    const blob = await (await fetch(image.src)).blob()
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result)
      reader.onerror = reject
      reader.readAsDataURL(blob)
    })
    return { type: blob.type || 'image/jpeg', base64: String(dataUrl).split(',')[1] }
  } catch {
    return null
  }
}

function toBase64(text) {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i])
  return btoa(binary)
}

function wrapLines(base64) {
  return base64.replace(/.{76}/g, '$&\r\n')
}

/** Word không hiển thị ảnh nhúng dạng data URL trong file HTML, nên có ảnh thì đóng gói kiểu MHTML. */
function toMhtml(html, portrait) {
  const part = (type, location, base64) => [
    `--${BOUNDARY}`,
    `Content-Type: ${type}`,
    'Content-Transfer-Encoding: base64',
    `Content-Location: file:///C:/ly-lich/${location}`,
    '',
    wrapLines(base64),
  ].join('\r\n')

  return [
    'MIME-Version: 1.0',
    `Content-Type: multipart/related; boundary="${BOUNDARY}"`,
    '',
    part('text/html; charset="utf-8"', 'ly-lich.htm', toBase64(html)),
    part(portrait.type, PORTRAIT_NAME, portrait.base64),
    `--${BOUNDARY}--`,
    '',
  ].join('\r\n')
}

export async function exportStaffRecordToWord(data) {
  if (!data || !data.profile) {
    throw new Error('Không có dữ liệu lý lịch để xuất file Word.')
  }

  const profile = data.profile || {}
  const trainings = sortTrainingRecords(data.trainings || [])
  const workHistories = sortWorkRecords(data.workHistories || [])
  const familyRelations = data.familyRelations || []
  const positionHistories = sortPositionRecords(data.positionHistories || [])
  const portrait = await readPortrait()
  const foreignLanguages = data.foreignLanguages || []
  const salaryHistories = data.salaryHistories || []
  const latestSalary = salaryHistories[0] || {}

  const fullName = profile.fullName || profile.birthName || 'CanBo'
  const cleanFileName = `Mau_2C_BNV_2008_${fullName.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '_')}.doc`

  const html = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
<head>
  <meta charset="utf-8">
  <title>Mẫu 2C-BNV/2008 - ${safe(fullName)}</title>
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
          <div class="bold uppercase">${safe(ORGANIZATION.name)}</div>
          <div class="bold uppercase">${safe(profile.unitName || profile.workingUnit)}</div>
          <div style="font-size: 11pt; margin-top: 4px;">Số hiệu CBCCVC: <strong>${safe(profile.employeeCode || profile.identityNumber)}</strong></div>
        </td>
        <td style="width: 50%; text-align: center;">
          <div class="bold uppercase" style="font-size: 12pt;">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
          <div class="bold underline" style="font-size: 12pt;">Độc lập - Tự do - Hạnh phúc</div>
          <div class="italic" style="font-size: 10pt; margin-top: 4px;">Mẫu 2C-BNV/2008 (Ban hành theo QĐ số 02/2008/QĐ-BNV)</div>
        </td>
      </tr>
    </table>

    <table class="header-table">
      <tr>
        <td style="width: 3.4cm; border: 1px solid #000; text-align: center; height: 4cm;">
          ${portrait ? `<img src="${PORTRAIT_NAME}" width="113" height="151" alt="Ảnh chân dung" />` : '<div style="font-size: 10pt; padding-top: 1.6cm;">Ảnh 4x6</div>'}
        </td>
        <td>
    <div style="text-align: center; margin: 16px 0 10px 0;">
      <div class="bold uppercase" style="font-size: 16pt;">SƠ YẾU LÝ LỊCH CÁN BỘ, CÔNG CHỨC, VIÊN CHỨC</div>
      <div class="bold uppercase" style="font-size: 14pt; margin-top: 4px; color: #1e3a8a;">${safe(profile.fullName)}</div>
      <div class="italic" style="font-size: 11pt;">Chức vụ hiện tại: ${safe(profile.currentPosition)}</div>
    </div>
        </td>
      </tr>
    </table>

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
    <div class="field-row">17) Ngạch công chức (viên chức): ${safe(profile.civilServiceRank)} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Mã ngạch: ${safe(profile.rankCode)}</div>
    <div class="field-row">Bậc lương: ${safe(gradeLabel(latestSalary.grade))} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Hệ số: ${safe(latestSalary.coefficient)} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Ngày hưởng: ${safe(formatDate(latestSalary.monthYear))} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Hệ số phụ cấp: ${safe(latestSalary.allowanceCoefficient)}</div>
    <div class="field-row">18) Trình độ giáo dục phổ thông: ${safe(profile.educationLevel)}</div>
    <div class="field-row">19) Trình độ chuyên môn cao nhất: ${safe(profile.highestQualification)}</div>
    <div class="field-row">20) Lý luận chính trị: ${safe(profile.politicalTheory)} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; 21) Quản lý nhà nước: ${safe(profile.stateManagementLevel)}</div>
    <div class="field-row">22) Ngoại ngữ: ${safe(profile.foreignLanguage || foreignLanguages.map(l => `${l.language} (${l.level})`).join(', '))}</div>
    <div class="field-row">23) Tin học: ${safe(profile.computerSkill)}</div>

    <!-- III. ĐẢNG, ĐOÀN & TỔ CHỨC -->
    <div class="section-title">III. ĐẢNG, ĐOÀN THỂ VÀ QUÂN NGŨ</div>
    <div class="field-row">24) Ngày vào Đảng Cộng sản Việt Nam: ${safe(formatDate(profile.partyJoinDate))} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Ngày chính thức: ${safe(formatDate(profile.officialPartyDate))}</div>
    <div class="field-row">25) Ngày tham gia tổ chức chính trị - xã hội: ${safe(profile.socialOrganizationHistory)}</div>
    <div class="field-row">26) Ngày nhập ngũ: ${safe(formatDate(profile.militaryEnlistmentDate))} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Ngày xuất ngũ: ${safe(formatDate(profile.militaryDischargeDate))}</div>
    <div class="field-row">Quân hàm cao nhất: ${safe(profile.highestMilitaryRank)}</div>
    <div class="field-row">27) Danh hiệu được phong tặng cao nhất: ${safe(profile.highestHonorTitle)}</div>
    <div class="field-row">28) Khen thưởng: ${safe(decisionText(profile.rewards, data.rewardDecisions, formatDate))}</div>
    <div class="field-row">29) Kỷ luật: ${safe(decisionText(profile.discipline, data.disciplineDecisions, formatDate))}</div>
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

    <!-- VI. LỊCH SỬ BẢN THÂN -->
    <div class="section-title">VI. ĐẶC ĐIỂM LỊCH SỬ BẢN THÂN</div>
    <div class="field-row">a) Bị bắt, bị tù, làm việc trong chế độ cũ: ${safe(profile.personalHistory)}</div>
    <div class="field-row">b) Tham gia hoặc có quan hệ với tổ chức chính trị, kinh tế, xã hội ở nước ngoài: ${safe(profile.foreignRelationsHistory)}</div>
    <div class="field-row">c) Thân nhân ở nước ngoài: ${safe(profile.foreignRelativesHistory)}</div>

    <!-- VII. QUAN HỆ GIA ĐÌNH -->
    <div class="section-title">VII. QUAN HỆ GIA ĐÌNH</div>
    ${familyGroups.map((group) => {
      const members = sortFamilyMembers(familyRelations.filter((member) => member.groupId === group.id))
      return `
    <div class="field-row bold">${safe(group.title)}</div>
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
        ${members.length === 0 ? `
        <tr><td colspan="4" class="text-center italic">Chưa có thông tin quan hệ gia đình.</td></tr>
        ` : members.map(f => `
        <tr>
          <td class="text-center"><strong>${safe(f.relation)}</strong></td>
          <td>${safe(f.fullName)}</td>
          <td class="text-center">${safe(f.birthYear)}</td>
          <td>${safe(f.details)}</td>
        </tr>
        `).join('')}
      </tbody>
    </table>`
    }).join('')}

    <!-- VIII. DIỄN BIẾN LƯƠNG -->
    <div class="section-title">VIII. DIỄN BIẾN QUÁ TRÌNH LƯƠNG</div>
    <table>
      <thead>
        <tr style="background-color: #f2f2f2;">
          <th style="width: 20%; text-align: center;">Hưởng từ ngày</th>
          <th style="width: 20%; text-align: center;">Mã ngạch</th>
          <th style="width: 15%; text-align: center;">Bậc</th>
          <th style="width: 15%; text-align: center;">Hệ số</th>
          <th style="width: 30%; text-align: center;">Số quyết định</th>
        </tr>
      </thead>
      <tbody>
        ${salaryHistories.length === 0 ? `
        <tr><td colspan="5" class="text-center italic">Chưa có quyết định lương.</td></tr>
        ` : [...salaryHistories].reverse().map(item => `
        <tr>
          <td class="text-center">${safe(formatDate(item.monthYear))}</td>
          <td class="text-center">${safe(item.rankCode)}</td>
          <td class="text-center">${safe(gradeLabel(item.grade))}</td>
          <td class="text-center">${safe(item.coefficient)}</td>
          <td class="text-center">${safe(item.decisionNumber)}</td>
        </tr>
        `).join('')}
      </tbody>
    </table>

    <!-- IX. BỔ NHIỆM, ĐIỀU ĐỘNG -->
    <div class="section-title">IX. DIỄN BIẾN QUÁ TRÌNH BỔ NHIỆM, ĐIỀU ĐỘNG, LUÂN CHUYỂN CHỨC VỤ</div>
    <table>
      <thead>
        <tr style="background-color: #f2f2f2;">
          <th style="width: 30%; text-align: center;">Chức danh, chức vụ</th>
          <th style="width: 30%; text-align: center;">Cơ quan, đơn vị</th>
          <th style="width: 22%; text-align: center;">Thời gian đảm nhiệm</th>
          <th style="width: 18%; text-align: center;">Số, ngày quyết định</th>
        </tr>
      </thead>
      <tbody>
        ${positionHistories.length === 0 ? `
        <tr><td colspan="4" class="text-center italic">Chưa có lịch sử chức vụ.</td></tr>
        ` : positionHistories.map(p => `
        <tr>
          <td>${safe(p.position)}</td>
          <td>${safe(p.organization)}</td>
          <td class="text-center">${period(p.fromDate, p.toDate, formatDate)}</td>
          <td class="text-center">${safe(p.decisionNumber)}<br/>${safe(formatDate(p.decisionDate))}</td>
        </tr>
        `).join('')}
      </tbody>
    </table>

    <!-- X. NHẬN XÉT CỦA CƠ QUAN -->
    <div class="section-title">X. NHẬN XÉT, ĐÁNH GIÁ CỦA CƠ QUAN, ĐƠN VỊ QUẢN LÝ VÀ SỬ DỤNG</div>
    <div class="field-row">${safe(profile.agencyAssessment)}</div>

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

  const content = portrait ? toMhtml(html, portrait) : '\ufeff' + html
  const blob = new Blob([content], { type: 'application/msword;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = cleanFileName
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
