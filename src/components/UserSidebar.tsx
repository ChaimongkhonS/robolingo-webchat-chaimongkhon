"use client";

import { ExternalLink, MessageSquare, RefreshCw, Search } from "lucide-react";
import type { LineUser } from "@/types/chat";
import { UserAvatar } from "./UserAvatar";

interface UserSidebarProps {
  users: LineUser[];
  selectedUserId: string | null;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSelectUser: (userId: string) => void;
  onRefresh: () => void;
  isLoading: boolean;
  realtimeConnected: boolean;
  lineOaUrl?: string;
}

function formatSidebarTime(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  const now = new Date();

  const isSameDay =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  if (isSameDay) {
    return date.toLocaleTimeString("th-TH", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return date.toLocaleDateString("th-TH", {
    day: "numeric",
    month: "short",
  });
}

export function UserSidebar({
  users,
  selectedUserId,
  searchQuery,
  onSearchChange,
  onSelectUser,
  onRefresh,
  isLoading,
  realtimeConnected,
  lineOaUrl,
}: UserSidebarProps) {
  const filteredUsers = users.filter((u) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      u.display_name.toLowerCase().includes(q) ||
      u.id.toLowerCase().includes(q) ||
      (u.last_message ?? "").toLowerCase().includes(q)
    );
  });

  return (
    <aside className="flex h-full w-full flex-col border-r border-slate-200 bg-white md:w-80 lg:w-96">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#06C755] text-white shadow-sm">
            <MessageSquare className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-slate-900">
              LINE OA Webchat
            </h1>
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <span
                className={`h-2 w-2 rounded-full ${
                  realtimeConnected ? "bg-emerald-500" : "bg-amber-400"
                }`}
              />
              <span>
                {realtimeConnected ? "Realtime เชื่อมต่อแล้ว" : "ซิงก์อัตโนมัติ"}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {lineOaUrl && (
            <a
              href={lineOaUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="เปิด LINE OA"
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700 transition hover:bg-emerald-100"
            >
              <span>LINE OA</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            title="รีเฟรชรายชื่อแชท"
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
            />
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="border-b border-slate-100 p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="ค้นหาชื่อผู้ใช้หรือข้อความ..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#06C755] focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-100"
          />
        </div>
      </div>

      {/* User List */}
      <div className="flex-1 overflow-y-auto">
        {isLoading && users.length === 0 ? (
          <div className="space-y-3 p-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex animate-pulse items-center gap-3">
                <div className="h-11 w-11 rounded-full bg-slate-200" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-2/3 rounded bg-slate-200" />
                  <div className="h-3 w-4/5 rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <MessageSquare className="h-6 w-6" />
            </div>
            <p className="text-sm font-medium text-slate-700">
              {searchQuery ? "ไม่พบผู้ใช้ที่ค้นหา" : "ยังไม่มีข้อความจาก LINE OA"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {searchQuery
                ? "ลองค้นหาด้วยคำอื่น"
                : "เมื่อมีผู้ใช้ทักเข้ามาใน LINE OA รายชื่อจะปรากฏที่นี่อัตโนมัติ"}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {filteredUsers.map((user) => {
              const isSelected = user.id === selectedUserId;
              return (
                <li key={user.id}>
                  <button
                    type="button"
                    onClick={() => onSelectUser(user.id)}
                    className={`flex w-full items-center gap-3 px-4 py-3 text-left transition ${
                      isSelected
                        ? "bg-emerald-50/90"
                        : "hover:bg-slate-50"
                    }`}
                  >
                    <UserAvatar
                      name={user.display_name}
                      pictureUrl={user.picture_url}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`truncate text-sm ${
                            user.unread_count > 0
                              ? "font-bold text-slate-900"
                              : "font-semibold text-slate-800"
                          }`}
                        >
                          {user.display_name}
                        </span>
                        <span className="shrink-0 text-[11px] text-slate-400">
                          {formatSidebarTime(user.last_message_at)}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        <p
                          className={`truncate text-xs ${
                            user.unread_count > 0
                              ? "font-medium text-slate-700"
                              : "text-slate-500"
                          }`}
                        >
                          {user.last_message || "ยังไม่มีข้อความ"}
                        </p>
                        {user.unread_count > 0 && (
                          <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#06C755] px-1.5 text-[11px] font-bold text-white">
                            {user.unread_count > 99 ? "99+" : user.unread_count}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
}
