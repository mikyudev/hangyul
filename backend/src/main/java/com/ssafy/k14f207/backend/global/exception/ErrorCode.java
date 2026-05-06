package com.ssafy.k14f207.backend.global.exception;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public enum ErrorCode {
    INVALID_REQUEST(400, "잘못된 요청입니다."),
    UNAUTHORIZED(401, "인증 정보가 올바르지 않습니다."),
    INVALID_CREDENTIALS(401, "이메일 또는 비밀번호가 올바르지 않습니다."),
    FORBIDDEN(403, "접근 권한이 없습니다."),
    DRAFT_NOT_FOUND(404, "초안을 찾을 수 없습니다."),
    RESIDENT_NOT_FOUND(404, "어르신 정보를 찾을 수 없습니다."),
    GUARDIAN_NOT_FOUND(404, "보호자 정보를 찾을 수 없습니다."),
    DRAFT_NOT_EDITABLE(409, "초안 상태에서만 수정할 수 있습니다."),
    DRAFT_NOT_APPROVABLE(409, "초안 상태에서만 승인할 수 있습니다."),
    REFINED_RECORD_NOT_APPROVED(409, "승인된 기록만 발송할 수 있습니다."),
    UPLOAD_NOT_FOUND(404, "업로드를 찾을 수 없습니다."),
    NOTIFICATION_NOT_FOUND(404, "발송 건을 찾을 수 없습니다."),
    NOTIF_PROVIDER_ERROR(502, "알림톡 제공자 호출에 실패했습니다."),
    INTERNAL_SERVER_ERROR(500, "서버 내부 오류가 발생했습니다.");

    private final int status;
    private final String message;
}
