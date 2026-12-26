import { familyGroups, sortFamilyMembers } from '@/shared/data/familyRelations'
import { formatDate, sortPositionRecords } from '@/shared/data/positionHistory'
import { formatMonthYear as formatTrainingMonth, sortTrainingRecords } from '@/shared/data/trainingHistory'
import { formatMonthYear, sortWorkRecords } from '@/shared/data/workHistory'
import { decisionText, gradeLabel } from '@/shared/api/staffRecordExtras'
import { ORGANIZATION } from '@/shared/data/organization'
import PortraitImage from '@/shared/components/PortraitImage'
import StaffRecordSection, { FactList, RecordTable } from '@/shared/components/StaffRecordSection'

function period(start, end, format) {
  const from = format(start)
  if (!from) return '—'
  return `${from} – ${format(end) || 'Đến nay'}`
}

function Portrait({ src, name }) {
  return (
    <div className="h-[150px] w-[112px] shrink-0 overflow-hidden border border-gray-700 bg-white p-0.5">
      <PortraitImage
        src={src}
        alt={`Ảnh chân dung của ${name || 'cán bộ'}`}
        className="h-full w-full object-cover"
        fallback={
          <div className="flex h-full flex-col items-center justify-center border border-dashed border-gray-300 p-1.5 text-center text-gray-500">
            <span className="text-xs font-medium">Ảnh 4×6 cm</span>
            <span className="mt-0.5 text-[10px] text-gray-400 leading-tight">(Đóng dấu giáp lai)</span>
          </div>
        }
      />
    </div>
  )
}

export default function StaffRecordDocument({ data = {} }) {
  const profile = data?.profile || {}
  const trainings = Array.isArray(data?.trainings) ? data.trainings : []
  const workHistories = Array.isArray(data?.workHistories) ? data.workHistories : []
  const positionHistories = Array.isArray(data?.positionHistories) ? data.positionHistories : []
  const foreignLanguages = Array.isArray(data?.foreignLanguages) ? data.foreignLanguages : []
  const familyRelations = Array.isArray(data?.familyRelations) ? data.familyRelations : []
  const salaryHistories = Array.isArray(data?.salaryHistories) ? data.salaryHistories : []
  const latestSalary = salaryHistories[0] || null

  const trainingRows = sortTrainingRecords(trainings).map((record) => ({
    key: record.id || Math.random(),
    cells: {
      time: period(record.startMonth, record.endMonth, formatTrainingMonth),
      school: record.schoolName || '—',
      major: record.major || '—',
      form: record.trainingForm || '—',
      credential: record.credential || '—',
    },
  }))

  const workRows = sortWorkRecords(workHistories).map((record) => ({
    key: record.id || Math.random(),
    cells: {
      time: period(record.startMonth, record.endMonth, formatMonthYear),
      position: record.position || '—',
      organization: record.organization || '—',
    },
  }))

  const positionRows = sortPositionRecords(positionHistories).map((record) => ({
    key: record.id || Math.random(),
    cells: {
      position: record.position || '—',
      organization: record.organization || '—',
      time: period(record.fromDate, record.toDate, formatDate),
      decision: record.decisionNumber || '—',
      decisionDate: formatDate(record.decisionDate) || '—',
    },
  }))

  const foreignLanguageText =
    profile.foreignLanguage ||
    (foreignLanguages.length > 0
      ? foreignLanguages.map((item) => `${item.language}${item.level ? ` (${item.level})` : ''}`).join(', ')
      : '')

  const portraitSrc = profile.portrait || profile.portraitPhoto || ''

  return (
    <article className="mx-auto max-w-[920px] border border-gray-300 bg-white print:max-w-none print:border-0 print:shadow-none">
      {/* Header Quốc hiệu & Tiêu ngữ chuẩn thể thức hành chính Mẫu 2C */}
      <header className="border-b border-gray-300 bg-white px-5 pt-3 pb-2.5 sm:px-8 print:border-b-2 print:border-black print:p-0">
        <div className="grid gap-2 sm:grid-cols-2 print:grid-cols-2">
          <div className="text-left text-xs leading-4.5 text-gray-800 print:text-black">
            <p className="font-semibold uppercase">
              {ORGANIZATION.name}
            </p>
            <p className="font-bold uppercase text-gray-900 print:text-black">
              {profile.unitName || profile.workingUnit || '....................'}
            </p>
            <p className="mt-0.5 text-gray-600 print:text-black">
              Số hiệu CBCCVC:{' '}
              <span className="font-semibold text-gray-900 print:text-black">
                {profile.employeeCode || profile.identityNumber || '....................'}
              </span>
            </p>
          </div>
          <div className="text-right text-xs leading-4.5 print:text-right">
            <p className="font-bold uppercase tracking-wide text-gray-900 print:text-black">
              CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
            </p>
            <p className="font-semibold text-gray-800 underline underline-offset-4 print:text-black">
              Độc lập - Tự do - Hạnh phúc
            </p>
            <p className="mt-0.5 text-[11px] italic text-gray-500 print:text-black">
              Mẫu 2C-BNV/2008 (Ban hành theo QĐ số 02/2008/QĐ-BNV)
            </p>
          </div>
        </div>

        {/* Tiêu đề căn giữa + Ảnh 4x6 góc phải trên chuẩn Mẫu 2C */}
        <div className="mt-3 grid grid-cols-1 items-center gap-3 sm:grid-cols-[112px_1fr_112px] print:mt-3 print:grid-cols-[112px_1fr_112px]">
          <div className="hidden sm:block print:block" aria-hidden="true" />
          <div className="text-center">
            <h1 className="text-xl font-extrabold tracking-tight text-gray-950 uppercase sm:text-[22px] print:text-black">
              SƠ YẾU LÝ LỊCH CÁN BỘ, CÔNG CHỨC, VIÊN CHỨC
            </h1>
            <p className="mt-1 text-base font-bold uppercase text-gray-900 print:text-black">
              {profile.fullName || '......................................................'}
            </p>
            <div className="mt-1 flex flex-col items-center gap-0.5 text-xs text-gray-700 print:text-black">
              <p>
                Chức vụ hiện tại: <span className="font-medium text-gray-900">{profile.currentPosition || 'Chưa cập nhật'}</span>
                {' • '}
                Đơn vị công tác: <span className="font-medium text-gray-900">{profile.unitName || profile.workingUnit || 'Chưa cập nhật'}</span>
              </p>
              <p>
                Ngạch CC/VC: <span className="font-medium text-gray-900">{profile.civilServiceRank || 'Chưa xếp ngạch'}</span>
                {' • '}
                Mã ngạch: <span className="font-medium text-gray-900">{profile.rankCode || '—'}</span>
              </p>
            </div>
          </div>
          <div className="flex justify-center sm:justify-end print:justify-end">
            <Portrait src={portraitSrc} name={profile.fullName} />
          </div>
        </div>
      </header>

      {/* Nội dung chi tiết các mục theo chuẩn Mẫu 2C */}
      <div className="space-y-4 px-5 py-3 sm:px-8 print:space-y-4 print:p-0 print:pt-3">
        <StaffRecordSection id="sec-personal" index={1} title="Thông tin cá nhân">
          <div className="space-y-4">
            <div>
              <h3 className="mb-2 text-[13px] font-semibold text-gray-800 print:text-black">
                I. Bản thân
              </h3>
              <FactList
                items={[
                  { label: '1) Họ và tên khai sinh', value: profile.fullName },
                  { label: '2) Tên gọi khác', value: profile.otherName },
                  { label: '3) Ngày, tháng, năm sinh', value: formatDate(profile.dateOfBirth) },
                  { label: '4) Giới tính', value: profile.gender },
                  { label: '5) Nơi sinh', value: profile.birthPlace, wide: true },
                  { label: '6) Quê quán', value: profile.hometown, wide: true },
                  { label: '7) Dân tộc', value: profile.ethnicity },
                  { label: '8) Tôn giáo', value: profile.religion },
                  { label: '9) Nơi đăng ký hộ khẩu thường trú', value: profile.permanentAddress, wide: true },
                  { label: '10) Nơi ở hiện nay', value: profile.currentAddress, wide: true },
                  { label: '11) Số CMND/Thẻ CCCD', value: profile.identityNumber },
                  { label: 'Ngày cấp', value: formatDate(profile.identityIssueDate) },
                  { label: '12) Số sổ bảo hiểm xã hội', value: profile.socialInsuranceNumber, wide: true },
                ]}
              />
            </div>

            <div>
              <h3 className="mb-3 text-sm font-semibold text-slate-800 print:text-black">
                II. Tuyển dụng và chức vụ hiện tại
              </h3>
              <FactList
                items={[
                  { label: '13) Nghề nghiệp khi được tuyển dụng', value: profile.recruitmentJob },
                  { label: '14) Ngày tuyển dụng', value: formatDate(profile.recruitmentDate) },
                  { label: 'Cơ quan tuyển dụng', value: profile.recruitmentAgency, wide: true },
                  { label: '15) Chức vụ (chức danh) hiện tại', value: profile.currentPosition },
                  { label: 'Ngày bổ nhiệm', value: formatDate(profile.appointmentDate) },
                  { label: '16) Công việc chính được giao', value: profile.mainDuty, wide: true },
                  { label: '17) Ngạch công chức (viên chức)', value: profile.civilServiceRank },
                  { label: 'Mã ngạch', value: profile.rankCode },
                  { label: 'Ngày bổ nhiệm ngạch', value: formatDate(profile.rankAppointmentDate) },
                  {
                    label: 'Bậc lương, hệ số',
                    value: latestSalary
                      ? `${gradeLabel(latestSalary.grade) || 'Bậc —'}, hệ số ${latestSalary.coefficient ?? '—'}`
                      : '',
                  },
                  {
                    label: 'Ngày hưởng lương',
                    value: formatDate(latestSalary?.monthYear),
                  },
                  {
                    label: 'Hệ số phụ cấp',
                    value: latestSalary?.allowanceCoefficient ? String(latestSalary.allowanceCoefficient) : '',
                  },
                  { label: 'Số quyết định lương', value: latestSalary?.decisionNumber },
                ]}
              />
            </div>

            <div>
              <h3 className="mb-3 text-sm font-semibold text-slate-800 print:text-black">
                III. Trình độ, Đảng, đoàn thể và khen thưởng - kỷ luật
              </h3>
              <FactList
                items={[
                  { label: '18) Trình độ giáo dục phổ thông', value: profile.generalEducation },
                  { label: 'Trình độ chuyên môn cao nhất', value: profile.highestQualification },
                  { label: 'Lý luận chính trị', value: profile.politicalTheory },
                  { label: 'Quản lý nhà nước', value: profile.stateManagement },
                  { label: 'Ngoại ngữ', value: foreignLanguageText },
                  { label: 'Tin học', value: profile.informationTechnology },
                  { label: '19) Ngày vào Đảng Cộng sản Việt Nam', value: formatDate(profile.partyJoinDate) },
                  { label: 'Ngày chính thức', value: formatDate(profile.partyOfficialDate) },
                  { label: '20) Ngày tham gia tổ chức CT - XH', value: profile.socialOrgJoinDate, wide: true },
                  { label: '21) Ngày nhập ngũ', value: formatDate(profile.enlistmentDate) },
                  { label: 'Ngày xuất ngũ', value: formatDate(profile.dischargeDate) },
                  { label: 'Quân hàm cao nhất', value: profile.highestMilitaryRank },
                  { label: '22) Danh hiệu được phong tặng cao nhất', value: profile.honoraryTitles, wide: true },
                  { label: '23) Khen thưởng', value: decisionText(profile.rewards, data?.rewardDecisions, formatDate), wide: true },
                  { label: '24) Kỷ luật', value: decisionText(profile.discipline, data?.disciplineDecisions, formatDate), wide: true },
                  { label: '25) Tình trạng sức khỏe', value: profile.healthStatus },
                  { label: 'Chiều cao, cân nặng', value: profile.height || profile.weight ? `${profile.height || '—'} cm, ${profile.weight || '—'} kg` : '' },
                  { label: 'Nhóm máu', value: profile.bloodType },
                  { label: '26) Là thương binh hạng', value: profile.warInvalid },
                  { label: 'Con gia đình chính sách', value: profile.policyFamily },
                ]}
              />
            </div>
          </div>
        </StaffRecordSection>

        <StaffRecordSection id="sec-education" index={2} title="Đào tạo, bồi dưỡng về chuyên môn, nghiệp vụ, LLCT, ngoại ngữ, tin học">
          <RecordTable
            emptyLabel="Chưa có thông tin đào tạo, bồi dưỡng."
            columns={[
              { key: 'time', label: 'Thời gian', className: 'whitespace-nowrap w-40' },
              { key: 'school', label: 'Tên trường hoặc cơ sở đào tạo' },
              { key: 'major', label: 'Ngành học hoặc tên lớp học' },
              { key: 'form', label: 'Hình thức', className: 'whitespace-nowrap w-32' },
              { key: 'credential', label: 'Văn bằng, chứng chỉ' },
            ]}
            rows={trainingRows}
          />
        </StaffRecordSection>

        <StaffRecordSection id="sec-work" index={3} title="Tóm tắt quá trình công tác">
          <RecordTable
            emptyLabel="Chưa có thông tin quá trình công tác."
            columns={[
              { key: 'time', label: 'Từ tháng, năm - Đến tháng, năm', className: 'whitespace-nowrap w-48' },
              { key: 'position', label: 'Chức danh, chức vụ, đơn vị công tác (đảng, chính quyền, đoàn thể)', cellClassName: 'font-medium text-slate-900 print:text-black' },
              { key: 'organization', label: 'Cơ quan, đơn vị' },
            ]}
            rows={workRows}
          />
        </StaffRecordSection>

        <StaffRecordSection id="sec-history" index={4} title="Đặc điểm lịch sử bản thân">
          <FactList
            items={[
              {
                label: 'a) Bị bắt, bị tù, làm việc trong chế độ cũ',
                value: profile.personalHistory,
                wide: true,
              },
              {
                label: 'b) Tham gia hoặc có quan hệ với tổ chức chính trị, kinh tế, xã hội ở nước ngoài',
                value: profile.foreignRelationsHistory,
                wide: true,
              },
              {
                label: 'c) Thân nhân ở nước ngoài',
                value: profile.foreignRelativesHistory,
                wide: true,
              },
            ]}
          />
        </StaffRecordSection>

        <StaffRecordSection id="sec-family" index={5} title="Quan hệ gia đình">
          <div className="space-y-6">
            {familyGroups.map((group) => {
              const members = sortFamilyMembers(familyRelations.filter((member) => member.groupId === group.id))
              return (
                <div key={group.id}>
                  <h3 className="mb-1 text-sm font-semibold text-slate-800 print:text-black">{group.title}</h3>
                  <p className="mb-3 text-xs text-slate-500 print:text-slate-600">{group.description}</p>
                  <RecordTable
                    emptyLabel="Chưa có thông tin người thân trong nhóm này."
                    columns={[
                      { key: 'relation', label: 'Mối quan hệ', className: 'whitespace-nowrap w-28' },
                      { key: 'name', label: 'Họ và tên', cellClassName: 'font-medium text-slate-900 print:text-black' },
                      { key: 'year', label: 'Năm sinh', className: 'whitespace-nowrap w-24' },
                      { key: 'details', label: 'Quê quán, nghề nghiệp, chức danh, đơn vị công tác, nơi ở hiện nay' },
                    ]}
                    rows={members.map((member) => ({
                      key: member.id || Math.random(),
                      cells: {
                        relation: member.relation || '—',
                        name: member.fullName || '—',
                        year: member.birthYear || '—',
                        details: member.details || '—',
                      },
                    }))}
                  />
                </div>
              )
            })}
          </div>
        </StaffRecordSection>

        <StaffRecordSection id="sec-salary" index={6} title="Diễn biến quá trình lương">
          <RecordTable
            emptyLabel="Chưa có quyết định lương."
            columns={[
              { key: 'time', label: 'Hưởng từ ngày', className: 'whitespace-nowrap w-32' },
              { key: 'rank', label: 'Ngạch / Mã ngạch' },
              { key: 'grade', label: 'Bậc', className: 'whitespace-nowrap w-24' },
              { key: 'coefficient', label: 'Hệ số', className: 'whitespace-nowrap w-24' },
              { key: 'allowance', label: 'Hệ số phụ cấp', className: 'whitespace-nowrap w-32' },
              { key: 'decision', label: 'Số quyết định', className: 'whitespace-nowrap w-36' },
            ]}
            rows={[...salaryHistories].reverse().map((item) => ({
              key: item.salaryHistoryId,
              cells: {
                time: formatDate(item.monthYear),
                rank: item.rankCode,
                grade: gradeLabel(item.grade),
                coefficient: item.coefficient,
                allowance: item.allowanceCoefficient,
                decision: item.decisionNumber,
              },
            }))}
          />
        </StaffRecordSection>

        <StaffRecordSection id="sec-position" index={7} title="Diễn biến quá trình bổ nhiệm, điều động, luân chuyển chức vụ">
          <RecordTable
            emptyLabel="Chưa có lịch sử chức vụ bổ nhiệm."
            columns={[
              { key: 'position', label: 'Chức danh / Chức vụ bổ nhiệm', cellClassName: 'font-medium text-slate-900 print:text-black' },
              { key: 'organization', label: 'Cơ quan, đơn vị' },
              { key: 'time', label: 'Thời gian đảm nhiệm', className: 'whitespace-nowrap w-44' },
              { key: 'decision', label: 'Số quyết định', className: 'whitespace-nowrap w-36' },
              { key: 'decisionDate', label: 'Ngày quyết định', className: 'whitespace-nowrap w-32' },
            ]}
            rows={positionRows}
          />
        </StaffRecordSection>

        <StaffRecordSection id="sec-assessment" index={8} title="Nhận xét, đánh giá của cơ quan, đơn vị quản lý và sử dụng">
          <p className="min-h-16 text-[13px] whitespace-pre-wrap text-gray-900">{profile.agencyAssessment || '—'}</p>
        </StaffRecordSection>

        {/* Khung ký tên chuẩn thể thức hành chính Mẫu 2C */}
        <section id="sec-signatures" className="mt-12 break-inside-avoid border-t border-slate-300 pt-8 print:mt-10 print:border-t-2 print:border-slate-800">
          <div className="grid grid-cols-2 gap-8 text-center text-sm">
            <div>
              <p className="font-semibold text-slate-900 uppercase print:text-black">
                Người khai
              </p>
              <p className="mt-1 text-xs text-slate-500 italic print:text-slate-600">
                Tôi xin cam đoan những lời khai trên đây là đúng sự thật
              </p>
              <p className="mt-1 text-xs text-slate-400 italic print:text-slate-500">
                (Ký và ghi rõ họ tên)
              </p>
              <div className="h-28 print:h-28" />
              <p className="font-bold text-slate-900 print:text-black">
                {profile.fullName || ''}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500 italic print:text-slate-600">
                ........, ngày ...... tháng ...... năm 20....
              </p>
              <p className="mt-1 font-semibold text-slate-900 uppercase print:text-black">
                Thủ trưởng cơ quan, đơn vị quản lý và sử dụng CBCCVC
              </p>
              <p className="mt-1 text-xs text-slate-400 italic print:text-slate-500">
                (Ký tên, đóng dấu)
              </p>
              <div className="h-28 print:h-28" />
            </div>
          </div>
        </section>
      </div>
    </article>
  )
}
