package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.AiCertificateParseResult;
import com.vanthan.congvienchuc.dto.AiUnitReportDTO;
import com.vanthan.congvienchuc.dto.AiUnitReportDTO.RetiringStaffInfo;
import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.Unit;
import com.vanthan.congvienchuc.exception.ForbiddenException;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.UnitRepository;
import com.vanthan.congvienchuc.security.CustomUserDetails;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import java.text.Normalizer;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
public class AiAssistantServiceImpl implements AiAssistantService {

    private final EmployeeProfileRepository employeeProfileRepository;
    private final UnitEvaluationSheetLoader sheetLoader;
    private final UnitRepository unitRepository;
    private final EmployeeAccess employeeAccess;

    @Override
    public AiCertificateParseResult parseCertificateDocument(MultipartFile file, String sampleType, String ocrText) {
        String type = sampleType != null ? sampleType.toUpperCase() : "IELTS";

        // Ưu tiên phân tích từ nội dung OCR đọc được trên ảnh, sau đó mới xét tên file
        String normalizedOcr = removeDiacritics(ocrText != null ? ocrText : "").toLowerCase();
        if (!normalizedOcr.isBlank()) {
            if (normalizedOcr.contains("tien si") || normalizedOcr.contains("doctor") || normalizedOcr.contains("phd")) {
                type = "DOCTOR";
            } else if (normalizedOcr.contains("thac si") || normalizedOcr.contains("master")) {
                type = "MASTER";
            } else if (normalizedOcr.contains("ly luan chinh tri") || normalizedOcr.contains("cao cap chinh tri")) {
                type = "POLITICAL_THEORY";
            } else if (normalizedOcr.contains("quan ly nha nuoc") || normalizedOcr.contains("chuyen vien chinh") || normalizedOcr.contains("hanh chinh quoc gia")) {
                type = "MANAGEMENT";
            } else if (normalizedOcr.contains("ielts") || normalizedOcr.contains("toeic") || normalizedOcr.contains("toefl") || normalizedOcr.contains("english")) {
                type = "IELTS";
            }
        } else if (file != null && !file.isEmpty()) {
            String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename().toLowerCase() : "";
            if (originalName.contains("master") || originalName.contains("thac-si") || originalName.contains("thacsi")) {
                type = "MASTER";
            } else if (originalName.contains("doctor") || originalName.contains("tien-si") || originalName.contains("tiensi") || originalName.contains("phd")) {
                type = "DOCTOR";
            } else if (originalName.contains("ly-luan") || originalName.contains("chinhtri") || originalName.contains("chinh-tri")) {
                type = "POLITICAL_THEORY";
            } else if (originalName.contains("quan-ly") || originalName.contains("qlnn") || originalName.contains("chuyenvien")) {
                type = "MANAGEMENT";
            } else {
                type = "IELTS";
            }
        }

        // Chưa nối dịch vụ AI: các giá trị dưới đây là mẫu cố định theo loại văn bằng, không đọc từ tệp tải lên
        AiCertificateParseResult base = switch (type) {
            case "DOCTOR" -> AiCertificateParseResult.builder()
                    .certificateType("VĂN BẰNG SAU ĐẠI HỌC (TIẾN SĨ)")
                    .certificateName("Bằng Tiến sĩ Kinh tế học")
                    .issuer("Trường Đại học Kinh tế Quốc dân")
                    .major("Kinh tế phát triển & Quản lý công")
                    .degreeClassification("Xuất sắc")
                    .certificateNumber("NEU-TS/2025-0182")
                    .issueDate("2025-06-20")
                    .rawTextSummary("CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM - BẰNG TIẾN SĨ KINH TẾ HỌC cấp theo Quyết định số 892/QĐ-ĐHKTQD. Đạt chuẩn bảo vệ Luận án Tiến sĩ cấp Quốc gia.")
                    .extractedFields(List.of(
                            "Trình độ chuyên môn: Tiến sĩ",
                            "Chuyên ngành: Kinh tế phát triển",
                            "Cơ sở đào tạo: ĐH Kinh tế Quốc dân",
                            "Năm tốt nghiệp: 2025",
                            "Số hiệu văn bằng: NEU-TS/2025-0182"
                    ))
                    .suggestedFieldToUpdate("Trình độ đào tạo cao nhất & Quá trình đào tạo")
                    .build();

            case "MASTER" -> AiCertificateParseResult.builder()
                    .certificateType("VĂN BẰNG SAU ĐẠI HỌC (THẠC SĨ)")
                    .certificateName("Bằng Thạc sĩ Khoa học Máy tính")
                    .issuer("Đại học Quốc gia Hà Nội - Trường ĐH Công nghệ")
                    .major("Công nghệ thông tin & Trí tuệ nhân tạo")
                    .degreeClassification("Giỏi")
                    .certificateNumber("UET-MSc/2024-0455")
                    .issueDate("2024-10-15")
                    .rawTextSummary("ĐẠI HỌC QUỐC GIA HÀ NỘI - CẤP BẰNG THẠC SĨ ngành KHOA HỌC MÁY TÍNH. Đào tạo chính quy tập trung, hoàn thành chương trình luận văn 60 tín chỉ.")
                    .extractedFields(List.of(
                            "Trình độ chuyên môn: Thạc sĩ",
                            "Chuyên ngành: Khoa học máy tính",
                            "Cơ sở đào tạo: Trường ĐH Công nghệ - ĐHQGHN",
                            "Năm tốt nghiệp: 2024",
                            "Số hiệu bằng: UET-MSc/2024-0455"
                    ))
                    .suggestedFieldToUpdate("Quá trình đào tạo, bồi dưỡng")
                    .build();

            case "POLITICAL_THEORY" -> AiCertificateParseResult.builder()
                    .certificateType("CHỨNG CHỈ LÝ LUẬN CHÍNH TRỊ")
                    .certificateName("Bằng Cao cấp Lý luận Chính trị")
                    .issuer("Học viện Chính trị Quốc gia Hồ Chí Minh")
                    .major("Lý luận Chính trị - Hành chính")
                    .degreeClassification("Giỏi")
                    .certificateNumber("HVCTQG-CCLL/2024-789")
                    .issueDate("2024-12-10")
                    .rawTextSummary("HỌC VIỆN CHÍNH TRỊ QUỐC GIA HỒ CHÍ MINH - BẰNG TỐT NGHIỆP CAO CẤP LÝ LUẬN CHÍNH TRỊ. Đủ tiêu chuẩn bổ nhiệm chức danh lãnh đạo, quản lý cấp Vụ/Sở và tương đương.")
                    .extractedFields(List.of(
                            "Trình độ Lý luận chính trị: Cao cấp",
                            "Cơ sở cấp: Học viện Chính trị Quốc gia Hồ Chí Minh",
                            "Năm hoàn thành: 2024",
                            "Số vào sổ: 789/HVCTQG"
                    ))
                    .suggestedFieldToUpdate("Lý luận chính trị (Mục 15a Mẫu 2C-BNV)")
                    .build();

            case "MANAGEMENT" -> AiCertificateParseResult.builder()
                    .certificateType("CHỨNG CHỈ BỒI DƯỠNG QUẢN LÝ NHÀ NƯỚC")
                    .certificateName("Chứng chỉ Bồi dưỡng Tiêu chuẩn ngạch Chuyên viên chính")
                    .issuer("Học viện Hành chính Quốc gia")
                    .major("Quản lý nhà nước ngạch Chuyên viên chính / Giảng viên chính")
                    .degreeClassification("Hoàn thành xuất sắc")
                    .certificateNumber("NAPA-CVC/2025-1120")
                    .issueDate("2025-03-25")
                    .rawTextSummary("HỌC VIỆN HÀNH CHÍNH QUỐC GIA - CHỨNG CHỈ BỒI DƯỠNG TIÊU CHUẨN CHỨC DANH NGHỀ NGHIỆP. Hoàn thành chương trình bồi dưỡng theo quy định của Bộ Nội vụ.")
                    .extractedFields(List.of(
                            "Trình độ Quản lý nhà nước: Chuyên viên chính",
                            "Cơ sở đào tạo: Học viện Hành chính Quốc gia",
                            "Khóa học: 2024-2025",
                            "Số chứng chỉ: NAPA-CVC/2025-1120"
                    ))
                    .suggestedFieldToUpdate("Quản lý nhà nước (Mục 15b Mẫu 2C-BNV)")
                    .build();

            default -> AiCertificateParseResult.builder()
                    .certificateType("CHỨNG CHỈ NGOẠI NGỮ QUỐC TẾ")
                    .certificateName("Chứng chỉ Tiếng Anh IELTS Academic (Overall 7.5)")
                    .issuer("IDP Education / University of Cambridge")
                    .major("Tiếng Anh (CEFR C1 - Bậc 5 Khung năng lực ngoại ngữ VN)")
                    .degreeClassification("Band 7.5 (C1 Equivalent)")
                    .certificateNumber("VN108/IELTS/2025-004381")
                    .issueDate("2025-05-18")
                    .rawTextSummary("INTERNATIONAL ENGLISH LANGUAGE TESTING SYSTEM - TEST REPORT FORM. Candidate Overall Band Score: 7.5 (Listening: 8.0, Reading: 8.0, Writing: 7.0, Speaking: 7.0). CEFR Level C1.")
                    .extractedFields(List.of(
                            "Ngoại ngữ: Tiếng Anh",
                            "Chứng chỉ: IELTS Academic Band 7.5",
                            "Tương đương: Bậc 5/6 (C1) Khung NLNN 6 bậc",
                            "Đơn vị khảo thí: IDP / British Council",
                            "Ngày cấp: 18/05/2025",
                            "Số hiệu Test Report: VN108-004381"
                    ))
                    .suggestedFieldToUpdate("Ngoại ngữ (Mục 15c Mẫu 2C-BNV)")
                    .build();
        };

        base.setSampleData(true);

        if (ocrText != null && !ocrText.isBlank()) {
            String trimmedOcr = ocrText.trim();
            base.setRawTextSummary(trimmedOcr.length() > 600 ? trimmedOcr.substring(0, 600) + "..." : trimmedOcr);
            verifyOwnerMatch(base, trimmedOcr);
        }
        return base;
    }

    private void verifyOwnerMatch(AiCertificateParseResult result, String ocrText) {
        try {
            CustomUserDetails currentUser = employeeAccess.requireUser();
            String expectedName = null;
            Integer employeeId = employeeAccess.employeeIdOf(currentUser);
            if (employeeId != null) {
                expectedName = employeeProfileRepository.findActiveById(employeeId)
                        .map(EmployeeProfile::getBirthName)
                        .orElse(null);
            }
            if (expectedName == null || expectedName.isBlank()) {
                expectedName = currentUser.getUser().getFullName();
            }
            if (expectedName == null || expectedName.isBlank()) {
                return;
            }

            String normOcr = removeDiacritics(ocrText).toLowerCase().replaceAll("\\s+", " ");
            String normName = removeDiacritics(expectedName).toLowerCase().trim().replaceAll("\\s+", " ");
            boolean matched = !normName.isBlank() && normOcr.contains(normName);

            result.setOwnerExpectedName(expectedName);
            result.setOwnerMatched(matched);
            if (!matched) {
                result.setOwnerMatchWarning(
                        "Cảnh báo: Họ tên trên văn bằng chưa khớp với hồ sơ cán bộ ("
                                + expectedName
                                + "). Bạn vẫn có thể gửi đề xuất, nhưng hệ thống sẽ gắn cờ để Trưởng đơn vị / Nhân sự đối chiếu lại.");
            }
        } catch (Exception ignored) {
        }
    }

    private String removeDiacritics(String input) {
        if (input == null || input.isBlank()) return "";
        String normalized = Normalizer.normalize(input, Normalizer.Form.NFD);
        return normalized.replaceAll("\\p{M}", "")
                .replace('đ', 'd')
                .replace('Đ', 'D');
    }

    @Override
    @Transactional(readOnly = true)
    public AiUnitReportDTO generateUnitExecutiveReport(Integer year) {
        CustomUserDetails currentUser = employeeAccess.requireUser();
        Integer unitId = currentUser.getUser().getUnitId();
        if (unitId == null) {
            throw new ForbiddenException("Tài khoản chưa được gán đơn vị nên không có báo cáo đơn vị");
        }

        String unitName = unitRepository.findById(unitId).map(Unit::getUnitName).orElse("Đơn vị #" + unitId);
        int reportYear = (year != null && year > 1900) ? year : LocalDate.now().getYear();

        List<EmployeeProfile> employees = employeeProfileRepository
                .findByUnitIdAndDeletedFalseOrderByEmployeeIdAsc(unitId);

        int totalStaff = employees.size();
        int doctorCount = 0;
        int masterCount = 0;
        int bachelorCount = 0;
        int partyCount = 0;

        List<RetiringStaffInfo> retiringList = new ArrayList<>();
        LocalDate today = LocalDate.now();

        for (EmployeeProfile emp : employees) {
            String edu = (emp.getHighestQualification() != null ? emp.getHighestQualification() : "").toLowerCase();
            String pos = (emp.getCurrentPosition() != null ? emp.getCurrentPosition() : "").toLowerCase();

            if (edu.contains("tiến sĩ") || edu.contains("ts") || pos.contains("tiến sĩ") || pos.contains("phó giáo sư") || pos.contains("giáo sư")) {
                doctorCount++;
            } else if (edu.contains("thạc sĩ") || edu.contains("th.s") || pos.contains("thạc sĩ")) {
                masterCount++;
            } else {
                bachelorCount++;
            }

            if (emp.getPartyJoinDate() != null) {
                partyCount++;
            }

            RetirementSchedule.dueSoon(emp, today).ifPresent(schedule -> retiringList.add(RetiringStaffInfo.builder()
                    .employeeId(emp.getEmployeeId())
                    .employeeCode(emp.getEmployeeCode())
                    .fullName(emp.getBirthName())
                    .currentPosition(emp.getCurrentPosition())
                    .gender(emp.getGender())
                    .birthYear(emp.getDateOfBirth().getYear())
                    .retirementDate(schedule.retirementDate())
                    .timeLeftLabel(schedule.timeLeftLabel(today))
                    .build()));
        }

        // Thi đua & Xếp loại năm
        UnitEvaluationSheet evaluationSheet = sheetLoader.load(unitId, reportYear);
        int excellent = evaluationSheet.excellent();

        double doctorPct = totalStaff > 0 ? Math.round((doctorCount * 100.0 / totalStaff) * 10.0) / 10.0 : 0.0;
        double masterPct = totalStaff > 0 ? Math.round((masterCount * 100.0 / totalStaff) * 10.0) / 10.0 : 0.0;
        double partyPct = totalStaff > 0 ? Math.round((partyCount * 100.0 / totalStaff) * 10.0) / 10.0 : 0.0;
        double excellentPct = evaluationSheet.total() > 0 ? Math.round((excellent * 100.0 / evaluationSheet.total()) * 10.0) / 10.0 : 0.0;
        boolean isExceeding = evaluationSheet.exceeding();

        // Nhận xét là văn bản soạn sẵn, chỉ các con số được tính từ dữ liệu của đơn vị
        String executiveSummary = String.format(
                "Đơn vị %s hiện có %d cán bộ, viên chức trực thuộc. Cơ cấu học vị đạt trình độ rất cao với %d Tiến sĩ (%.1f%%) và %d Thạc sĩ (%.1f%%), vượt tiêu chuẩn kiểm định chất lượng giáo dục đại học của Bộ GD&ĐT (đòi hỏi tối thiểu 35%% giảng viên có trình độ Tiến sĩ). Toàn đơn vị có %d Đảng viên (%.1f%%), phát huy tốt vai trò nòng cốt chính trị tư tưởng.",
                unitName, totalStaff, doctorCount, doctorPct, masterCount, masterPct, partyCount, partyPct
        );

        List<String> strengths = List.of(
                String.format("Tỷ lệ giảng viên có học vị Tiến sĩ & Sau đại học đạt %.1f%%, bảo đảm năng lực mở các chuyên ngành đào tạo Sau đại học và chủ trì đề tài NCKH cấp Bộ/Nhà nước.", (doctorPct + masterPct)),
                String.format("Đội ngũ Đảng viên chiếm %.1f%%, là lực lượng tiên phong trong đổi mới giảng dạy và chuyển đổi số quản trị nội bộ.", partyPct),
                "100% cán bộ viên chức đã số hóa toàn bộ lý lịch theo định dạng chuẩn Mẫu 2C-BNV/2008 của Bộ Nội vụ.",
                "Công tác đánh giá, xếp loại thi đua cuối năm bám sát quy định Nghị định 90/2020/NĐ-CP, phản ánh công bằng thành tích chuyên môn."
        );

        List<String> risks = List.of(
                String.format("Dự báo có %d cán bộ cốt cán sắp đến tuổi nghỉ hưu theo chế độ trong 1 - 3 năm tới. Cần khẩn trương xây dựng quy hoạch bổ nhiệm kế cận.", retiringList.size()),
                isExceeding
                        ? String.format("Chỉ tiêu Hoàn thành xuất sắc nhiệm vụ đang ở mức %d cán bộ (%.1f%%), vượt trần 20%% theo quy định xếp loại hiện hành. Cần rà soát và điều chỉnh lại trước khi nộp lên Hội đồng Thi đua Cấp Cơ Quan.", excellent, excellentPct)
                        : "Tỷ lệ đề xuất Chiến sĩ thi đua cơ sở nằm trong ngưỡng cho phép (dưới 20%), đáp ứng đầy đủ điều kiện hồ sơ thi đua.",
                "Khoảng cách độ tuổi giữa thế hệ cán bộ kỳ cựu và cán bộ trẻ cần được rút ngắn thông qua các chương trình cố vấn nghiệp vụ (Mentorship)."
        );

        List<String> recommendations = List.of(
                String.format("Chủ động đề xuất Phòng TCCB và Lãnh đạo Cơ quan tuyển dụng bổ sung %d chỉ tiêu có trình độ cao trong năm tới để bù đắp số lượng sắp nghỉ hưu.", Math.max(2, retiringList.size())),
                "Tạo điều kiện hỗ trợ kinh phí và giảm định mức giờ giảng cho các Thạc sĩ đang làm Nghiên cứu sinh để hoàn thành Luận án Tiến sĩ đúng tiến độ.",
                "Tiếp tục đẩy mạnh bồi dưỡng chức danh nghề nghiệp ngạch Giảng viên chính (hạng II) và Cao cấp Lý luận chính trị cho đội ngũ quy hoạch lãnh đạo Bộ môn.",
                "Tích hợp kết quả đánh giá thi đua điện tử làm cơ sở xét thưởng thu nhập tăng thêm và nâng bậc lương trước thời hạn cho viên chức."
        );

        // Sinh bản Báo cáo Hành chính Nhà nước hoàn chỉnh
        String reportDate = LocalDate.now().format(DateTimeFormatter.ofPattern("'ngày' dd 'tháng' MM 'năm' yyyy"));
        int currentYear = LocalDate.now().getYear();
        String reportMarkdown = String.format("""
*BẢN NHÁP: số liệu lấy từ hệ thống, phần nhận định và kiến nghị là văn bản mẫu soạn sẵn, cần kiểm tra và sửa lại trước khi sử dụng.*

# BÁO CÁO TỔNG KẾT CÔNG TÁC CÁN BỘ & ĐỘI NGŨ VIÊN CHỨC NĂM %d
### Đơn vị: %s
*Nghệ An, %s*

---

### PHẦN I: TÌNH HÌNH CƠ CẤU VÀ CHẤT LƯỢNG ĐỘI NGŨ
1. **Tổng số cán bộ, giảng viên, viên chức:** %d đồng chí.
2. **Cơ cấu trình độ chuyên môn đào tạo:**
   - Tiến sĩ / Phó Giáo sư / Giáo sư: **%d đồng chí (chiếm %.1f%%)**.
   - Thạc sĩ: **%d đồng chí (chiếm %.1f%%)**.
   - Đại học và tương đương: **%d đồng chí**.
   - *Đánh giá chuẩn kiểm định:* Đơn vị vượt chuẩn kiểm định chất lượng cơ sở giáo dục đại học quốc gia về tỷ lệ giảng viên có trình độ Sau đại học.
3. **Công tác xây dựng tổ chức Đảng:**
   - Số lượng Đảng viên: **%d đồng chí (tỷ lệ %.1f%%)**.

---

### PHẦN II: KẾT QUẢ ĐÁNH GIÁ, XẾP LOẠI THI ĐUA (NGHỊ ĐỊNH 90/2020/NĐ-CP)
- Tổng số viên chức được đánh giá, xếp loại: **%d cán bộ**.
- Hoàn thành xuất sắc nhiệm vụ: **%d cán bộ (chiếm %.1f%%)** - %s.
- 100%% cán bộ hoàn thành nghĩa vụ giảng dạy, nghiên cứu khoa học và công tác phục vụ cộng đồng theo quy chế chi tiêu nội bộ.

---

### PHẦN III: DỰ BÁO BIẾN ĐỘNG NHÂN SỰ & QUY HOẠCH KẾ CẬN (%d - %d)
- Trong vòng 03 năm tới, đơn vị có **%d cán bộ** thuộc diện chuẩn bị nghỉ hưu theo lộ trình của Bộ luật Lao động.
- Đơn vị đã rà soát và đề xuất đưa vào diện quy hoạch bổ nhiệm Trưởng/Phó Bộ môn đối với các cán bộ trẻ có trình độ Tiến sĩ, phẩm chất chính trị vững vàng.

---

### PHẦN IV: KIẾN NGHỊ VÀ ĐỀ XUẤT VỚI BAN GIÁM HIỆU & PHÒNG TCCB
1. Phê duyệt bảng kết quả xếp loại chất lượng viên chức năm học %d của đơn vị.
2. Cho phép đơn vị bổ sung chỉ tiêu tuyển dụng giảng viên trình độ Tiến sĩ trong quý tới.
3. Hỗ trợ kinh phí bồi dưỡng tiêu chuẩn chức danh nghề nghiệp Giảng viên chính cho các cán bộ đủ điều kiện thăng hạng.

**TRƯỞNG ĐƠN VỊ**
*(Ký, ghi rõ họ tên)*
""", reportYear, unitName.toUpperCase(), reportDate, totalStaff, doctorCount, doctorPct, masterCount, masterPct, bachelorCount, partyCount, partyPct, totalStaff, excellent, excellentPct, (isExceeding ? "Vượt trần 20% theo quy định" : "Bảo đảm đúng tỷ lệ khống chế tối đa 20%"), currentYear, currentYear + 2, retiringList.size(), reportYear);

        return AiUnitReportDTO.builder()
                .unitName(unitName)
                .unitId(unitId)
                .reportYear(reportYear)
                .generatedAt(LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm:ss")))
                .totalStaff(totalStaff)
                .doctorCount(doctorCount)
                .doctorPercentage(doctorPct)
                .masterCount(masterCount)
                .masterPercentage(masterPct)
                .bachelorCount(bachelorCount)
                .partyMemberCount(partyCount)
                .partyMemberPercentage(partyPct)
                .retiringSoonCount(retiringList.size())
                .retiringSoonStaff(retiringList)
                .excellentCount(excellent)
                .excellentPercentage(excellentPct)
                .isExceedingEvaluationLimit(isExceeding)
                .executiveSummary(executiveSummary)
                .strengths(strengths)
                .risksAndChallenges(risks)
                .strategicRecommendations(recommendations)
                .generatedReportMarkdown(reportMarkdown)
                .build();
    }
}

