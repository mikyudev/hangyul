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

export const initialNotices: Notice[] = [];

export const categoryDotColor: Record<NoticeCategory, string> = {
  공지: "bg-[#6B89B5]",
  기능: "bg-[#256FC1]",
  정책: "bg-[#C0934F]",
  팁: "bg-[#6F5FB7]",
};
