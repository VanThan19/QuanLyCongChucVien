package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.EmployeeImportResult;

public interface EmployeeImportService {

    EmployeeImportResult importProfiles(String fileName, byte[] content, boolean dryRun);
}
