import { familyGroups, sortFamilyMembers } from '../data/familyRelations'
import { formatDate, sortPositionRecords } from '../data/positionHistory'
import { formatMonthYear as formatTrainingMonth, sortTrainingRecords } from '../data/trainingHistory'
import { formatMonthYear, sortWorkRecords } from '../data/workHistory'
import StaffRecordSection, { FactList, RecordTable } from './StaffRecordSection'

function period(start, end, format) {
  const from = format(start)
  if (!from) return '—'
  return `${from} – ${format(end) || 'Đến nay'}`
}

function Portrait({ src, name }) {
  return (
    <div className="mx-auto h-[160px] w-[115px] shrink-0 overflow-hidden rounded-md border border-slate-300 bg-slate-50 print:border-slate-400 sm:mx-0">
      {src ? (
        <img
          src={src}
          alt={`Ảnh chân dung của ${name || 'cán bộ'}`}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full flex-col items-center justify-center p-2 text-center text-xs text-slate-400 print:text-slate-500">
          <span className="font-medium">Ảnh 4×6</span>
          <span className="mt-1 text-[10px] text-slate-400">(Đóng dấu giáp lai)</span>
        </div>
      )}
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
    <article className="rounded-xl border border-slate-200 bg-white shadow-[0_8px_30px_rgba(15,23,42,0.06)] print:rounded-none print:border-0 print:shadow-none">
      {/* Header Quốc hiệu & Tiêu ngữ chuẩn thể thức hành chính Mẫu 2C */}
      <header className="border-b border-slate-200 bg-gradient-to-r from-blue-50/70 via-white to-white px-5 py-7 sm:px-8 print:border-b-2 print:border-slate-800 print:bg-white print:p-0">
        <div className="grid gap-4 sm:grid-cols-2 print:grid-cols-2">
          <div className="text-xs leading-5 text-slate-700 print:text-black">
            <p className="font-semibold uppercase">
              {profile.recruitmentAgency || 'BỘ GIÁO DỤC VÀ ĐÀO TẠO'}
            </p>
            <p className="font-bold uppercase text-slate-900 print:text-black">
              {profile.workingUnit || profile.unitName || 'TRƯỜNG ĐẠI HỌC CẦN THƠ'}
            </p>
            <p className="mt-1 text-slate-500 print:text-slate-700">
              Số hiệu CBCCVC:{' '}
              <span className="font-semibold text-slate-800 print:text-black">
                {profile.employeeCode || profile.identityNumber || '....................'}
              </span>
            </p>
          </div>
          <div className="text-right text-xs leading-5 sm:text-right print:text-right">
            <p className="font-bold text-slate-900 uppercase tracking-wide print:text-black">
              CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
            </p>
            <p className="font-semibold text-slate-700 print:text-black underline underline-offset-4">
              Độc lập - Tự do - Hạnh phúc
            </p>
            <p className="mt-1 text-[11px] text-slate-500 italic print:text-slate-600">
              Mẫu 2C-BNV/2008 (Ban hành theo QĐ số 02/2008/QĐ-BNV)
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-col-reverse items-center justify-between gap-6 border-t border-slate-100 pt-6 sm:flex-row sm:items-start print:mt-6 print:border-t print:pt-4">
          <div className="text-center sm:text-left">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 uppercase sm:text-3xl print:text-2xl print:text-black">
              SƠ YẾU LÝ LỊCH CÁN BỘ, CÔNG CHỨC, VIÊN CHỨC
            </h1>
            <p className="mt-3 text-xl font-bold text-brand uppercase print:text-black">
              {profile.fullName || '......................................................'}
            </p>
            <p className="mt-1 text-sm font-medium text-slate-600 print:text-slate-800">
              {profile.currentPosition || 'Chưa cập nhật chức vụ hiện tại'}
            </p>
          </div>
          <Portrait src={portraitSrc} name={profile.fullName} />
        </div>
      </header>

      {/* Nội dung chi tiết các mục theo chuẩn Mẫu 2C */}
      <div className="space-y-8 px-5 py-7 sm:px-8 print:space-y-6 print:p-0 print:pt-6">
        <StaffRecordSection index={1} title="Thông tin cá nhân">
          <div className="space-y-6">
            <div>
              <h3 className="mb-3 text-sm font-semibold text-slate-800 print:text-black">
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
                    value: profile.salaryGrade || profile.salaryCoefficient
                      ? `Bậc ${profile.salaryGrade || '—'}, hệ số ${profile.salaryCoefficient || '—'}`
                      : '',
                  },
                  { label: 'Ngày hưởng lương', value: formatDate(profile.salaryEffectiveDate) },
                  { label: 'Phụ cấp chức vụ', value: profile.positionAllowance },
                  { label: 'Phụ cấp khác', value: profile.otherAllowance },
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
                  { label: '23) Khen thưởng', value: profile.rewards, wide: true },
                  { label: '24) Kỷ luật', value: profile.discipline, wide: true },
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

        <StaffRecordSection index={2} title="Đào tạo, bồi dưỡng về chuyên môn, nghiệp vụ, LLCT, ngoại ngữ, tin học">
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

        <StaffRecordSection index={3} title="Tóm tắt quá trình công tác">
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

        <StaffRecordSection index={4} title="Quan hệ gia đình">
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

        <StaffRecordSection index={5} title="Diễn biến quá trình bổ nhiệm, điều động, luân chuyển chức vụ">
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

        {/* Khung ký tên chuẩn thể thức hành chính Mẫu 2C */}
        <section className="mt-12 break-inside-avoid border-t border-slate-300 pt-8 print:mt-10 print:border-t-2 print:border-slate-800">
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
