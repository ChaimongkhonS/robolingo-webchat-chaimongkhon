"use client";

import { useEffect, useRef } from "react";
import { AlertCircle, ArrowLeft, Loader2, MessageCircle } from "lucide-react";
import type { ChatMessage, LineUser } from "@/types/chat";
import { MessageBubble } from "./MessageBubble";
import { MessageInput } from "./MessageInput";
import { UserAvatar } from "./UserAvatar";

interface ChatWindowProps {
  user: LineUser | null;
  messages: ChatMessage[];
  isLoadingMessages: boolean;
  isSending: boolean;
  errorMessage: string | null;
  onDismissError: () => void;
  onBackMobile: () => void;
  onSendMessage: (text: string) => Promise<boolean>;
}

function formatDateDivider(iso: string): string {
  return new Date(iso).toLocaleDateString("th-TH", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function ChatWindow({
  user,
  messages,
  isLoadingMessages,
  isSending,
  errorMessage,
  onDismissError,
  onBackMobile,
  onSendMessage,
}: ChatWindowProps) {
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, user?.id]);

  if (!user) {
    return (
      <section className="hidden flex-1 flex-col items-center justify-center bg-slate-50 px-6 text-center md:flex">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-[#06C755]">
          <MessageCircle className="h-8 w-8" />
        </div>
        <h2 className="text-lg font-bold text-slate-800">
          เลือกผู้สนทนาทางด้านซ้าย
        </h2>
        <p className="mt-1.5 max-w-sm text-sm text-slate-500">
          คลิกเลือกผู้ใช้ที่ทักเข้ามาจาก LINE OA เพื่อดูประวัติข้อความและตอบกลับได้ทันที
        </p>
      </section>
    );
  }

  return (
    <section className="flex h-full flex-1 flex-col bg-slate-50">
      {/* Chat Header */}
      <header className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 shadow-2xs">
        <button
          type="button"
          onClick={onBackMobile}
          aria-label="กลับไปยังรายชื่อผู้ใช้"
          className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 md:hidden"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <UserAvatar
          name={user.display_name}
          pictureUrl={user.picture_url}
          size="md"
        />

        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-bold text-slate-900">
            {user.display_name}
          </h2>
          <p className="truncate text-xs text-slate-500">
            LINE ID: <span className="font-mono">{user.id}</span>
          </p>
        </div>
      </header>

      {/* Error Alert */}
      {errorMessage && (
        <div className="flex items-center justify-between gap-2 border-b border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={onDismissError}
            className="shrink-0 font-semibold underline hover:text-red-900"
          >
            ปิด
          </button>
        </div>
      )}

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
        {isLoadingMessages ? (
          <div className="flex h-full items-center justify-center text-slate-400">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <p className="text-sm font-medium text-slate-600">
              ยังไม่มีข้อความในห้องแชทนี้
            </p>
            <p className="mt-1 text-xs text-slate-400">
              พิมพ์ข้อความด้านล่างเพื่อส่งไปยัง LINE ของ {user.display_name}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map((msg, index) => {
              const prevMsg = index > 0 ? messages[index - 1] : null;
              const currentDay = new Date(msg.created_at).toDateString();
              const prevDay = prevMsg
                ? new Date(prevMsg.created_at).toDateString()
                : null;
              const showDateDivider = currentDay !== prevDay;

              return (
                <div key={msg.id} className="space-y-3">
                  {showDateDivider && (
                    <div className="my-2 flex justify-center">
                      <span className="rounded-full bg-slate-200/80 px-3 py-1 text-[11px] font-medium text-slate-600">
                        {formatDateDivider(msg.created_at)}
                      </span>
                    </div>
                  )}
                  <MessageBubble message={msg} />
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Input */}
      <MessageInput
        onSend={onSendMessage}
        isSending={isSending}
        recipientName={user.display_name}
      />
    </section>
  );
}
