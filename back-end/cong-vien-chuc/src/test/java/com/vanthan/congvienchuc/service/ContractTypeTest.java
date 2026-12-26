package com.vanthan.congvienchuc.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import com.vanthan.congvienchuc.dto.request.SaveContractRequest;
import com.vanthan.congvienchuc.entity.Contract;
import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.StaffCategory;
import com.vanthan.congvienchuc.exception.BadRequestException;
import com.vanthan.congvienchuc.repository.ContractRepository;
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
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

/** Viên chức chỉ có hợp đồng xác định và không xác định thời hạn (Điều 22 Nghị định 259/2026/NĐ-CP). */
@ExtendWith(MockitoExtension.class)
class ContractTypeTest {

    @Mock private ContractRepository contractRepository;
    @Mock private EmployeeProfileRepository profileRepository;
    @Mock private UnitRepository unitRepository;
    @Mock private EmployeeAccess employeeAccess;
    @Mock private AuditLogService auditLogService;
    @InjectMocks private ContractServiceImpl service;

    private final LocalDate start = LocalDate.of(2026, 9, 1);

    @BeforeEach
    void setUp() {
        lenient().when(profileRepository.findById(1)).thenReturn(Optional.of(EmployeeProfile.builder().employeeId(1).build()));
        lenient().when(contractRepository.save(any())).thenAnswer(call -> call.getArgument(0));
    }

    private SaveContractRequest request(String type, LocalDate end) {
        return SaveContractRequest.builder().employeeId(1).contractNumber("1/HĐ").contractType(type)
                .signDate(start).effectiveDate(start).expirationDate(end).build();
    }

    private void existing(String type) {
        Contract contract = Contract.builder().contractId(5).employeeId(1).contractType(type).effectiveDate(start).build();
        lenient().when(contractRepository.findById(5)).thenReturn(Optional.of(contract));
    }

    @Test
    @DisplayName("Không lập mới hay chuyển hợp đồng khác sang thử việc")
    void probationIsRejected() {
        assertThrows(BadRequestException.class, () -> service.saveContract(request("THU_VIEC", start.plusMonths(6))));
        existing("XAC_DINH_THOI_HAN");
        assertThrows(BadRequestException.class, () -> service.updateContract(5, request("THU_VIEC", start.plusMonths(6))));
        verify(contractRepository, never()).save(any());
    }

    @Test
    @DisplayName("Hợp đồng thử việc cũ vẫn sửa được và chuyển được sang loại đúng")
    void legacyProbationStaysEditable() {
        existing("THU_VIEC");
        assertEquals("Thử việc / tập sự (loại cũ)", service.updateContract(5, request("THU_VIEC", null)).getContractTypeName());
        assertEquals("XAC_DINH_THOI_HAN", service.updateContract(5, request("XAC_DINH_THOI_HAN", start.plusYears(1))).getContractType());
    }

    @Test
    @DisplayName("Không lập hợp đồng làm việc cho công chức, hợp đồng ký từ khi còn là viên chức vẫn sửa được và không báo hết hạn")
    void civilServantHasNoContract() {
        EmployeeProfile official = EmployeeProfile.builder().employeeId(2).staffCategory(StaffCategory.CONG_CHUC).build();
        lenient().when(profileRepository.findById(2)).thenReturn(Optional.of(official));
        SaveContractRequest request = request("XAC_DINH_THOI_HAN", start.plusYears(1));
        request.setEmployeeId(2);
        assertThrows(BadRequestException.class, () -> service.saveContract(request));

        existing("XAC_DINH_THOI_HAN");
        assertThrows(BadRequestException.class, () -> service.updateContract(5, request), "Chuyển hợp đồng của người khác sang công chức");
        verify(contractRepository, never()).save(any());

        Contract old = Contract.builder().contractId(6).employeeId(2).contractType("XAC_DINH_THOI_HAN").status("ACTIVE")
                .effectiveDate(start).expirationDate(LocalDate.now().plusDays(5)).build();
        lenient().when(contractRepository.findById(6)).thenReturn(Optional.of(old));
        assertEquals(start.plusYears(1), service.updateContract(6, request).getExpirationDate());

        lenient().when(profileRepository.findAll()).thenReturn(List.of(official));
        lenient().when(contractRepository.findByEmployeeIdOrderByEffectiveDateDesc(2)).thenReturn(List.of(old));
        assertTrue(service.getExpiringContractWarnings(null, 60).isEmpty());
        official.setStaffCategory(StaffCategory.VIEN_CHUC);
        old.setExpirationDate(LocalDate.now().plusDays(5));
        assertEquals(1, service.getExpiringContractWarnings(null, 60).size());
    }

    @Test
    @DisplayName("Xác định thời hạn phải có ngày hết hạn sau ngày hiệu lực, không xác định thì không lưu ngày hết hạn")
    void expirationFollowsType() {
        assertThrows(BadRequestException.class, () -> service.saveContract(request("XAC_DINH_THOI_HAN", null)));
        assertThrows(BadRequestException.class, () -> service.saveContract(request("XAC_DINH_THOI_HAN", start)));
        assertEquals(start.plusYears(3), service.saveContract(request("XAC_DINH_THOI_HAN", start.plusYears(3))).getExpirationDate());
        assertNull(service.saveContract(request("KHONG_XAC_DINH_THOI_HAN", start.plusYears(3))).getExpirationDate());
    }
}
