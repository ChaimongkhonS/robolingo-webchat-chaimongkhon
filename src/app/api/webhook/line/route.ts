import { NextResponse } from "next/server";
import {
  getLineUserProfile,
  verifyLineSignature,
  type LineWebhookBody,
} from "@/lib/line";
import { getSupabaseAdmin, isSupabaseServerConfigured } from "@/lib/supabase";
import type { MessageType } from "@/types/chat";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    endpoint: "LINE OA Webhook",
  });
}

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-line-signature");

    if (!verifyLineSignature(rawBody, signature)) {
      return NextResponse.json(
        { error: "Invalid LINE signature" },
        { status: 401 }
      );
    }

    const body = JSON.parse(rawBody) as LineWebhookBody;
    const events = body.events ?? [];

    // LINE Developers Console sends an empty events array when clicking "Verify"
    if (events.length === 0) {
      return NextResponse.json({ ok: true });
    }

    if (!isSupabaseServerConfigured()) {
      console.error("[Webhook] Supabase environment variables are not configured.");
      return NextResponse.json(
        { error: "Database is not configured" },
        { status: 503 }
      );
    }

    const supabase = getSupabaseAdmin();

    for (const event of events) {
      const userId = event.source?.userId;
      if (!userId) continue;

      const eventIso = event.timestamp
        ? new Date(event.timestamp).toISOString()
        : new Date().toISOString();
      const nowIso = new Date().toISOString();

      const [{ data: existingUser }, profile] = await Promise.all([
        supabase
          .from("line_users")
          .select("id, display_name, picture_url, status_message, last_message, unread_count")
          .eq("id", userId)
          .maybeSingle(),
        getLineUserProfile(userId),
      ]);

      const displayName =
        profile?.displayName ?? existingUser?.display_name ?? "LINE User";
      const pictureUrl = profile?.pictureUrl ?? existingUser?.picture_url ?? null;
      const statusMessage =
        profile?.statusMessage ?? existingUser?.status_message ?? null;

      if (event.type === "follow") {
        await supabase.from("line_users").upsert(
          {
            id: userId,
            display_name: displayName,
            picture_url: pictureUrl,
            status_message: statusMessage,
            last_message: existingUser?.last_message ?? "เพิ่มเพื่อนใหม่",
            last_message_at: eventIso,
            unread_count: existingUser?.unread_count ?? 0,
            updated_at: nowIso,
          },
          { onConflict: "id" }
        );
        continue;
      }

      if (event.type === "message" && event.message) {
        let messageType: MessageType = "other";
        let content = `[${event.message.type}]`;
        let previewText = `ส่ง ${event.message.type}`;

        if (event.message.type === "text") {
          messageType = "text";
          content = event.message.text ?? "";
          previewText = content;
        } else if (event.message.type === "sticker") {
          messageType = "sticker";
          content = JSON.stringify({
            packageId: event.message.packageId ?? "",
            stickerId: event.message.stickerId ?? "",
          });
          previewText = "ส่งสติกเกอร์";
        } else if (event.message.type === "image") {
          messageType = "image";
          content = "[รูปภาพจาก LINE]";
          previewText = "ส่งรูปภาพ";
        }

        const nextUnread = (existingUser?.unread_count ?? 0) + 1;

        const { error: userError } = await supabase.from("line_users").upsert(
          {
            id: userId,
            display_name: displayName,
            picture_url: pictureUrl,
            status_message: statusMessage,
            last_message: previewText,
            last_message_at: eventIso,
            unread_count: nextUnread,
            updated_at: nowIso,
          },
          { onConflict: "id" }
        );

        if (userError) {
          console.error("[Webhook] Failed to upsert line_users:", userError);
          continue;
        }

        const { error: msgError } = await supabase.from("messages").upsert(
          {
            line_user_id: userId,
            sender_type: "user",
            message_type: messageType,
            content,
            line_message_id: event.message.id,
            created_at: eventIso,
          },
          { onConflict: "line_message_id", ignoreDuplicates: true }
        );

        if (msgError) {
          console.error("[Webhook] Failed to insert message:", msgError);
        }
      }
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[Webhook] Unexpected error:", error);
    return NextResponse.json(
      { error: "Failed to process webhook" },
      { status: 500 }
    );
  }
}
