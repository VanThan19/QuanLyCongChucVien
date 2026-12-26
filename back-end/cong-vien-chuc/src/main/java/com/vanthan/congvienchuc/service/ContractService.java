package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.ContractDTO;
import com.vanthan.congvienchuc.dto.response.ContractExpiringWarningDTO;
import com.vanthan.congvienchuc.dto.request.SaveContractRequest;
import java.util.List;

public interface ContractService {

    List<ContractDTO> getContractsByEmployeeId(Integer employeeId);

    List<ContractDTO> getAllContracts();

    ContractDTO getContractById(Integer contractId);

    ContractDTO saveContract(SaveContractRequest request);

    ContractDTO updateContract(Integer contractId, SaveContractRequest request);

    void deleteContract(Integer contractId);

    List<ContractExpiringWarningDTO> getExpiringContractWarnings(Integer unitId, Integer daysThreshold);
}
