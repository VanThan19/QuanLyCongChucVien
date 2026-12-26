package com.vanthan.congvienchuc.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.vanthan.congvienchuc.dto.response.EmployeeImportResult;
import com.vanthan.congvienchuc.entity.Unit;
import com.vanthan.congvienchuc.exception.BadRequestException;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.UnitRepository;
import jakarta.validation.Validation;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class EmployeeImportTest {

    private static final String HEADER = "Mã cán bộ*;Họ tên*;Mã đơn vị*;Loại*;Ngày sinh;Số CCCD\n";

    @Mock
    private EmployeeProfileService employeeProfileService;
    @Mock
    private EmployeeProfileRepository employeeProfileRepository;
    @Mock
    private UnitRepository unitRepository;

    private EmployeeImportServiceImpl service;

    @BeforeEach
    void setUp() {
        service = new EmployeeImportServiceImpl(employeeProfileService, employeeProfileRepository, unitRepository,
                Validation.buildDefaultValidatorFactory().getValidator());
    }

    private void oneUnit() {
        when(unitRepository.findAll()).thenReturn(List.of(Unit.builder().unitId(1).unitCode("DV01").unitName("Khoa CNTT").build()));
    }

    private EmployeeImportResult run(String body, boolean dryRun) {
        return service.importProfiles("ds.csv", (HEADER + body).getBytes(StandardCharsets.UTF_8), dryRun);
    }

    @Test
    void createsEveryRowWhenAllAreValid() {
        oneUnit();
        EmployeeImportResult result = run("CB1;Nguyễn A;dv01;Viên chức;05/03/1990;001090000001\nCB2;Trần B;DV01;công chức;;\n", false);

        assertEquals(2, result.imported());
        assertEquals(List.of(), result.errors());
    }

    @Test
    void oneBadRowStopsTheWholeFile() {
        oneUnit();
        EmployeeImportResult result = run("CB1;Nguyễn A;DV01;Viên chức;;\nCB1;;DV99;khác;31/02/1990;12\n", false);

        assertEquals(0, result.imported());
        assertEquals(6, result.errors().size());
        verify(employeeProfileService, never()).create(any());
    }

    @Test
    void previewDoesNotCreateAnything() {
        oneUnit();
        assertEquals(0, run("CB1;Nguyễn A;DV01;Viên chức;;\n", true).imported());
        verify(employeeProfileService, never()).create(any());
    }

    @Test
    void readsSharedStringsFromXlsx() throws IOException {
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        try (ZipOutputStream zip = new ZipOutputStream(bytes)) {
            zip.putNextEntry(new ZipEntry("xl/sharedStrings.xml"));
            zip.write("<sst><si><t>Mã cán bộ</t></si><si><r><t>CB</t></r><r><t>9</t></r></si></sst>".getBytes(StandardCharsets.UTF_8));
            zip.putNextEntry(new ZipEntry("xl/worksheets/sheet1.xml"));
            zip.write(("<worksheet><sheetData><row><c r=\"A1\" t=\"s\"><v>0</v></c></row>"
                    + "<row><c r=\"A2\" t=\"s\"><v>1</v></c><c r=\"C2\"><v>32937</v></c></row></sheetData></worksheet>")
                    .getBytes(StandardCharsets.UTF_8));
        }

        assertEquals(List.of(List.of("Mã cán bộ"), List.of("CB9", "", "32937")),
                SheetReader.read("ds.xlsx", bytes.toByteArray()));
    }

    @Test
    void rejectsOtherFileTypes() {
        assertThrows(BadRequestException.class, () -> SheetReader.read("ds.xls", new byte[] {1}));
    }
}
