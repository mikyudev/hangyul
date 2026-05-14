export type NoticeCategory = "공지" | "기능" | "정책" | "팁";

export type Notice = {
  id: string;
  number: number;
  title: string;
  body: string;
  date: string;
  createdAt?: string;
  author?: string;
  category: NoticeCategory;
  pinned?: boolean;
  important?: boolean;
  version?: string;
  hasAttachment?: boolean;
  attachment?: {
    label: string;
    href: string;
  };
};

const serviceGuideNoticeBody = `안녕하세요. 한결입니다.

한결 v0.1.0 Beta 서비스 이용을 시작합니다.

한결은 요양원의 돌봄기록을 AI가 보호자용 문장으로 정리하고,
시설 직원이 검토한 뒤 카카오 알림톡으로 보호자에게 전달하는
케어 커뮤니케이션 서비스입니다.

처음 이용하시는 분들은 아래 사용가이드를 확인한 뒤 순서대로 진행해 주세요.

---

[서비스 이용 순서]

1. 관리자 페이지 접속
2. 관리자 계정 로그인
3. 입소자 및 보호자 정보 등록
4. 돌봄기록 문서 업로드
5. AI 정제 결과 확인 및 내용 수정
6. 승인 후 알림톡 발송
7. 발송 내역에서 전달 결과 확인

---

[이용 전 확인사항]

- 입소자와 보호자 정보가 먼저 등록되어 있어야 합니다.
- 보호자 수신 여부 및 연결 상태를 확인해 주세요.
- 업로드한 문서는 AI가 자동으로 분석하지만, 발송 전 직원 검토가 반드시 필요합니다.
- 보호자에게 전달되는 문구는 실제 기록을 바탕으로 생성되므로, 내용 확인 후 승인해 주세요.
- 발송이 완료된 알림톡은 [발송 내역] 메뉴에서 다시 확인할 수 있습니다.

---

자세한 사용 방법은 첨부된 「한결 서비스 사용 가이드」를 참고해 주세요.

한결은 요양원의 기록을 보호자가 안심할 수 있는 소식으로 전달하기 위해 만들어졌습니다.
직원의 반복 업무는 줄이고, 보호자에게는 더 쉽고 따뜻한 안내가 전달될 수 있도록 계속 개선해 나가겠습니다.

감사합니다.

한결 운영팀`;

export const initialNotices: Notice[] = [
  {
    id: "hangyeol-v0.1.0-beta-guide",
    number: 1,
    title: "[한결 v0.1.0 Beta] 서비스 이용 안내 및 사용가이드",
    body: serviceGuideNoticeBody,
    date: "2026.05.14",
    createdAt: "2026-05-14T00:00:00+09:00",
    author: "한결 운영팀",
    category: "공지",
    pinned: true,
    important: true,
    version: "v0.1.0 Beta",
    hasAttachment: true,
    attachment: {
      label: "한결 서비스 사용 가이드",
      href: "/docs/hangyeol-user-guide.pptx",
    },
  },
];

export const categoryDotColor: Record<NoticeCategory, string> = {
  공지: "bg-[#6B89B5]",
  기능: "bg-[#256FC1]",
  정책: "bg-[#C0934F]",
  팁: "bg-[#6F5FB7]",
};
