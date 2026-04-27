import { Moon, Pill, Soup, Thermometer, ClipboardList } from "lucide-react";
import type { PhotoItem, PreviewMetric, ReviewGroup, UploadedFile } from "./types";

export const uploadedFiles: UploadedFile[] = [
  {
    id: "life-3f",
    name: "4월_생활일지_3층.xlsx",
    type: "생활일지",
    size: "2.4MB",
    status: "업로드 완료",
  },
  {
    id: "nurse-2f",
    name: "4월_간호일지_2층.xlsx",
    type: "간호일지",
    size: "1.8MB",
    status: "AI 추출중",
  },
  {
    id: "consult",
    name: "상담일지_어르신_요약.pdf",
    type: "상담일지",
    size: "920KB",
    status: "검토 필요",
  },
];

export const reviewGroups: ReviewGroup[] = [
  {
    id: "common-good",
    type: "common",
    title: "공통 안부 그룹",
    residents: ["김영숙", "이순례", "오춘자", "정복례", "최말순", "한기철", "문정호", "박영수", "장미숙", "윤길자", "하춘식", "송미자"],
    summary: "전반 상태 양호, 식사와 프로그램 참여가 안정적입니다.",
    status: "그룹 전체 적용 가능",
    tone: "green",
  },
  {
    id: "meal-low",
    type: "special",
    title: "식사 저하 그룹",
    residents: ["김옥자", "문정호"],
    summary: "점심 식사량이 평소보다 적어 보호자 안내 문구 확인이 필요합니다.",
    status: "수정 권장",
    tone: "orange",
  },
  {
    id: "medicine",
    type: "special",
    title: "복약 특이 그룹",
    residents: ["박영수"],
    summary: "오후 복약 시간 조정 내용이 있어 민감 정보 표현을 확인해야 합니다.",
    status: "민감 정보 확인",
    tone: "red",
  },
  {
    id: "hospital",
    type: "special",
    title: "병원 방문 그룹",
    residents: ["최말순"],
    summary: "금주 외래 진료 예정이 있어 보호자에게 일정 안내가 필요합니다.",
    status: "개별 확인",
    tone: "blue",
  },
  {
    id: "individual-edit",
    type: "individual",
    title: "개별 수정 필요",
    residents: ["김옥자"],
    summary: "보호자 요청사항과 사진 첨부 여부를 확인해 주세요.",
    status: "편집 필요",
    tone: "orange",
  },
];

export const previewMetrics: PreviewMetric[] = [
  { label: "식사", value: "점심 3/4 섭취", icon: Soup },
  { label: "복약", value: "오후 복약 완료", icon: Pill },
  { label: "수면", value: "7시간 30분", icon: Moon },
  { label: "체온", value: "36.5°C", icon: Thermometer },
  { label: "특이사항", value: "없음", icon: ClipboardList },
];

export const photoItems: PhotoItem[] = [
  { id: "garden", name: "산책_프로그램.jpg", label: "오전 산책" },
  { id: "meal", name: "점심식사.jpg", label: "점심 식사" },
];
