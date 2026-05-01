package com.ssafy.k14f207.backend.records.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class CareRecordJsonEditMergeService {

    private final ObjectMapper objectMapper;

    public String mergeObjectPatch(String currentTextJson, String refinedTextPatchJson) {
        ObjectNode current = parseCurrentObject(currentTextJson);
        ObjectNode patch = parsePatchObject(refinedTextPatchJson);
        ObjectNode merged = deepMergeKnownKeys(current.deepCopy(), patch, "");

        try {
            return objectMapper.writeValueAsString(merged);
        } catch (Exception e) {
            throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "초안 JSON 직렬화에 실패했습니다.");
        }
    }

    private ObjectNode parseCurrentObject(String currentTextJson) {
        try {
            JsonNode node = objectMapper.readTree(currentTextJson);
            if (node instanceof ObjectNode objectNode) {
                return objectNode;
            }
            throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "현재 초안 데이터가 JSON 객체 형식이 아닙니다.");
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "현재 초안 JSON 파싱에 실패했습니다.");
        }
    }

    private ObjectNode parsePatchObject(String refinedTextPatchJson) {
        if (refinedTextPatchJson == null || refinedTextPatchJson.isBlank()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "?섏젙 臾멸뎄??鍮꾩뼱 ?덉쓣 ???놁뒿?덈떎.");
        }
        try {
            JsonNode node = objectMapper.readTree(refinedTextPatchJson);
            if (node instanceof ObjectNode objectNode) {
                return objectNode;
            }
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "수정 문구는 JSON 객체 형식이어야 합니다.");
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "수정 문구 JSON 파싱에 실패했습니다.");
        }
    }

    private ObjectNode deepMergeKnownKeys(ObjectNode current, ObjectNode patch, String path) {
        patch.fields().forEachRemaining(entry -> {
            String key = entry.getKey();
            String fullPath = path.isEmpty() ? key : path + "." + key;
            if (!current.has(key)) {
                throw new BusinessException(ErrorCode.INVALID_REQUEST, "?섏젙 ????꾨뱶媛 ?덉뒿?덈떎. path=" + fullPath);
            }

            JsonNode patchValue = entry.getValue();
            JsonNode currentValue = current.get(key);

            if (patchValue.isObject()) {
                if (currentValue == null || !currentValue.isObject()) {
                    throw new BusinessException(ErrorCode.INVALID_REQUEST, "?꾨뱶 援ъ“瑜?蹂寃쏀븷 ???놁뒿?덈떎. path=" + fullPath);
                }
                current.set(key, deepMergeKnownKeys((ObjectNode) currentValue, (ObjectNode) patchValue, fullPath));
            } else {
                if (currentValue != null && currentValue.isObject()) {
                    throw new BusinessException(ErrorCode.INVALID_REQUEST, "?꾨뱶 援ъ“瑜?蹂寃쏀븷 ???놁뒿?덈떎. path=" + fullPath);
                }
                current.set(key, patchValue.deepCopy());
            }
        });
        return current;
    }
}
