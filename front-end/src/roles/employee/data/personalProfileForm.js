const genderOptions = ['Nam', 'Nữ']
const religionOptions = [
  'Không',
  'Phật giáo',
  'Công giáo',
  'Tin lành',
  'Cao Đài',
  'Hòa Hảo',
  'Hồi giáo',
]
const generalEducationOptions = ['12/12', '9/12', '10/10', '7/10']
const levelOptions = ['Không', 'Sơ cấp', 'Trung cấp', 'Cao cấp', 'Cử nhân', 'Thạc sĩ']
const bloodOptions = ['A', 'B', 'AB', 'O']
const warInvalidOptions = ['Không', '1/4', '2/4', '3/4', '4/4']

export const personalProfileSections = [
  {
    id: 'personal',
    title: 'Thông tin cá nhân',
    fields: [
      { name: 'fullName', label: 'Họ và tên khai sinh', required: true, span: 3 },
      { name: 'otherName', label: 'Tên gọi khác', span: 3 },
      { name: 'dateOfBirth', label: 'Ngày sinh', type: 'date', span: 3 },
      { name: 'gender', label: 'Giới tính', type: 'select', options: genderOptions, span: 3 },
      { name: 'birthPlace', label: 'Nơi sinh', span: 6 },
      { name: 'hometown', label: 'Quê quán', span: 6 },
      { name: 'ethnicity', label: 'Dân tộc', span: 3 },
      { name: 'religion', label: 'Tôn giáo', type: 'select', options: religionOptions, span: 3 },
    ],
  },
  {
    id: 'address',
    title: 'Địa chỉ',
    fields: [
      {
        name: 'permanentAddress',
        label: 'Nơi đăng ký hộ khẩu thường trú',
        type: 'textarea',
        span: 6,
      },
      { name: 'currentAddress', label: 'Nơi ở hiện nay', type: 'textarea', span: 6 },
    ],
  },
  {
    id: 'recruitment',
    title: 'Thông tin tuyển dụng',
    fields: [
      { name: 'recruitmentJob', label: 'Nghề nghiệp khi được tuyển dụng', span: 3 },
      { name: 'recruitmentDate', label: 'Ngày tuyển dụng', type: 'date', span: 3 },
      { name: 'recruitmentAgency', label: 'Cơ quan tuyển dụng', span: 6 },
    ],
  },
  {
    id: 'position',
    title: 'Chức vụ hiện tại',
    fields: [
      { name: 'currentPosition', label: 'Chức vụ (chức danh) hiện tại', span: 3 },
      { name: 'appointmentDate', label: 'Ngày bổ nhiệm', type: 'date', span: 3 },
      { name: 'mainDuty', label: 'Công việc chính được giao', type: 'textarea', span: 6 },
    ],
  },
  {
    id: 'salary',
    title: 'Ngạch công chức, viên chức',
    fields: [
      { name: 'civilServiceRank', label: 'Ngạch công chức (viên chức)', span: 3 },
      { name: 'rankAppointmentDate', label: 'Ngày bổ nhiệm ngạch', type: 'date', span: 3 },
      { name: 'rankCode', label: 'Mã ngạch', span: 3 },
    ],
  },
  {
    id: 'education',
    title: 'Trình độ',
    fields: [
      {
        name: 'generalEducation',
        label: 'Trình độ giáo dục phổ thông',
        type: 'select',
        options: generalEducationOptions,
        span: 3,
      },
      { name: 'highestQualification', label: 'Trình độ chuyên môn cao nhất', span: 3 },
      {
        name: 'politicalTheory',
        label: 'Lý luận chính trị',
        type: 'select',
        options: levelOptions,
        span: 3,
      },
      {
        name: 'stateManagement',
        label: 'Quản lý nhà nước',
        type: 'select',
        options: levelOptions,
        span: 3,
      },
      { name: 'foreignLanguage', label: 'Ngoại ngữ', span: 3 },
      { name: 'informationTechnology', label: 'Tin học', span: 3 },
    ],
  },
  {
    id: 'other',
    title: 'Thông tin khác',
    fields: [
      { name: 'partyJoinDate', label: 'Ngày vào Đảng', type: 'date', span: 3 },
      { name: 'partyOfficialDate', label: 'Ngày chính thức', type: 'date', span: 3 },
      {
        name: 'socialOrgJoinDate',
        label: 'Ngày tham gia tổ chức chính trị - xã hội',
        span: 6,
      },
      { name: 'enlistmentDate', label: 'Ngày nhập ngũ', type: 'date', span: 2 },
      { name: 'dischargeDate', label: 'Ngày xuất ngũ', type: 'date', span: 2 },
      { name: 'highestMilitaryRank', label: 'Quân hàm cao nhất', span: 2 },
      { name: 'honoraryTitles', label: 'Danh hiệu được phong tặng', type: 'textarea', span: 6 },
      { name: 'strengths', label: 'Sở trường công tác', type: 'textarea', span: 6 },
      { name: 'rewards', label: 'Khen thưởng', type: 'textarea', span: 6 },
      { name: 'discipline', label: 'Kỷ luật', type: 'textarea', span: 6 },
      { name: 'healthStatus', label: 'Tình trạng sức khỏe', span: 6 },
      { name: 'height', label: 'Chiều cao', type: 'number', suffix: 'cm', span: 2 },
      { name: 'weight', label: 'Cân nặng', type: 'number', suffix: 'kg', span: 2 },
      { name: 'bloodType', label: 'Nhóm máu', type: 'select', options: bloodOptions, span: 2 },
      {
        name: 'warInvalid',
        label: 'Thương binh',
        type: 'select',
        options: warInvalidOptions,
        span: 3,
      },
      { name: 'policyFamily', label: 'Con gia đình chính sách', span: 3 },
      { name: 'identityNumber', label: 'Số CMND/CCCD', span: 3 },
      { name: 'identityIssueDate', label: 'Ngày cấp', type: 'date', span: 3 },
      { name: 'socialInsuranceNumber', label: 'Số sổ BHXH', span: 6 },
    ],
  },
  {
    id: 'history',
    title: 'Đặc điểm lịch sử bản thân',
    fields: [
      {
        name: 'personalHistory',
        label:
          'a) Bị bắt, bị tù (thời gian, địa điểm, đã khai báo cho ai, vấn đề gì); làm việc trong chế độ cũ (cơ quan, chức vụ, thời gian)',
        type: 'textarea',
        span: 6,
      },
      {
        name: 'foreignRelationsHistory',
        label:
          'b) Tham gia hoặc có quan hệ với tổ chức chính trị, kinh tế, xã hội ở nước ngoài (làm gì, tổ chức nào, trụ sở ở đâu)',
        type: 'textarea',
        span: 6,
      },
      {
        name: 'foreignRelativesHistory',
        label: 'c) Có thân nhân (cha, mẹ, vợ, chồng, con, anh chị em ruột) ở nước ngoài (làm gì, địa chỉ)',
        type: 'textarea',
        span: 6,
      },
    ],
  },
]
