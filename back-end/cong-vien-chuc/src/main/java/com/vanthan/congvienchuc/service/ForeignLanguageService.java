package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.ForeignLanguageDTO;
import com.vanthan.congvienchuc.dto.request.ForeignLanguageRequest;
import java.util.List;

public interface ForeignLanguageService {

    /**
     * Lấy danh sách chứng chỉ ngoại ngữ của cán bộ.
     *
     * @param employeeId mã cán bộ
     * @return danh sách chứng chỉ ngoại ngữ
     */
    List<ForeignLanguageDTO> getByEmployeeId(Integer employeeId);

    /**
     * Thêm mới chứng chỉ ngoại ngữ cho cán bộ.
     *
     * @param employeeId mã cán bộ
     * @param request dữ liệu chứng chỉ ngoại ngữ cần thêm
     * @return thông tin chứng chỉ ngoại ngữ vừa tạo
     */
    ForeignLanguageDTO create(Integer employeeId, ForeignLanguageRequest request);

    /**
     * Cập nhật thông tin chứng chỉ ngoại ngữ theo ID.
     *
     * @param id mã bản ghi chứng chỉ ngoại ngữ
     * @param request dữ liệu cập nhật
     * @return thông tin chứng chỉ ngoại ngữ sau khi cập nhật
     */
    ForeignLanguageDTO update(Integer id, ForeignLanguageRequest request);

    /**
     * Xóa bản ghi chứng chỉ ngoại ngữ theo ID.
     *
     * @param id mã bản ghi chứng chỉ ngoại ngữ
     */
    void delete(Integer id);
}
