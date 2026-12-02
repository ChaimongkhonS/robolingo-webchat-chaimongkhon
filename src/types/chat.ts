export type SenderType = "user" | "admin";

export type MessageType = "text" | "sticker" | "image" | "other";

export interface LineUser {
  id: string;
  display_name: string;
  picture_url: string | null;
  status_message: string | null;
  last_message: string | null;
  last_message_at: string | null;
  unread_count: number;
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  line_user_id: string;
  sender_type: SenderType;
  message_type: MessageType;
  content: string;
  line_message_id: string | null;
  created_at: string;
}

export interface StickerContent {
  packageId: string;
  stickerId: string;
}
