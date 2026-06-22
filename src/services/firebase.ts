import { initializeApp } from "firebase/app";
import { createUserWithEmailAndPassword, getAuth, signInWithEmailAndPassword } from "firebase/auth";
import type { RemotePayload } from "@/types/models";

const inferredProjectId = "staff-91588";

const firebaseConfig = {
  apiKey: "AIzaSyAZhbqv-FLgwZO7R9Hb2WDlmjrJoiVlDGU",
  authDomain: `${inferredProjectId}.firebaseapp.com`,
  databaseURL: "https://staff-91588-default-rtdb.europe-west1.firebasedatabase.app/",
  projectId: inferredProjectId,
  storageBucket: `${inferredProjectId}.firebasestorage.app`,
  messagingSenderId: "000000000000",
  appId: "1:000000000000:web:luka-staff-console",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

export const integrationConfig = {
  discordClientId: "1397965012487901367",
  discordRedirectUri: "http://localhost:4173",
  discordGuildId: "1225576614805635154",
  discordManagementRoleId: "ADD_MANAGEMENT_ROLE_ID_LATER",
  discordInviteUrl: "https://discord.gg/PJcXFzum",
  discordBotToken: "ADD_DISCORD_BOT_TOKEN_LATER",
  steamApiKey: "ADD_STEAM_KEY_LATER",
};

export async function remoteSignIn(email: string, password: string) {
  try {
    const result = await signInWithEmailAndPassword(auth, email, password);
    return result.user;
  } catch {
    return null;
  }
}

export async function remoteRegister(email: string, password: string) {
  try {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    return result.user;
  } catch {
    return null;
  }
}

export async function loadRemoteData() {
  try {
    const response = await fetch(`${firebaseConfig.databaseURL}app-data.json`);
    if (!response.ok) {
      return null;
    }
    return (await response.json()) as RemotePayload | null;
  } catch {
    return null;
  }
}

export async function saveRemoteData(payload: RemotePayload) {
  try {
    const response = await fetch(`${firebaseConfig.databaseURL}app-data.json`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    return response.ok;
  } catch {
    return false;
  }
}
