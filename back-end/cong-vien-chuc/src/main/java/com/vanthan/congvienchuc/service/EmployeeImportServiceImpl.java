package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.EmployeeImportResult;
import com.vanthan.congvienchuc.dto.request.EmployeeProfileRequest;
import com.vanthan.congvienchuc.entity.StaffCategory;
import com.vanthan.congvienchuc.entity.Unit;
import com.vanthan.congvienchuc.exception.BadRequestException;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.UnitRepository;
import jakarta.validation.Validator;
import java.math.BigDecimal;
import java.text.Normalizer;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.format.ResolverStyle;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Lập hồ sơ hàng loạt từ bảng tính. Còn một dòng lỗi thì không lập hồ sơ nào. */
@Service
@RequiredArgsConstructor
public class EmployeeImportServiceImpl implements EmployeeImportService {

    static final int MAX_ROWS = 500;
    private static final List<String> REQUIRED = List.of("mã cán bộ", "họ tên", "mã đơn vị", "loại");
    private static final DateTimeFormatter VIETNAMESE_DATE =
            DateTimeFormatter.ofPattern("d/M/uuuu").withResolverStyle(ResolverStyle.STRICT);
    private static final LocalDate EXCEL_EPOCH = LocalDate.of(1899, 12, 30);

    private final EmployeeProfileService employeeProfileService;
    private final EmployeeProfileRepository employeeProfileRepository;
    private final UnitRepository unitRepository;
    private final Validator validator;

    @Override
    @Transactional
    public EmployeeImportResult importProfiles(String fileName, byte[] content, boolean dryRun) {
        List<List<String>> sheet = SheetReader.read(fileName, content);
        if (sheet.isEmpty()) {
            throw new BadRequestException("File không có dữ liệu.");
        }
        Map<String, Integer> columns = columns(sheet.get(0));
        List<String> missing = REQUIRED.stream().filter(name -> !columns.containsKey(name)).toList();
        if (!missing.isEmpty()) {
            throw new BadRequestException("Dòng đầu thiếu cột: " + String.join(", ", missing)
                    + ". Hãy dùng file mẫu.");
        }

        Map<String, Unit> units = new HashMap<>();
        unitRepository.findAll().forEach(unit -> units.put(unit.getUnitCode().toUpperCase(Locale.ROOT), unit));

        List<EmployeeImportResult.RowError> errors = new ArrayList<>();
        List<EmployeeImportResult.Row> preview = new ArrayList<>();
        List<EmployeeProfileRequest> requests = new ArrayList<>();
        Set<String> codes = new HashSet<>();

        for (int index = 1; index < sheet.size(); index++) {
            List<String> row = sheet.get(index);
            if (row.stream().allMatch(String::isBlank)) {
                continue;
            }
            if (requests.size() == MAX_ROWS) {
                throw new BadRequestException("Mỗi lần nhập tối đa " + MAX_ROWS + " hồ sơ.");
            }
            int line = index + 1;
            List<String> problems = new ArrayList<>();

            String unitCode = value(row, columns, "mã đơn vị");
            Unit unit = units.get(unitCode.toUpperCase(Locale.ROOT));
            if (unit == null) {
                problems.add("Mã đơn vị '" + unitCode + "' không tồn tại");
            }
            StaffCategory category = category(value(row, columns, "loại"));
            if (category == null) {
                problems.add("Cột Loại phải là Công chức hoặc Viên chức");
            }

            EmployeeProfileRequest request = EmployeeProfileRequest.builder()
                    .employeeCode(value(row, columns, "mã cán bộ"))
                    .birthName(value(row, columns, "họ tên"))
                    .unitId(unit == null ? null : unit.getUnitId())
                    .staffCategory(category)
                    .dateOfBirth(date(value(row, columns, "ngày sinh"), problems))
                    .gender(optional(value(row, columns, "giới tính")))
                    .identityNumber(optional(identity(value(row, columns, "số cccd"), problems)))
                    .currentPosition(optional(value(row, columns, "chức vụ")))
                    .civilServiceRank(optional(value(row, columns, "ngạch")))
                    .rankCode(optional(value(row, columns, "mã ngạch")))
                    .highestQualification(optional(value(row, columns, "trình độ")))
                    .build();
            validator.validate(request).forEach(violation -> problems.add(violation.getMessage()));

            String code = request.getEmployeeCode();
            if (!code.isBlank()) {
                if (!codes.add(code.toUpperCase(Locale.ROOT))) {
                    problems.add("Mã cán bộ '" + code + "' bị lặp trong file");
                } else if (employeeProfileRepository.findByEmployeeCodeIgnoreCase(code).isPresent()) {
                    problems.add("Mã cán bộ '" + code + "' đã có trong hệ thống");
                }
            }

            problems.forEach(problem -> errors.add(new EmployeeImportResult.RowError(line, problem)));
            preview.add(new EmployeeImportResult.Row(line, code, request.getBirthName(),
                    unit == null ? unitCode : unit.getUnitName()));
            requests.add(request);
        }

        if (requests.isEmpty()) {
            throw new BadRequestException("File chưa có dòng dữ liệu nào.");
        }
        int imported = 0;
        if (!dryRun && errors.isEmpty()) {
            requests.forEach(employeeProfileService::create);
            imported = requests.size();
        }
        return new EmployeeImportResult(requests.size(), imported, errors, preview);
    }

    private static Map<String, Integer> columns(List<String> header) {
        Map<String, Integer> columns = new HashMap<>();
        for (int i = 0; i < header.size(); i++) {
            columns.putIfAbsent(normalize(header.get(i)), i);
        }
        return columns;
    }

    private static String normalize(String text) {
        return Normalizer.normalize(text, Normalizer.Form.NFC).replace("\uFEFF", "").replace("*", "")
                .trim().toLowerCase(Locale.ROOT);
    }

    private static String value(List<String> row, Map<String, Integer> columns, String name) {
        Integer index = columns.get(name);
        return index == null || index >= row.size() ? "" : row.get(index).trim();
    }

    private static String optional(String value) {
        return value.isEmpty() ? null : value;
    }

    private static StaffCategory category(String value) {
        return switch (normalize(value)) {
            case "công chức" -> StaffCategory.CONG_CHUC;
            case "viên chức" -> StaffCategory.VIEN_CHUC;
            default -> null;
        };
    }

    /** Nhận dd/mm/yyyy, yyyy-mm-dd, hoặc số ngày mà Excel lưu cho ô định dạng ngày. */
    private static LocalDate date(String value, List<String> problems) {
        if (value.isEmpty()) {
            return null;
        }
        try {
            if (value.matches("\\d{4,5}(\\.0+)?")) {
                return EXCEL_EPOCH.plusDays(new BigDecimal(value).longValue());
            }
            return value.contains("/") ? LocalDate.parse(value, VIETNAMESE_DATE) : LocalDate.parse(value);
        } catch (DateTimeParseException e) {
            problems.add("Ngày sinh '" + value + "' không đúng dạng ngày/tháng/năm");
            return null;
        }
    }

    /** Ô số trong Excel làm mất số 0 ở đầu và có thể hiện dạng 4.0090001234E10. */
    private static String identity(String value, List<String> problems) {
        if (value.isEmpty()) {
            return value;
        }
        String digits = value.matches("\\d+(\\.\\d+)?E\\d{1,2}") ? new BigDecimal(value).toPlainString() : value;
        if (!digits.matches("\\d{9}|\\d{12}")) {
            problems.add("Số CCCD '" + digits + "' phải có 12 số (hoặc 9 số nếu là CMND). Hãy định dạng cột này là Text.");
        }
        return digits;
    }
}
