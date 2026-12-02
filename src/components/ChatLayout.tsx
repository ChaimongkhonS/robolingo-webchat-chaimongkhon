"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { getSupabaseBrowser } from "@/lib/supabase";
import type { ChatMessage, LineUser } from "@/types/chat";
import { ChatWindow } from "./ChatWindow";
import { UserSidebar } from "./UserSidebar";

interface UsersApiResponse {
  users: LineUser[];
  configured?: boolean;
  error?: string;
}

interface MessagesApiResponse {
  messages: ChatMessage[];
  error?: string;
}

interface SendApiResponse {
  message?: ChatMessage;
  error?: string;
}

function sortUsers(list: LineUser[]): LineUser[] {
  return [...list].sort((a, b) => {
    const timeA = a.last_message_at ? new Date(a.last_message_at).getTime() : 0;
    const timeB = b.last_message_at ? new Date(b.last_message_at).getTime() : 0;
    return timeB - timeA;
  });
}

export function ChatLayout() {
  const [users, setUsers] = useState<LineUser[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [configured, setConfigured] = useState(true);
  const [realtimeConnected, setRealtimeConnected] = useState(false);

  const selectedUserIdRef = useRef<string | null>(null);
  useEffect(() => {
    selectedUserIdRef.current = selectedUserId;
  }, [selectedUserId]);

  const lineOaUrl = process.env.NEXT_PUBLIC_LINE_OA_URL;

  const fetchUsers = useCallback(async (silent = false) => {
    if (!silent) setIsLoadingUsers(true);
    try {
      const res = await fetch("/api/users", { cache: "no-store" });
      const data = (await res.json()) as UsersApiResponse;
      if (data.configured === false) {
        setConfigured(false);
        setUsers([]);
        return;
      }
      setConfigured(true);
      if (Array.isArray(data.users)) {
        setUsers(sortUsers(data.users));
      }
    } catch (error) {
      console.error("Failed to fetch users:", error);
    } finally {
      if (!silent) setIsLoadingUsers(false);
    }
  }, []);

  const fetchMessages = useCallback(
    async (userId: string, silent = false) => {
      if (!silent) setIsLoadingMessages(true);
      try {
        const res = await fetch(
          `/api/messages?userId=${encodeURIComponent(userId)}`,
          { cache: "no-store" }
        );
        const data = (await res.json()) as MessagesApiResponse;
        if (selectedUserIdRef.current !== userId) return;
        if (Array.isArray(data.messages)) {
          setMessages(data.messages);
        }
        // Clear unread count locally for this user
        setUsers((prev) =>
          prev.map((u) => (u.id === userId ? { ...u, unread_count: 0 } : u))
        );
      } catch (error) {
        console.error("Failed to fetch messages:", error);
      } finally {
        if (!silent && selectedUserIdRef.current === userId) {
          setIsLoadingMessages(false);
        }
      }
    },
    []
  );

  // Initial load (async callback avoids synchronous setState inside effect body)
  useEffect(() => {
    let active = true;
    async function loadInitialUsers() {
      try {
        const res = await fetch("/api/users", { cache: "no-store" });
        const data = (await res.json()) as UsersApiResponse;
        if (!active) return;
        if (data.configured === false) {
          setConfigured(false);
          setUsers([]);
          return;
        }
        setConfigured(true);
        if (Array.isArray(data.users)) {
          setUsers(sortUsers(data.users));
        }
      } catch (error) {
        console.error("Failed to fetch users:", error);
      } finally {
        if (active) setIsLoadingUsers(false);
      }
    }
    void loadInitialUsers();
    return () => {
      active = false;
    };
  }, []);

  // Supabase Realtime subscription
  useEffect(() => {
    const supabase = getSupabaseBrowser();
    if (!supabase) return;

    const channel = supabase
      .channel("robolingo-webchat-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "line_users" },
        (payload) => {
          if (payload.eventType === "DELETE") {
            const deletedId = (payload.old as { id?: string })?.id;
            if (deletedId) {
              setUsers((prev) => prev.filter((u) => u.id !== deletedId));
            }
            return;
          }

          const updatedUser = payload.new as LineUser;
          if (!updatedUser?.id) return;

          setUsers((prev) => {
            const exists = prev.some((u) => u.id === updatedUser.id);
            const normalized: LineUser =
              updatedUser.id === selectedUserIdRef.current
                ? { ...updatedUser, unread_count: 0 }
                : updatedUser;

            const next = exists
              ? prev.map((u) => (u.id === updatedUser.id ? normalized : u))
              : [normalized, ...prev];

            return sortUsers(next);
          });
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (payload) => {
          const newMsg = payload.new as ChatMessage;
          if (!newMsg?.id) return;

          if (newMsg.line_user_id === selectedUserIdRef.current) {
            setMessages((prev) => {
              if (prev.some((m) => m.id === newMsg.id)) return prev;
              return [...prev, newMsg];
            });

            if (newMsg.sender_type === "user") {
              // Mark read on server in background
              void fetch(
                `/api/messages?userId=${encodeURIComponent(newMsg.line_user_id)}`,
                { cache: "no-store" }
              );
            }
          }
        }
      )
      .subscribe((status) => {
        setRealtimeConnected(status === "SUBSCRIBED");
      });

    return () => {
      setRealtimeConnected(false);
      void supabase.removeChannel(channel);
    };
  }, []);

  // Fallback polling when Realtime is not connected
  useEffect(() => {
    if (realtimeConnected || !configured) return;

    const timer = setInterval(() => {
      void fetchUsers(true);
      if (selectedUserIdRef.current) {
        void fetchMessages(selectedUserIdRef.current, true);
      }
    }, 5000);

    return () => clearInterval(timer);
  }, [realtimeConnected, configured, fetchUsers, fetchMessages]);

  const handleSelectUser = useCallback(
    (userId: string) => {
      setSelectedUserId(userId);
      selectedUserIdRef.current = userId;
      setErrorMessage(null);
      setMessages([]);
      void fetchMessages(userId);
    },
    [fetchMessages]
  );

  const handleBackMobile = useCallback(() => {
    setSelectedUserId(null);
    selectedUserIdRef.current = null;
    setMessages([]);
    setErrorMessage(null);
  }, []);

  const handleSendMessage = useCallback(
    async (text: string): Promise<boolean> => {
      if (!selectedUserId) return false;
      setIsSending(true);
      setErrorMessage(null);

      try {
        const res = await fetch("/api/messages/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: selectedUserId,
            text,
          }),
        });

        const data = (await res.json()) as SendApiResponse;
        if (!res.ok || !data.message) {
          setErrorMessage(data.error ?? "ส่งข้อความไม่สำเร็จ กรุณาลองใหม่");
          return false;
        }

        const saved = data.message;
        setMessages((prev) => {
          if (prev.some((m) => m.id === saved.id)) return prev;
          return [...prev, saved];
        });

        setUsers((prev) =>
          sortUsers(
            prev.map((u) =>
              u.id === selectedUserId
                ? {
                    ...u,
                    last_message: `คุณ: ${text}`,
                    last_message_at: saved.created_at,
                    unread_count: 0,
                  }
                : u
            )
          )
        );

        return true;
      } catch (error) {
        console.error("Failed to send message:", error);
        setErrorMessage("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่");
        return false;
      } finally {
        setIsSending(false);
      }
    },
    [selectedUserId]
  );

  const selectedUser = users.find((u) => u.id === selectedUserId) ?? null;

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-slate-100">
      {!configured && (
        <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
          <span>
            ยังไม่ได้ตั้งค่า Environment Variables ของ Supabase/LINE กรุณาคัดลอก{" "}
            <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
              .env.example
            </code>{" "}
            เป็น{" "}
            <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
              .env.local
            </code>{" "}
            และรัน{" "}
            <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
              supabase/schema.sql
            </code>
          </span>
        </div>
      )}

      <main className="flex min-h-0 flex-1 overflow-hidden">
        {/* Sidebar: hidden on mobile when a chat is open */}
        <div
          className={`${
            selectedUserId ? "hidden md:flex" : "flex"
          } h-full w-full md:w-auto`}
        >
          <UserSidebar
            users={users}
            selectedUserId={selectedUserId}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onSelectUser={handleSelectUser}
            onRefresh={() => void fetchUsers()}
            isLoading={isLoadingUsers}
            realtimeConnected={realtimeConnected}
            lineOaUrl={lineOaUrl}
          />
        </div>

        {/* Chat Window: hidden on mobile when no chat is selected */}
        <div
          className={`${
            selectedUserId ? "flex" : "hidden md:flex"
          } h-full min-w-0 flex-1`}
        >
          <ChatWindow
            user={selectedUser}
            messages={messages}
            isLoadingMessages={isLoadingMessages}
            isSending={isSending}
            errorMessage={errorMessage}
            onDismissError={() => setErrorMessage(null)}
            onBackMobile={handleBackMobile}
            onSendMessage={handleSendMessage}
          />
        </div>
      </main>
    </div>
  );
}
