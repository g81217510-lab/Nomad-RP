import { integrationConfig } from "@/services/firebase";

const DISCORD_API_BASE = "https://discord.com/api/v10";
const DISCORD_STATE_KEY = "luka.discord.state";
const DISCORD_VERIFIER_KEY = "luka.discord.verifier";

interface DiscordTokenResponse {
  access_token: string;
}

interface DiscordUserProfile {
  id: string;
  username: string;
  global_name: string | null;
  avatar: string | null;
  email?: string;
}

interface DiscordInviteResponse {
  guild?: {
    id: string;
  };
}

interface DiscordMemberResponse {
  roles: string[];
}

function getRedirectUri() {
  const configured = integrationConfig.discordRedirectUri?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  return window.location.origin.replace(/\/+$/, "");
}

function getInviteCode(inviteUrl: string) {
  const match = inviteUrl.match(/discord\.gg\/([A-Za-z0-9-]+)/i);
  return match?.[1] ?? "";
}

function toBase64Url(input: ArrayBuffer) {
  const bytes = new Uint8Array(input);
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function createCodeChallenge(verifier: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return toBase64Url(digest);
}

function randomString(length: number) {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("").slice(0, length);
}

async function discordFetch<T>(path: string, accessToken?: string, init?: RequestInit) {
  const response = await fetch(`${DISCORD_API_BASE}${path}`, {
    ...init,
    headers: {
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...(init?.headers ?? {}),
    },
  });
  if (!response.ok) {
    throw new Error(`Discord request failed: ${path}`);
  }
  return (await response.json()) as T;
}

export async function beginDiscordOauth() {
  const verifier = randomString(64);
  const state = randomString(32);
  const challenge = await createCodeChallenge(verifier);
  sessionStorage.setItem(DISCORD_STATE_KEY, state);
  sessionStorage.setItem(DISCORD_VERIFIER_KEY, verifier);

  const params = new URLSearchParams({
    client_id: integrationConfig.discordClientId,
    response_type: "code",
    redirect_uri: getRedirectUri(),
    scope: "identify email guilds guilds.members.read",
    prompt: "consent",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  });

  window.location.assign(`${DISCORD_API_BASE}/oauth2/authorize?${params.toString()}`);
}

async function exchangeCode(code: string, state: string) {
  const storedState = sessionStorage.getItem(DISCORD_STATE_KEY);
  const verifier = sessionStorage.getItem(DISCORD_VERIFIER_KEY);
  if (!storedState || !verifier || storedState !== state) {
    throw new Error("Discord state mismatch");
  }

  const body = new URLSearchParams({
    client_id: integrationConfig.discordClientId,
    grant_type: "authorization_code",
    code,
    redirect_uri: getRedirectUri(),
    code_verifier: verifier,
  });

  const response = await fetch(`${DISCORD_API_BASE}/oauth2/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });

  sessionStorage.removeItem(DISCORD_STATE_KEY);
  sessionStorage.removeItem(DISCORD_VERIFIER_KEY);

  if (!response.ok) {
    throw new Error("Discord token exchange failed");
  }

  return (await response.json()) as DiscordTokenResponse;
}

async function resolveGuildId() {
  if (integrationConfig.discordGuildId) {
    return integrationConfig.discordGuildId;
  }
  const inviteCode = getInviteCode(integrationConfig.discordInviteUrl);
  if (!inviteCode) {
    throw new Error("Missing Discord invite code");
  }
  const invite = await discordFetch<DiscordInviteResponse>(`/invites/${inviteCode}?with_counts=false&with_expiration=false`);
  if (!invite.guild?.id) {
    throw new Error("Discord invite missing guild id");
  }
  return invite.guild.id;
}

export async function finishDiscordOauth(code: string, state: string) {
  const token = await exchangeCode(code, state);
  const guildId = await resolveGuildId();
  const profile = await discordFetch<DiscordUserProfile>("/users/@me", token.access_token);
  let member: DiscordMemberResponse | null = null;
  try {
    member = await discordFetch<DiscordMemberResponse>(`/users/@me/guilds/${guildId}/member`, token.access_token);
  } catch {
    member = null;
  }
  return { profile, member };
}

export function hasManagementRole(member: DiscordMemberResponse | null) {
  const roleId = integrationConfig.discordManagementRoleId;
  if (!roleId || roleId.startsWith("ADD_")) {
    return null;
  }
  if (!member) {
    return false;
  }
  return member.roles.includes(roleId);
}

export function discordAvatarUrl(profile: DiscordUserProfile) {
  if (profile.avatar) {
    return `https://cdn.discordapp.com/avatars/${profile.id}/${profile.avatar}.png?size=256`;
  }
  return `https://api.dicebear.com/9.x/glass/svg?seed=${encodeURIComponent(profile.username)}`;
}

export type { DiscordUserProfile };
