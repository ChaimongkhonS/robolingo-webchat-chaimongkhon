import crypto from "crypto";

const LINE_API_BASE = "https://api.line.me/v2/bot";

export interface LineProfile {
  userId: string;
  displayName: string;
  pictureUrl?: string;
  statusMessage?: string;
}

export interface LineWebhookEvent {
  type: string;
  timestamp: number;
  replyToken?: string;
  source?: {
    type: "user" | "group" | "room";
    userId?: string;
    groupId?: string;
    roomId?: string;
  };
  message?: {
    id: string;
    type: string;
    text?: string;
    packageId?: string;
    stickerId?: string;
  };
}

export interface LineWebhookBody {
  destination?: string;
  events: LineWebhookEvent[];
}

export function verifyLineSignature(
  rawBody: string,
  signature: string | null
): boolean {
  const channelSecret = process.env.LINE_CHANNEL_SECRET;
  if (!channelSecret || !signature) {
    return false;
  }

  const expectedSignature = crypto
    .createHmac("sha256", channelSecret)
    .update(rawBody)
    .digest("base64");

  const sigBuf = Buffer.from(signature, "utf8");
  const expectedBuf = Buffer.from(expectedSignature, "utf8");

  if (sigBuf.length !== expectedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(sigBuf, expectedBuf);
}

export async function getLineUserProfile(
  userId: string
): Promise<LineProfile | null> {
  const accessToken = process.env.LINE_CHANNEL_ACCESS_TOKEN;
  if (!accessToken) {
    return null;
  }

  try {
    const res = await fetch(`${LINE_API_BASE}/profile/${encodeURIComponent(userId)}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    });

    if (!res.ok) {
      console.error(
        `[LINE] Failed to fetch profile for ${userId}: ${res.status} ${res.statusText}`
      );
      return null;
    }

    return (await res.json()) as LineProfile;
  } catch (error) {
    console.error(`[LINE] Error fetching profile for ${userId}:`, error);
    return null;
  }
}

export async function pushLineTextMessage(
  to: string,
  text: string
): Promise<{ ok: boolean; error?: string }> {
  const accessToken = process.env.LINE_CHANNEL_ACCESS_TOKEN;
  if (!accessToken) {
    return {
      ok: false,
      error: "LINE_CHANNEL_ACCESS_TOKEN is not configured on the server.",
    };
  }

  try {
    const res = await fetch(`${LINE_API_BASE}/message/push`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        to,
        messages: [
          {
            type: "text",
            text,
          },
        ],
      }),
    });

    if (!res.ok) {
      const errorText = await res.text();
      console.error(`[LINE] Push message failed (${res.status}):`, errorText);
      return {
        ok: false,
        error: `LINE API error (${res.status}): ${errorText}`,
      };
    }

    return { ok: true };
  } catch (error) {
    console.error("[LINE] Push message network error:", error);
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to send message to LINE",
    };
  }
}
