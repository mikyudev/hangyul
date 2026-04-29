export type NoticeCategory = "공지" | "기능" | "정책" | "팁";

export type Notice = {
  id: string;
  number: number;
  title: string;
  body: string;
  date: string;
  category: NoticeCategory;
  hasAttachment?: boolean;
};

export const initialNotices: Notice[] = [
  {
    id: "n-001",
    number: 87,
    title: "외래 진료 안내 템플릿(TPL-V) 출시",
    body: "어르신 외래 진료 일정을 보호자에게 알릴 때 사용하는 신규 템플릿이 추가되었습니다. 송신 화면 템플릿 목록에서 바로 사용하실 수 있습니다.",
    date: "2026.04.25",
    category: "기능",
  },
  {
    id: "n-002",
    number: 86,
    title: "5월 첫째 주 시스템 점검 안내",
    body: "2026년 5월 4일(월) 02:00~04:00 동안 정기 시스템 점검이 진행됩니다. 해당 시간에는 발송 예약이 일시 중단되니, 5월 3일 발송분까지 미리 검토를 마쳐 주세요.",
    date: "2026.04.22",
    category: "공지",
  },
  {
    id: "n-003",
    number: 85,
    title: "카카오 알림톡 양식 변경 안내",
    body: "5월 1일부터 카카오 알림톡 정책이 일부 변경되어, 일일 안부 템플릿(TPL-B)의 머리말이 자동으로 갱신됩니다. 별도 작업은 필요하지 않습니다.",
    date: "2026.04.18",
    category: "정책",
  },
  {
    id: "n-004",
    number: 84,
    title: "그룹 필터로 일괄 사진 업로드하기",
    body: "결과 수정 단계에서 같은 프로그램에 참여한 어르신을 필터링한 뒤 한 번에 사진을 첨부하실 수 있습니다. 필터 결과 영역의 \"필터된 N명에게 사진 첨부\" 버튼을 활용해 보세요.",
    date: "2026.04.15",
    category: "팁",
  },
  {
    id: "n-005",
    number: 83,
    title: "보호자 OAuth 연결 가이드 업데이트",
    body: "보호자가 카카오 OAuth 인증을 통해 어르신과 연결되는 흐름이 정리된 가이드가 갱신되었습니다. 입소자 관리 페이지에서 보호자 추가 시 참고해 주세요.",
    date: "2026.04.10",
    category: "기능",
    hasAttachment: true,
  },
];

export const categoryStyles: Record<NoticeCategory, string> = {
  공지: "bg-[#F0F3FA] text-[#4E5866]",
  기능: "bg-[#EEF6FF] text-[#256FC1]",
  정책: "bg-[#FFF2DA] text-[#9A661F]",
  팁: "bg-[#ECEBFF] text-[#554CB8]",
};
