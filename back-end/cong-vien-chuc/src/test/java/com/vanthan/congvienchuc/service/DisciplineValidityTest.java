package com.vanthan.congvienchuc.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import com.vanthan.congvienchuc.dto.response.DisciplineAndRewardDTO;
import com.vanthan.congvienchuc.dto.request.SaveDisciplineAndRewardRequest;
import com.vanthan.congvienchuc.entity.DisciplineAndReward;
import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.exception.BadRequestException;
import com.vanthan.congvienchuc.repository.DisciplineAndRewardRepository;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.UnitRepository;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

/** Quyết định kỷ luật có hiệu lực 12 tháng (Nghị định 172/2025/NĐ-CP và Nghị định 234/2026/NĐ-CP). */
@ExtendWith(MockitoExtension.class)
class DisciplineValidityTest {

    @Mock private DisciplineAndRewardRepository repository;
    @Mock private EmployeeProfileRepository profileRepository;
    @Mock private UnitRepository unitRepository;
    @Mock private EmployeeAccess employeeAccess;
    @Mock private AuditLogService auditLogService;
    @InjectMocks private DisciplineAndRewardServiceImpl service;

    private final LocalDate start = LocalDate.of(2026, 3, 1);

    @BeforeEach
    void setUp() {
        lenient().when(profileRepository.findById(1)).thenReturn(Optional.of(EmployeeProfile.builder().employeeId(1).build()));
        lenient().when(repository.save(any())).thenAnswer(call -> call.getArgument(0));
    }

    private SaveDisciplineAndRewardRequest request(String type, String category, LocalDate from, LocalDate to) {
        return SaveDisciplineAndRewardRequest.builder().employeeId(1).recordType(type).category(category).decisionNumber("1/QĐ")
                .decisionDate(from).effectiveDate(from).expirationDate(to).reason("x").build();
    }

    private DisciplineAndReward stored(LocalDate from, LocalDate to) {
        return DisciplineAndReward.builder().recordId(7).employeeId(1).recordType("DISCIPLINE").category("Cách chức")
                .decisionNumber("1/QĐ").decisionDate(from).effectiveDate(from).expirationDate(to).build();
    }

    @ParameterizedTest
    @ValueSource(strings = {"Khiển trách", "Cảnh cáo", "Cách chức", "Buộc thôi việc"})
    @DisplayName("Để trống ngày hết hiệu lực thì tự tính 12 tháng, mọi hình thức như nhau")
    void blankMeansTwelveMonths(String category) {
        assertEquals(LocalDate.of(2027, 3, 1), service.save(request("DISCIPLINE", category, start, null)).getExpirationDate());
    }

    @Test
    @DisplayName("Không nhận quá 12 tháng hay trước ngày hiệu lực, nhận ngày sớm hơn khi có quyết định mới")
    void boundsAreChecked() {
        String message = assertThrows(BadRequestException.class,
                () -> service.save(request("DISCIPLINE", "Cách chức", start, start.plusMonths(24)))).getMessage();
        assertTrue(message.contains("01/03/2026 đến 01/03/2027"), message);
        assertThrows(BadRequestException.class, () -> service.save(request("DISCIPLINE", "Cách chức", start, start.minusDays(1))));
        lenient().when(repository.findById(7)).thenReturn(Optional.of(stored(start, null)));
        assertThrows(BadRequestException.class,
                () -> service.update(7, request("DISCIPLINE", "Cách chức", start, start.plusMonths(12).plusDays(1))));
        verify(repository, never()).save(any());

        assertEquals(start.plusMonths(5), service.update(7, request("DISCIPLINE", "Cách chức", start, start.plusMonths(5))).getExpirationDate());
        assertEquals(LocalDate.of(2029, 2, 28), service.save(request("DISCIPLINE", "Cảnh cáo", LocalDate.of(2028, 2, 29), null)).getExpirationDate());
    }

    @Test
    @DisplayName("Khen thưởng không có ngày hết hiệu lực")
    void rewardHasNoEnd() {
        DisciplineAndRewardDTO dto = service.save(request("REWARD", "Giấy khen", start, start.plusMonths(24)));
        assertNull(dto.getExpirationDate());
        assertFalse(dto.isActiveDiscipline());
    }

    @Test
    @DisplayName("Bản ghi cũ để trống hoặc ghi 24 tháng cũng hết hiệu lực sau 12 tháng")
    void legacyRowsAreCapped() {
        LocalDate today = LocalDate.now();
        LocalDate expired = today.minusMonths(13);
        DisciplineAndReward running = stored(today.minusMonths(11), null);
        List<DisciplineAndReward> rows = List.of(stored(expired, null), stored(expired, expired.plusMonths(24)), running);
        lenient().when(repository.findByEmployeeIdOrderByEffectiveDateDesc(1)).thenReturn(rows);
        lenient().when(repository.findActiveDisciplinesByEmployeeId(eq(1), any())).thenReturn(rows);

        assertEquals(List.of(false, false, true), service.getByEmployeeId(1).stream().map(DisciplineAndRewardDTO::isActiveDiscipline).toList());
        assertEquals(expired.plusMonths(12), service.getByEmployeeId(1).get(1).getExpirationDate());
        assertEquals(1, service.getActiveDisciplines(1).size());
    }
}
