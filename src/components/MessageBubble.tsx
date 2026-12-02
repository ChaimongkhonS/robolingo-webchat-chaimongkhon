"use client";

import { useState } from "react";
import type { ChatMessage, StickerContent } from "@/types/chat";

interface MessageBubbleProps {
  message: ChatMessage;
}

function parseSticker(content: string): StickerContent | null {
  try {
    const parsed = JSON.parse(content) as Partial<StickerContent>;
    if (parsed.stickerId) {
      return {
        packageId: parsed.packageId ?? "",
        stickerId: parsed.stickerId,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function formatMessageTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("th-TH", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const [imageError, setImageError] = useState(false);

  const isAdmin = message.sender_type === "admin";
  const sticker =
    message.message_type === "sticker" ? parseSticker(message.content) : null;
  const imageUrl =
    message.message_type === "image" && message.line_message_id && !imageError
      ? `/api/line/content/${encodeURIComponent(message.line_message_id)}`
      : null;

  return (
    <div
      className={`flex items-end gap-2 ${
        isAdmin ? "justify-end" : "justify-start"
      }`}
    >
      {isAdmin && (
        <span className="mb-1 shrink-0 text-[11px] text-slate-400">
          {formatMessageTime(message.created_at)}
        </span>
      )}

      {sticker ? (
        <div className="rounded-2xl bg-transparent p-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`https://stickershop.line-scdn.net/stickershop/v1/sticker/${sticker.stickerId}/android/sticker.png`}
            alt="LINE Sticker"
            className="h-28 w-28 object-contain"
          />
        </div>
      ) : imageUrl ? (
        <a
          href={imageUrl}
          target="_blank"
          rel="noopener noreferrer"
          title="คลิกเพื่อดูรูปขนาดเต็ม"
          className="block overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:opacity-95"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt="รูปภาพจาก LINE"
            loading="lazy"
            onError={() => setImageError(true)}
            className="max-h-72 max-w-[260px] object-cover sm:max-w-[320px]"
          />
        </a>
      ) : (
        <div
          className={`max-w-[78%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-xs sm:max-w-[70%] ${
            isAdmin
              ? "rounded-br-sm bg-[#06C755] text-white"
              : "rounded-bl-sm border border-slate-200 bg-white text-slate-800"
          }`}
        >
          {message.content}
        </div>
      )}

      {!isAdmin && (
        <span className="mb-1 shrink-0 text-[11px] text-slate-400">
          {formatMessageTime(message.created_at)}
        </span>
      )}
    </div>
  );
}
