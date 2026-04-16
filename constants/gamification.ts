import { UTA } from "./theme";

export type IdentityTier = "starter" | "basic" | "premium" | "achievement";
export type IdentityKind = "badge" | "title" | "frame";

type IdentityItemBase = {
  id: string;
  kind: IdentityKind;
  name: string;
  description: string;
  tier: IdentityTier;
  price: number;
  purchasable: boolean;
};

export type BadgeItem = IdentityItemBase & {
  kind: "badge";
  shortLabel: string;
  backgroundColor: string;
  textColor: string;
  accentColor: string;
};

export type TitleItem = IdentityItemBase & {
  kind: "title";
  accentColor: string;
  textColor: string;
  backgroundColor: string;
};

export type FrameItem = IdentityItemBase & {
  kind: "frame";
  borderColors: [string, string];
  glowColor: string;
  plateColor: string;
};

export type AchievementDefinition = {
  id: string;
  name: string;
  description: string;
  requirementLabel: string;
  type: "submissions" | "streak";
  target: number;
  reward?: {
    kind: IdentityKind;
    itemId: string;
  };
};

export const DEFAULT_BADGE_ID = "mav-starter";
export const DEFAULT_TITLE_ID = "campus-helper";
export const DEFAULT_FRAME_ID = "classic-blue";

export const BADGE_ITEMS: BadgeItem[] = [
  {
    id: DEFAULT_BADGE_ID,
    kind: "badge",
    name: "Mav Starter",
    shortLabel: "Starter",
    description: "Default badge for every new Maverick reporter.",
    tier: "starter",
    price: 0,
    purchasable: false,
    backgroundColor: "#E8F1FA",
    textColor: UTA.royalBlue,
    accentColor: UTA.royalBlue,
  },
  {
    id: "top-reporter",
    kind: "badge",
    name: "Top Reporter",
    shortLabel: "Top",
    description: "Achievement badge for consistent report volume.",
    tier: "achievement",
    price: 0,
    purchasable: false,
    backgroundColor: "#FFF2D9",
    textColor: "#8A5A00",
    accentColor: UTA.gold,
  },
  {
    id: "night-owl",
    kind: "badge",
    name: "Night Owl",
    shortLabel: "Night",
    description: "For late-night grinders who still keep the campus map fresh.",
    tier: "basic",
    price: 180,
    purchasable: true,
    backgroundColor: "#261D46",
    textColor: "#F3EBFF",
    accentColor: "#9B8CFF",
  },
  {
    id: "trend-tracker",
    kind: "badge",
    name: "Trend Tracker",
    shortLabel: "Trend",
    description: "Signals that you keep campus patterns updated often.",
    tier: "premium",
    price: 260,
    purchasable: true,
    backgroundColor: "#E8F8F1",
    textColor: "#146E4B",
    accentColor: "#1EB980",
  },
  {
    id: "library-scout",
    kind: "badge",
    name: "Library Scout",
    shortLabel: "Scout",
    description: "Perfect for users who care about study spaces and quiet corners.",
    tier: "basic",
    price: 150,
    purchasable: true,
    backgroundColor: "#F4EFE1",
    textColor: "#6C5521",
    accentColor: "#B98A2E",
  },
];

export const TITLE_ITEMS: TitleItem[] = [
  {
    id: DEFAULT_TITLE_ID,
    kind: "title",
    name: "Campus Helper",
    description: "Friendly default title for active contributors.",
    tier: "starter",
    price: 0,
    purchasable: false,
    accentColor: UTA.royalBlue,
    textColor: "#FFFFFF",
    backgroundColor: UTA.royalBlue,
  },
  {
    id: "mav-scout",
    kind: "title",
    name: "Mav Scout",
    description: "Unlocked by keeping a short contribution streak alive.",
    tier: "achievement",
    price: 0,
    purchasable: false,
    accentColor: UTA.blazeOrange,
    textColor: "#FFFFFF",
    backgroundColor: UTA.blazeOrange,
  },
  {
    id: "crowd-whisperer",
    kind: "title",
    name: "Crowd Whisperer",
    description: "A premium title for users who love reading campus flow.",
    tier: "premium",
    price: 280,
    purchasable: true,
    accentColor: "#8E44AD",
    textColor: "#FFFFFF",
    backgroundColor: "#8E44AD",
  },
  {
    id: "route-runner",
    kind: "title",
    name: "Route Runner",
    description: "A clean title for users tracking daily movement and timing.",
    tier: "basic",
    price: 170,
    purchasable: true,
    accentColor: "#1E90FF",
    textColor: "#FFFFFF",
    backgroundColor: "#1E90FF",
  },
  {
    id: "trend-setter",
    kind: "title",
    name: "Trend Setter",
    description: "Signals that your reports help define what campus feels like.",
    tier: "premium",
    price: 320,
    purchasable: true,
    accentColor: "#0F766E",
    textColor: "#FFFFFF",
    backgroundColor: "#0F766E",
  },
];

export const FRAME_ITEMS: FrameItem[] = [
  {
    id: DEFAULT_FRAME_ID,
    kind: "frame",
    name: "Classic Blue",
    description: "Default UTA-style profile frame.",
    tier: "starter",
    price: 0,
    purchasable: false,
    borderColors: [UTA.royalBlue, "#9DC8E8"],
    glowColor: "rgba(0, 100, 177, 0.18)",
    plateColor: "#E8F1FA",
  },
  {
    id: "blaze-outline",
    kind: "frame",
    name: "Blaze Outline",
    description: "Warm UTA orange edges with a bold profile presence.",
    tier: "basic",
    price: 210,
    purchasable: true,
    borderColors: [UTA.blazeOrange, "#FFD2A8"],
    glowColor: "rgba(245, 128, 37, 0.18)",
    plateColor: "#FFF1E3",
  },
  {
    id: "midnight-glow",
    kind: "frame",
    name: "Midnight Glow",
    description: "Dark prestige frame with soft violet highlights.",
    tier: "premium",
    price: 360,
    purchasable: true,
    borderColors: ["#2C1A47", "#8B80F9"],
    glowColor: "rgba(139, 128, 249, 0.22)",
    plateColor: "#EEE9FF",
  },
  {
    id: "crown-glow",
    kind: "frame",
    name: "Crown Glow",
    description: "Achievement frame for users who keep a longer streak alive.",
    tier: "achievement",
    price: 0,
    purchasable: false,
    borderColors: [UTA.gold, "#FFF3B0"],
    glowColor: "rgba(245, 166, 35, 0.26)",
    plateColor: "#FFF6DB",
  },
];

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: "first-check-in",
    name: "First Check-In",
    description: "Submit your first valid campus report.",
    requirementLabel: "1 valid report",
    type: "submissions",
    target: 1,
  },
  {
    id: "top-reporter-achievement",
    name: "Top Reporter",
    description: "Submit 10 valid campus reports.",
    requirementLabel: "10 valid reports",
    type: "submissions",
    target: 10,
    reward: {
      kind: "badge",
      itemId: "top-reporter",
    },
  },
  {
    id: "consistency-club",
    name: "Consistency Club",
    description: "Reach a 3-day contribution streak.",
    requirementLabel: "3-day streak",
    type: "streak",
    target: 3,
    reward: {
      kind: "title",
      itemId: "mav-scout",
    },
  },
  {
    id: "crown-streak",
    name: "Crown Streak",
    description: "Hold a 7-day contribution streak.",
    requirementLabel: "7-day streak",
    type: "streak",
    target: 7,
    reward: {
      kind: "frame",
      itemId: "crown-glow",
    },
  },
  {
    id: "semester-radar",
    name: "Semester Radar",
    description: "Submit 25 valid campus reports.",
    requirementLabel: "25 valid reports",
    type: "submissions",
    target: 25,
  },
];

export function getBadgeById(id: string | null | undefined) {
  if (!id) return BADGE_ITEMS[0];
  return BADGE_ITEMS.find((item) => item.id === id) ?? BADGE_ITEMS[0];
}

export function getTitleById(id: string | null | undefined) {
  if (!id) return TITLE_ITEMS[0];
  return TITLE_ITEMS.find((item) => item.id === id) ?? TITLE_ITEMS[0];
}

export function getFrameById(id: string | null | undefined) {
  if (!id) return FRAME_ITEMS[0];
  return FRAME_ITEMS.find((item) => item.id === id) ?? FRAME_ITEMS[0];
}

export function getAchievementById(id: string | null | undefined) {
  if (!id) return null;
  return ACHIEVEMENTS.find((item) => item.id === id) ?? null;
}

export function getIdentityTierLabel(tier: IdentityTier) {
  switch (tier) {
    case "starter":
      return "Starter";
    case "basic":
      return "Basic";
    case "premium":
      return "Premium";
    case "achievement":
      return "Achievement";
    default:
      return "Unlock";
  }
}

export function evaluateUnlockedAchievements({
  totalSurveySubmissions,
  currentContributionStreak,
}: {
  totalSurveySubmissions: number;
  currentContributionStreak: number;
}) {
  return ACHIEVEMENTS.filter((achievement) => {
    if (achievement.type === "submissions") {
      return totalSurveySubmissions >= achievement.target;
    }

    return currentContributionStreak >= achievement.target;
  }).map((achievement) => achievement.id);
}
