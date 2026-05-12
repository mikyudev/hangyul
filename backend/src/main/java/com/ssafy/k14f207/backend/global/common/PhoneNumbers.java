package com.ssafy.k14f207.backend.global.common;

public final class PhoneNumbers {

    private PhoneNumbers() {
    }

    public static String normalizeKorean(String raw) {
        if (raw == null) {
            return null;
        }
        String digits = raw.replaceAll("\\D", "");
        if (digits.isEmpty()) {
            return null;
        }
        if (digits.startsWith("82")) {
            digits = "0" + digits.substring(2);
        }
        return digits;
    }
}
