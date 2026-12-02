"use client";

import { useState, type KeyboardEvent, type FormEvent } from "react";
import { Loader2, Send } from "lucide-react";

interface MessageInputProps {
  onSend: (text: string) => Promise<boolean>;
  disabled?: boolean;
  isSending?: boolean;
  recipientName: string;
}

export function MessageInput({
  onSend,
  disabled = false,
  isSending = false,
  recipientName,
}: MessageInputProps) {
  const [text, setText] = useState("");

  async function submitMessage() {
    const trimmed = text.trim();
    if (!trimmed || disabled || isSending) return;

    const ok = await onSend(trimmed);
    if (ok) {
      setText("");
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void submitMessage();
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void submitMessage();
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="border-t border-slate-200 bg-white px-4 py-3"
    >
      <div className="flex items-end gap-2">
        <textarea
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled || isSending}
          placeholder={`พิมพ์ข้อความตอบกลับถึง ${recipientName}... (กด Enter เพื่อส่ง)`}
          className="max-h-32 min-h-[44px] flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#06C755] focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-100 disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={disabled || isSending || !text.trim()}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#06C755] px-4 text-sm font-semibold text-white shadow-xs transition hover:bg-[#05b34c] disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {isSending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
          <span className="hidden sm:inline">ส่ง</span>
        </button>
      </div>
    </form>
  );
}
