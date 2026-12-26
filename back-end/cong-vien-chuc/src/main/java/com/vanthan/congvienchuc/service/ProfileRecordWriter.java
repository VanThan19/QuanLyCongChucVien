package com.vanthan.congvienchuc.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.vanthan.congvienchuc.dto.request.FamilyRelationRequest;
import com.vanthan.congvienchuc.dto.request.ForeignLanguageRequest;
import com.vanthan.congvienchuc.dto.request.PositionHistoryRequest;
import com.vanthan.congvienchuc.dto.request.TrainingHistoryRequest;
import com.vanthan.congvienchuc.dto.request.WorkHistoryRequest;
import com.vanthan.congvienchuc.entity.FamilyRelation;
import com.vanthan.congvienchuc.entity.FamilyRelationSide;
import com.vanthan.congvienchuc.entity.ForeignLanguage;
import com.vanthan.congvienchuc.entity.PositionHistory;
import com.vanthan.congvienchuc.entity.TrainingHistory;
import com.vanthan.congvienchuc.entity.WorkHistory;
import com.vanthan.congvienchuc.exception.BadRequestException;
import com.vanthan.congvienchuc.repository.FamilyRelationRepository;
import com.vanthan.congvienchuc.repository.ForeignLanguageRepository;
import com.vanthan.congvienchuc.repository.PositionHistoryRepository;
import com.vanthan.congvienchuc.repository.TrainingHistoryRepository;
import com.vanthan.congvienchuc.repository.WorkHistoryRepository;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.Arrays;
import java.util.Optional;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * Thêm một dòng vào các bảng con của hồ sơ (đào tạo, ngoại ngữ, công tác, gia đình, chức vụ)
 * từ dữ liệu có cấu trúc trong yêu cầu bổ sung lý lịch.
 */
@Component
@RequiredArgsConstructor
class ProfileRecordWriter {

    private static final DateTimeFormatter DISPLAY_DATE = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final TrainingHistoryRepository trainingHistoryRepository;
    private final ForeignLanguageRepository foreignLanguageRepository;
    private final WorkHistoryRepository workHistoryRepository;
    private final FamilyRelationRepository familyRelationRepository;
    private final PositionHistoryRepository positionHistoryRepository;
    private final Validator validator;

    enum RecordGroup {
        TRAINING("Quá trình đào tạo"),
        LANGUAGE("Ngoại ngữ"),
        WORK("Quá trình công tác"),
        FAMILY("Quan hệ gia đình"),
        POSITION("Lịch sử chức vụ");

        private final String label;

        RecordGroup(String label) {
            this.label = label;
        }

        static Optional<RecordGroup> find(String name) {
            if (name == null) {
                return Optional.empty();
            }
            return Arrays.stream(values())
                    .filter(group -> group.label.equalsIgnoreCase(name.trim()))
                    .findFirst();
        }
    }

    /** Dòng đã kiểm tra hợp lệ: phần mô tả cho người duyệt đọc và thao tác lưu. */
    record PreparedRecord(String summary, Runnable save) {
    }

    /** Ném BadRequestException nếu dữ liệu thiếu hoặc sai. Chưa ghi gì cho tới khi gọi save. */
    PreparedRecord prepare(Integer employeeId, RecordGroup group, JsonNode data) {
        return switch (group) {
            case TRAINING -> training(employeeId, data);
            case LANGUAGE -> language(employeeId, data);
            case WORK -> work(employeeId, data);
            case FAMILY -> family(employeeId, data);
            case POSITION -> position(employeeId, data);
        };
    }

    private PreparedRecord training(Integer employeeId, JsonNode data) {
        TrainingHistoryRequest request = new TrainingHistoryRequest();
        request.setSchoolName(required(data, "schoolName", "Trường / cơ sở đào tạo"));
        request.setMajor(text(data, "major"));
        request.setTrainingType(text(data, "trainingType"));
        request.setCertificate(required(data, "certificate", "Văn bằng / chứng chỉ"));
        request.setFromDate(date(data, "fromDate", "Từ ngày"));
        request.setToDate(date(data, "toDate", "Đến ngày"));
        request.setNotes(text(data, "notes"));
        validate(request);

        String summary = new Summary()
                .add("Văn bằng / chứng chỉ", request.getCertificate())
                .add("Cơ sở đào tạo", request.getSchoolName())
                .add("Chuyên ngành", request.getMajor())
                .add("Hình thức", request.getTrainingType())
                .add("Từ", request.getFromDate())
                .add("Đến", request.getToDate())
                .add("Ghi chú", request.getNotes())
                .toString();
        return new PreparedRecord(summary, () -> trainingHistoryRepository.save(TrainingHistory.builder()
                .employeeId(employeeId)
                .schoolName(request.getSchoolName())
                .major(request.getMajor())
                .trainingType(request.getTrainingType())
                .certificate(request.getCertificate())
                .fromDate(request.getFromDate())
                .toDate(request.getToDate())
                .notes(request.getNotes())
                .build()));
    }

    private PreparedRecord language(Integer employeeId, JsonNode data) {
        ForeignLanguageRequest request = new ForeignLanguageRequest();
        request.setLanguage(text(data, "language"));
        request.setLevel(text(data, "level"));
        request.setIssuer(text(data, "issuer"));
        request.setYear(year(data, "year", "Năm cấp"));
        validate(request);

        String summary = new Summary()
                .add("Ngoại ngữ", request.getLanguage())
                .add("Trình độ", request.getLevel())
                .add("Nơi cấp", request.getIssuer())
                .add("Năm cấp", request.getYear())
                .toString();
        return new PreparedRecord(summary, () -> foreignLanguageRepository.save(ForeignLanguage.builder()
                .employeeId(employeeId)
                .language(request.getLanguage())
                .level(request.getLevel())
                .issuer(request.getIssuer())
                .year(request.getYear())
                .build()));
    }

    private PreparedRecord work(Integer employeeId, JsonNode data) {
        WorkHistoryRequest request = new WorkHistoryRequest();
        request.setWorkingUnit(required(data, "workingUnit", "Đơn vị công tác"));
        request.setPositionTitle(text(data, "positionTitle"));
        request.setFromDate(requiredDate(data, "fromDate", "Từ ngày"));
        request.setToDate(date(data, "toDate", "Đến ngày"));
        request.setJobDescription(text(data, "jobDescription"));
        validate(request);

        String summary = new Summary()
                .add("Đơn vị công tác", request.getWorkingUnit())
                .add("Chức danh / chức vụ", request.getPositionTitle())
                .add("Từ", request.getFromDate())
                .add("Đến", request.getToDate())
                .add("Công việc", request.getJobDescription())
                .toString();
        return new PreparedRecord(summary, () -> workHistoryRepository.save(WorkHistory.builder()
                .employeeId(employeeId)
                .workingUnit(request.getWorkingUnit())
                .positionTitle(request.getPositionTitle())
                .fromDate(request.getFromDate())
                .toDate(request.getToDate())
                .jobDescription(request.getJobDescription())
                .build()));
    }

    private PreparedRecord family(Integer employeeId, JsonNode data) {
        FamilyRelationRequest request = new FamilyRelationRequest();
        request.setSide(side(data));
        request.setRelationship(required(data, "relationship", "Mối quan hệ"));
        request.setFullName(text(data, "fullName"));
        request.setYearOfBirth(year(data, "yearOfBirth", "Năm sinh"));
        request.setOccupation(text(data, "occupation"));
        request.setWorkplace(text(data, "workplace"));
        request.setAddress(text(data, "address"));
        validate(request);

        String summary = new Summary()
                .add("Bên", request.getSide() == FamilyRelationSide.SPOUSE ? "Vợ/chồng" : "Bản thân")
                .add("Mối quan hệ", request.getRelationship())
                .add("Họ và tên", request.getFullName())
                .add("Năm sinh", request.getYearOfBirth())
                .add("Nghề nghiệp", request.getOccupation())
                .add("Nơi làm việc", request.getWorkplace())
                .add("Địa chỉ", request.getAddress())
                .toString();
        return new PreparedRecord(summary, () -> familyRelationRepository.save(FamilyRelation.builder()
                .employeeId(employeeId)
                .side(request.getSide())
                .relationship(request.getRelationship())
                .fullName(request.getFullName())
                .yearOfBirth(request.getYearOfBirth())
                .occupation(request.getOccupation())
                .workplace(request.getWorkplace())
                .address(request.getAddress())
                .build()));
    }

    private PreparedRecord position(Integer employeeId, JsonNode data) {
        PositionHistoryRequest request = new PositionHistoryRequest();
        request.setPositionTitle(text(data, "positionTitle"));
        request.setUnitName(text(data, "unitName"));
        request.setFromDate(requiredDate(data, "fromDate", "Từ ngày"));
        request.setToDate(date(data, "toDate", "Đến ngày"));
        request.setDecisionNumber(text(data, "decisionNumber"));
        request.setDecisionDate(date(data, "decisionDate", "Ngày quyết định"));
        validate(request);

        String summary = new Summary()
                .add("Chức vụ", request.getPositionTitle())
                .add("Đơn vị", request.getUnitName())
                .add("Từ", request.getFromDate())
                .add("Đến", request.getToDate())
                .add("Số quyết định", request.getDecisionNumber())
                .add("Ngày quyết định", request.getDecisionDate())
                .toString();
        return new PreparedRecord(summary, () -> positionHistoryRepository.save(PositionHistory.builder()
                .employeeId(employeeId)
                .positionTitle(request.getPositionTitle())
                .unitName(request.getUnitName())
                .fromDate(request.getFromDate())
                .toDate(request.getToDate())
                .decisionNumber(request.getDecisionNumber())
                .decisionDate(request.getDecisionDate())
                .build()));
    }

    private <T> void validate(T request) {
        String message = validator.validate(request).stream()
                .map(ConstraintViolation::getMessage)
                .sorted()
                .collect(Collectors.joining(". "));
        if (!message.isEmpty()) {
            throw new BadRequestException(message);
        }
    }

    private FamilyRelationSide side(JsonNode data) {
        String value = text(data, "side");
        if (value == null) {
            return FamilyRelationSide.SELF;
        }
        try {
            return FamilyRelationSide.valueOf(value);
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("Quan hệ gia đình phải thuộc bên bản thân hoặc bên vợ/chồng");
        }
    }

    private String text(JsonNode data, String key) {
        JsonNode node = data.get(key);
        if (node == null || node.isNull()) {
            return null;
        }
        String value = node.asText("").trim();
        return value.isEmpty() ? null : value;
    }

    private String required(JsonNode data, String key, String label) {
        String value = text(data, key);
        if (value == null) {
            throw new BadRequestException(label + " không được để trống");
        }
        return value;
    }

    private LocalDate date(JsonNode data, String key, String label) {
        String value = text(data, key);
        if (value == null) {
            return null;
        }
        try {
            return LocalDate.parse(value);
        } catch (DateTimeParseException ex) {
            throw new BadRequestException(label + " không đúng định dạng ngày");
        }
    }

    private LocalDate requiredDate(JsonNode data, String key, String label) {
        required(data, key, label);
        return date(data, key, label);
    }

    private Integer year(JsonNode data, String key, String label) {
        String value = text(data, key);
        if (value == null) {
            return null;
        }
        try {
            return Integer.valueOf(value);
        } catch (NumberFormatException ex) {
            throw new BadRequestException(label + " phải là số");
        }
    }

    /** Ghép các ô đã nhập thành một dòng cho người duyệt đọc, bỏ qua ô trống. */
    private static final class Summary {

        private final StringBuilder content = new StringBuilder();

        Summary add(String label, Object value) {
            if (value == null) {
                return this;
            }
            if (!content.isEmpty()) {
                content.append("; ");
            }
            content.append(label).append(": ")
                    .append(value instanceof LocalDate date ? date.format(DISPLAY_DATE) : value);
            return this;
        }

        @Override
        public String toString() {
            return content.toString();
        }
    }
}
