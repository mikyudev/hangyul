package com.ssafy.k14f207.backend.global.common;

import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

public final class KoreaTime {

    public static final ZoneId ZONE_ID = ZoneId.of("Asia/Seoul");
    private static final DateTimeFormatter OFFSET_FORMATTER = DateTimeFormatter.ISO_OFFSET_DATE_TIME;

    private KoreaTime() {
    }

    public static OffsetDateTime now() {
        return OffsetDateTime.now(ZONE_ID);
    }

    public static OffsetDateTime nextOccurrence(LocalTime time) {
        OffsetDateTime now = now();
        OffsetDateTime candidate = now.toLocalDate()
                .atTime(time)
                .atZone(ZONE_ID)
                .toOffsetDateTime();
        return candidate.isAfter(now) ? candidate : candidate.plusDays(1);
    }

    public static OffsetDateTime toKoreaTime(OffsetDateTime value) {
        if (value == null) {
            return null;
        }
        return value.atZoneSameInstant(ZONE_ID).toOffsetDateTime();
    }

    public static String format(OffsetDateTime value) {
        OffsetDateTime koreaTime = toKoreaTime(value);
        return koreaTime == null ? null : OFFSET_FORMATTER.format(koreaTime);
    }
}
