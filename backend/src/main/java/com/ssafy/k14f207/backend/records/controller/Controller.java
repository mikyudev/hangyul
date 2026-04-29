package com.ssafy.k14f207.backend.records.controller;

import com.ssafy.k14f207.backend.global.response.ApiResponse;
import com.ssafy.k14f207.backend.records.dto.response.ListResponse;
import com.ssafy.k14f207.backend.records.service.Service;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/records/drafts")
@RequiredArgsConstructor
public class Controller {

    private final Service service;

    @GetMapping
    public ApiResponse<ListResponse> listDrafts() {
        ListResponse response = service.listDrafts();
        return ApiResponse.success("초안 리스트 조회 성공", response);
    }
}




