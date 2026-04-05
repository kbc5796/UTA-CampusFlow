import {
  doc,
  getDoc,
  runTransaction,
  setDoc,
} from "firebase/firestore";
import { DEFAULT_THEME_ID } from "../constants/background-themes";
import { db } from "./firebase";

type UserProfileShape = {
  points?: number;
  selectedTheme?: string;
  unlockedThemes?: string[];
  [key: string]: unknown;
};

export function buildDefaultUserProfile(overrides: UserProfileShape = {}) {
  return {
    points: 0,
    selectedTheme: DEFAULT_THEME_ID,
    unlockedThemes: [DEFAULT_THEME_ID],
    ...overrides,
  };
}

export function normalizeUnlockedThemes(raw: unknown): string[] {
  const values = Array.isArray(raw) ? raw.filter((value): value is string => typeof value === "string") : [];
  return Array.from(new Set([DEFAULT_THEME_ID, ...values]));
}

export async function ensureUserProfile(userId: string) {
  const userRef = doc(db, "users", userId);
  const snapshot = await getDoc(userRef);

  if (!snapshot.exists()) {
    const data = buildDefaultUserProfile();
    await setDoc(userRef, data, { merge: true });
    return { ref: userRef, data };
  }

  const existing = snapshot.data() as UserProfileShape;
  const unlockedThemes = normalizeUnlockedThemes(existing.unlockedThemes);
  const updates: UserProfileShape = {};

  if (typeof existing.points !== "number") updates.points = 0;
  if (unlockedThemes.length !== (Array.isArray(existing.unlockedThemes) ? existing.unlockedThemes.length : 0)) {
    updates.unlockedThemes = unlockedThemes;
  }
  if (typeof existing.selectedTheme !== "string" || !unlockedThemes.includes(existing.selectedTheme)) {
    updates.selectedTheme = DEFAULT_THEME_ID;
  }

  if (Object.keys(updates).length > 0) {
    await setDoc(userRef, updates, { merge: true });
  }

  return {
    ref: userRef,
    data: {
      ...buildDefaultUserProfile(),
      ...existing,
      ...updates,
      unlockedThemes,
    },
  };
}

export async function applySelectedTheme(userId: string, themeId: string) {
  const { ref, data } = await ensureUserProfile(userId);
  const unlockedThemes = normalizeUnlockedThemes(data.unlockedThemes);

  if (!unlockedThemes.includes(themeId)) {
    throw new Error("Unlock this theme before applying it.");
  }

  await setDoc(
    ref,
    {
      selectedTheme: themeId,
      unlockedThemes,
    },
    { merge: true }
  );
}

export async function unlockThemeForUser(userId: string, themeId: string, price: number) {
  const userRef = doc(db, "users", userId);

  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(userRef);
    const existing = (snapshot.exists() ? snapshot.data() : buildDefaultUserProfile()) as UserProfileShape;
    const unlockedThemes = normalizeUnlockedThemes(existing.unlockedThemes);
    const points = typeof existing.points === "number" ? existing.points : 0;

    if (unlockedThemes.includes(themeId)) {
      transaction.set(
        userRef,
        {
          selectedTheme: themeId,
          unlockedThemes,
        },
        { merge: true }
      );
      return;
    }

    if (points < price) {
      throw new Error(`You need ${price - points} more MavPoints to unlock this theme.`);
    }

    transaction.set(
      userRef,
      {
        points: points - price,
        selectedTheme: themeId,
        unlockedThemes: [...unlockedThemes, themeId],
      },
      { merge: true }
    );
  });
}
