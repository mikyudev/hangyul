export type InquiryCategory = "계정/로그인" | "알림톡 발송" | "기능 문의" | "기타";
export type InquiryStatus = "접수됨" | "답변 완료";

export type Inquiry = {
  id: string;
  category: InquiryCategory;
  title: string;
  body: string;
  createdAt: string;
  status: InquiryStatus;
  response?: {
    body: string;
    answeredAt: string;
  };
};

export const inquiryCategories: InquiryCategory[] = [
  "계정/로그인",
  "알림톡 발송",
  "기능 문의",
  "기타",
];

export const initialInquiries: Inquiry[] = [
  {
    id: "q-001",
    category: "알림톡 발송",
    title: "주말에는 발송 시각을 다르게 설정할 수 있나요?",
    body: "평일은 18시, 주말은 11시에 보내고 싶습니다. 현재는 단일 시각만 설정 가능한 것 같아 확인 부탁드립니다.",
    createdAt: "2026.04.22",
    status: "답변 완료",
    response: {
      body: "현재는 시설 단위 단일 시각만 지원하지만, 5월 중 요일별 시각 분리를 출시할 예정입니다. 출시 시 공지사항으로 안내드리겠습니다.",
      answeredAt: "2026.04.23",
    },
  },
  {
    id: "q-002",
    category: "기능 문의",
    title: "엑셀 업로드 양식에 새 컬럼을 추가해 주세요.",
    body: "복약 시간을 기록하는 컬럼이 필요합니다. 현재 양식에는 복약 여부만 있어 시간 정보가 누락됩니다.",
    createdAt: "2026.04.25",
    status: "접수됨",
  },
];

export const inquiryStatusStyles: Record<InquiryStatus, string> = {
  접수됨: "bg-[#FFF2DA] text-[#9A661F]",
  "답변 완료": "bg-[#E9F1EC] text-[#3F7251]",
};
