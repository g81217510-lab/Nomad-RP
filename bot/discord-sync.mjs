const DATABASE_URL = "https://staff-91588-default-rtdb.europe-west1.firebasedatabase.app/";
const DEFAULT_GUILD_ID = "1225576614805635154";
const BOT_TOKEN = process.env.DISCORD_BOT_TOKEN || "ADD_DISCORD_BOT_TOKEN_LATER";
const POLL_INTERVAL_MS = 8000;

function log(message) {
  console.log(`[discord-bot] ${message}`);
}

async function loadPayload() {
  const response = await fetch(`${DATABASE_URL}app-data.json`);
  if (!response.ok) {
    throw new Error(`Failed to load app-data.json: ${response.status}`);
  }
  return (await response.json()) ?? {};
}

async function savePayload(payload) {
  const response = await fetch(`${DATABASE_URL}app-data.json`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(`Failed to save app-data.json: ${response.status}`);
  }
}

async function banDiscordUser(guildId, userId, reason) {
  const response = await fetch(`https://discord.com/api/v10/guilds/${guildId}/bans/${userId}`, {
    method: "PUT",
    headers: {
      Authorization: `Bot ${BOT_TOKEN}`,
      "Content-Type": "application/json",
      "X-Audit-Log-Reason": encodeURIComponent(reason).slice(0, 512),
    },
    body: JSON.stringify({
      delete_message_seconds: 0,
    }),
  });

  if (!response.ok && response.status !== 204) {
    const body = await response.text();
    throw new Error(`Discord ban failed (${response.status}): ${body}`);
  }
}

async function processPendingActions() {
  const payload = await loadPayload();
  const moderationActions = Array.isArray(payload.moderationActions) ? payload.moderationActions : [];
  const pendingActions = moderationActions.filter((entry) => entry.type === "discordBan" && entry.status === "pending");

  if (!pendingActions.length) {
    return;
  }

  log(`Found ${pendingActions.length} pending moderation action(s).`);

  let changed = false;

  for (const action of moderationActions) {
    if (action.type !== "discordBan" || action.status !== "pending") {
      continue;
    }

    try {
      if (!action.targetDiscordUserId) {
        throw new Error("Missing target Discord user id");
      }
      await banDiscordUser(action.guildId || DEFAULT_GUILD_ID, action.targetDiscordUserId, action.reason || "Banned from site");
      action.status = "success";
      action.processedAt = new Date().toISOString();
      delete action.errorMessage;
      changed = true;
      log(`Ban executed for ${action.targetName} (${action.targetDiscordUserId}).`);
    } catch (error) {
      action.status = "failed";
      action.processedAt = new Date().toISOString();
      action.errorMessage = error instanceof Error ? error.message : "Unknown Discord error";
      changed = true;
      log(`Ban failed for ${action.targetName}: ${action.errorMessage}`);
    }
  }

  if (changed) {
    payload.moderationActions = moderationActions;
    await savePayload(payload);
  }
}

async function main() {
  if (!BOT_TOKEN || BOT_TOKEN.startsWith("ADD_")) {
    log("Missing DISCORD_BOT_TOKEN. Set it in environment before running the bot.");
    process.exit(1);
  }

  log("Discord moderation worker started.");
  await processPendingActions();
  setInterval(() => {
    void processPendingActions().catch((error) => {
      log(error instanceof Error ? error.message : "Unknown worker error");
    });
  }, POLL_INTERVAL_MS);
}

void main().catch((error) => {
  log(error instanceof Error ? error.message : "Unknown startup error");
  process.exit(1);
});
