export type ChatSender = "customer" | "staff" | "system";

export type ChatMessage = {
  _id: string;
  conversationId: string;
  sender: ChatSender;
  senderId?: string;
  senderName?: string;
  content?: string;
  images: string[];
  clientId?: string;
  createdAt: string;
  /** Chỉ phía client: tin đang gửi / gửi lỗi. */
  pending?: boolean;
  failed?: boolean;
};

export type Conversation = {
  _id: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  lastMessage?: string;
  lastMessageAt?: string;
  unreadForStaff: number;
  unreadForCustomer: number;
  status: "open" | "closed";
  createdAt?: string;
};

export type MyChat = { conversation: Conversation | null; messages: ChatMessage[]; supportOnline: boolean };

export type ChatEvent = { message?: ChatMessage; conversation?: Conversation };

export type SendMessageInput = { content?: string; images?: string[]; clientId?: string };

export { mergeMessages, newClientId } from "@/lib/message-list";
