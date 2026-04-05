import { AppBackground } from "@/components/app-background";
import { useAppTheme } from "@/components/app-theme-provider";
import {
  BACKGROUND_THEMES,
  BackgroundTheme,
  getBackgroundTheme,
} from "@/constants/background-themes";
import { useFocusEffect } from "expo-router";
import { auth, db } from "@/firebase/firebase";
import {
  applySelectedTheme,
  ensureUserProfile,
  unlockThemeForUser,
} from "@/firebase/user-profile";
import { LinearGradient } from "expo-linear-gradient";
import { onAuthStateChanged } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const { width } = Dimensions.get("window");
const SWATCH_SIZE = (width - 56) / 4;

function tierLabel(theme: BackgroundTheme) {
  return theme.tier === "basic" ? "Basic" : theme.tier === "premium" ? "Premium" : "Event";
}

export default function ShopScreen() {
  const {
    palette,
    currentTheme,
    selectedThemeId,
    unlockedThemes,
    setPreviewThemeId,
    isPreviewing,
  } = useAppTheme();
  const [user, setUser] = useState<any>(null);
  const [mavPoints, setMavPoints] = useState(0);
  const [workingThemeId, setWorkingThemeId] = useState<string | null>(null);
  const [highlightedThemeId, setHighlightedThemeId] = useState(selectedThemeId);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => setUser(nextUser));
    return unsubscribe;
  }, []);

  useEffect(() => {
    return () => setPreviewThemeId(null);
  }, [setPreviewThemeId]);

  useFocusEffect(
    React.useCallback(() => {
      return () => {
        setPreviewThemeId(null);
        setHighlightedThemeId(selectedThemeId);
      };
    }, [selectedThemeId, setPreviewThemeId])
  );

  useEffect(() => {
    if (!isPreviewing) {
      setHighlightedThemeId(selectedThemeId);
    }
  }, [isPreviewing, selectedThemeId]);

  useEffect(() => {
    if (!user || user.isAnonymous) {
      setMavPoints(0);
      return;
    }

    ensureUserProfile(user.uid).catch((error) => {
      console.error("Failed to initialize user profile:", error);
    });

    const userRef = doc(db, "users", user.uid);
    const unsubscribe = onSnapshot(userRef, (snapshot) => {
      setMavPoints(snapshot.data()?.points || 0);
    });

    return unsubscribe;
  }, [user]);

  const isGuest = user?.isAnonymous;
  const highlightedTheme = useMemo(
    () => getBackgroundTheme(highlightedThemeId),
    [highlightedThemeId]
  );

  const startPreview = (theme: BackgroundTheme) => {
    setHighlightedThemeId(theme.id);
    setPreviewThemeId(theme.id);
  };

  const stopPreview = () => {
    setPreviewThemeId(null);
    setHighlightedThemeId(selectedThemeId);
  };

  const handleApply = async (themeId: string) => {
    if (!user || isGuest) {
      Alert.alert(
        "Sign In Required",
        "Sign in with your @mavs.uta.edu account to save unlocked themes."
      );
      return;
    }

    try {
      setWorkingThemeId(themeId);
      await applySelectedTheme(user.uid, themeId);
      setPreviewThemeId(null);
      setHighlightedThemeId(themeId);
    } catch (error: any) {
      Alert.alert("Unable to Apply Theme", error?.message || "Try again in a moment.");
    } finally {
      setWorkingThemeId(null);
    }
  };

  const handleUnlock = async (theme: BackgroundTheme) => {
    if (!user || isGuest) {
      Alert.alert(
        "Sign In Required",
        "Sign in with your @mavs.uta.edu account to unlock premium themes."
      );
      return;
    }

    try {
      setWorkingThemeId(theme.id);
      await unlockThemeForUser(user.uid, theme.id, theme.price);
      setPreviewThemeId(null);
      setHighlightedThemeId(theme.id);
      Alert.alert("Theme Unlocked", `${theme.name} is now active on your app background.`);
    } catch (error: any) {
      Alert.alert("Unlock Failed", error?.message || "We couldn't unlock that theme.");
    } finally {
      setWorkingThemeId(null);
    }
  };

  const handleSurpriseMe = () => {
    const randomTheme =
      BACKGROUND_THEMES[Math.floor(Math.random() * BACKGROUND_THEMES.length)];
    startPreview(randomTheme);
  };

  const renderSwatch = (theme: BackgroundTheme) => {
    const isSelected = highlightedThemeId === theme.id;
    const isOwned = unlockedThemes.includes(theme.id);
    const isApplied = selectedThemeId === theme.id;

    return (
      <TouchableOpacity
        key={theme.id}
        style={styles.swatchWrap}
        activeOpacity={0.88}
        onPress={() => startPreview(theme)}>
        <LinearGradient
          colors={theme.gradient.colors}
          start={theme.gradient.start}
          end={theme.gradient.end}
          style={[
            styles.swatch,
            {
              width: SWATCH_SIZE,
              height: SWATCH_SIZE * 0.88,
              borderColor: isSelected ? "#FFFFFF" : theme.palette.border,
            },
          ]}>
          {isSelected && (
            <View style={[styles.selectedBadge, { backgroundColor: palette.accent }]}>
              <Text style={styles.selectedBadgeText}>OK</Text>
            </View>
          )}

          <View style={styles.swatchFooter}>
            {isApplied ? (
              <Text style={styles.swatchLabel}>Applied</Text>
            ) : isOwned ? (
              <Text style={styles.swatchLabel}>Owned</Text>
            ) : (
              <Text style={styles.swatchLabel}>{theme.price}</Text>
            )}
          </View>
        </LinearGradient>
      </TouchableOpacity>
    );
  };

  const reviewTheme = highlightedTheme;
  const isUnlocked = unlockedThemes.includes(reviewTheme.id);
  const isApplied = selectedThemeId === reviewTheme.id;
  const isBusy = workingThemeId === reviewTheme.id;
  const canAfford = mavPoints >= reviewTheme.price;
  const balanceAfterUnlock = Math.max(mavPoints - reviewTheme.price, 0);

  return (
    <AppBackground>
      <ScrollView contentContainerStyle={[
          styles.container,
          { paddingTop: 85 } 
        ]}
            showsVerticalScrollIndicator={false}>
        <Text style={[styles.title, { color: palette.text }]}>Color Themes</Text>
        <Text style={[styles.subtitle, { color: palette.mutedText }]}>
          Preview themes live on this page, keep browsing, and unlock only when you are ready.
        </Text>

        <View
          style={[
            styles.heroCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}>
          <LinearGradient
            colors={currentTheme.gradient.colors}
            start={currentTheme.gradient.start}
            end={currentTheme.gradient.end}
            style={styles.activePreview}>
            <View style={styles.activeOverlayRow}>
              <View style={[styles.mockPanel, styles.mockPanelWide]} />
              <View style={[styles.mockPanel, styles.mockPanelShort]} />
            </View>
            <View style={styles.activeOverlayRow}>
              <View style={[styles.mockCard, styles.mockCardTall]} />
              <View style={[styles.mockCard, styles.mockCardTall]} />
              <View style={[styles.mockCard, styles.mockCardTall]} />
            </View>
          </LinearGradient>

          <View style={styles.heroMetaRow}>
            <View>
              <Text style={[styles.heroLabel, { color: palette.mutedText }]}>
                {isPreviewing ? "Previewing Theme" : "Current Theme"}
              </Text>
              <Text style={[styles.heroThemeName, { color: palette.text }]}>
                {currentTheme.name}
              </Text>
              <Text style={[styles.heroVibe, { color: palette.mutedText }]}>
                {currentTheme.vibe}
              </Text>
            </View>

            <View style={[styles.pointsBadge, { backgroundColor: palette.surfaceAlt }]}>
              <Text style={[styles.pointsBadgeText, { color: palette.accentStrong }]}>
                {mavPoints} pts
              </Text>
            </View>
          </View>

          {isPreviewing && (
            <View style={[styles.previewBanner, { backgroundColor: palette.surfaceAlt }]}>
              <Text style={[styles.previewBannerText, { color: palette.text }]}>
                Live preview active. You can keep browsing this page before deciding.
              </Text>
              <TouchableOpacity
                style={[styles.previewBannerBtn, { backgroundColor: palette.accent }]}
                onPress={stopPreview}>
                <Text style={[styles.previewBannerBtnText, { color: palette.accentText }]}>
                  End Preview
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={styles.bandRow}>
          <View
            style={[
              styles.bandCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}>
            <Text style={[styles.bandTitle, { color: palette.text }]}>Basic</Text>
            <Text style={[styles.bandValue, { color: palette.mutedText }]}>100-150 pts</Text>
          </View>

          <View
            style={[
              styles.bandCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}>
            <Text style={[styles.bandTitle, { color: palette.text }]}>Premium</Text>
            <Text style={[styles.bandValue, { color: palette.mutedText }]}>275-450 pts</Text>
          </View>

          <View
            style={[
              styles.bandCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}>
            <Text style={[styles.bandTitle, { color: palette.text }]}>Event</Text>
            <Text style={[styles.bandValue, { color: palette.mutedText }]}>350+ pts</Text>
          </View>
        </View>

        <View
          style={[
            styles.paletteCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}>
          <View style={styles.paletteHeader}>
        <View style={{ flexShrink: 1 }}>
          <Text style={[styles.paletteTitle, { color: palette.text }]}>
            Theme Palette
          </Text>
          <Text style={[styles.paletteSubtitle, { color: palette.mutedText }]}>
            Tap any swatch to preview it immediately without opening a purchase modal.
          </Text>
        </View>

  <TouchableOpacity
    style={[styles.surpriseBtn, { backgroundColor: palette.surfaceAlt }]}
    onPress={handleSurpriseMe}>
    <Text style={[styles.surpriseBtnText, { color: palette.text }]}>
      Surprise Me
    </Text>
  </TouchableOpacity>
</View>

          <View style={styles.swatchGrid}>
            {BACKGROUND_THEMES.map((theme) => renderSwatch(theme))}
          </View>
        </View>

        <View
          style={[
            styles.highlightCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}>
          <LinearGradient
            colors={reviewTheme.gradient.colors}
            start={reviewTheme.gradient.start}
            end={reviewTheme.gradient.end}
            style={styles.highlightStrip}
          />

          <View style={styles.highlightHeader}>
            <View>
              <Text style={[styles.highlightName, { color: palette.text }]}>
                {reviewTheme.name}
              </Text>
              <Text style={[styles.highlightDesc, { color: palette.mutedText }]}>
                {reviewTheme.description}
              </Text>
            </View>

            <View style={[styles.priceBadge, { backgroundColor: palette.surfaceAlt }]}>
              <Text style={[styles.priceBadgeText, { color: palette.accentStrong }]}>
                {reviewTheme.price === 0 ? "Default" : `${reviewTheme.price} pts`}
              </Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <View style={[styles.detailPill, { backgroundColor: palette.surfaceAlt }]}>
              <Text style={[styles.detailPillText, { color: palette.text }]}>
                {tierLabel(reviewTheme)}
              </Text>
            </View>
            <View style={[styles.detailPill, { backgroundColor: palette.surfaceAlt }]}>
              <Text style={[styles.detailPillText, { color: palette.text }]}>
                {reviewTheme.appearance === "dark" ? "Dark appearance" : "Light appearance"}
              </Text>
            </View>
            <View style={[styles.detailPill, { backgroundColor: palette.surfaceAlt }]}>
              <Text style={[styles.detailPillText, { color: palette.text }]}>
                {reviewTheme.gradient.angleLabel}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.reviewInfoCard,
              { backgroundColor: palette.surfaceAlt },
            ]}>
            <Text style={[styles.reviewInfoTitle, { color: palette.text }]}>Theme Controls</Text>
            <View style={styles.reviewInfoRow}>
              <Text style={[styles.reviewInfoLabel, { color: palette.mutedText }]}>
                Gradient direction
              </Text>
              <Text style={[styles.reviewInfoValue, { color: palette.text }]}>
                {reviewTheme.gradient.angleLabel}
              </Text>
            </View>
            <View style={styles.reviewInfoRow}>
              <Text style={[styles.reviewInfoLabel, { color: palette.mutedText }]}>
                Color intensity
              </Text>
              <Text style={[styles.reviewInfoValue, { color: palette.text }]}>
                {reviewTheme.gradient.intensity}%
              </Text>
            </View>
            <View style={styles.reviewInfoRow}>
              <Text style={[styles.reviewInfoLabel, { color: palette.mutedText }]}>Vibe</Text>
              <Text style={[styles.reviewInfoValue, { color: palette.text }]}>
                {reviewTheme.vibe}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.reviewInfoCard,
              { backgroundColor: palette.surfaceAlt },
            ]}>
            <Text style={[styles.reviewInfoTitle, { color: palette.text }]}>
              Purchase Review
            </Text>
            <View style={styles.reviewInfoRow}>
              <Text style={[styles.reviewInfoLabel, { color: palette.mutedText }]}>
                Current balance
              </Text>
              <Text style={[styles.reviewInfoValue, { color: palette.text }]}>
                {mavPoints} pts
              </Text>
            </View>
            <View style={styles.reviewInfoRow}>
              <Text style={[styles.reviewInfoLabel, { color: palette.mutedText }]}>
                Theme cost
              </Text>
              <Text style={[styles.reviewInfoValue, { color: palette.text }]}>
                {reviewTheme.price} pts
              </Text>
            </View>
            <View style={styles.reviewInfoRow}>
              <Text style={[styles.reviewInfoLabel, { color: palette.mutedText }]}>
                Balance after unlock
              </Text>
              <Text
                style={[
                  styles.reviewInfoValue,
                  { color: canAfford || isUnlocked ? palette.text : palette.accentStrong },
                ]}>
                {isUnlocked ? mavPoints : balanceAfterUnlock} pts
              </Text>
            </View>

            {!isUnlocked && !canAfford && (
              <Text style={[styles.reviewWarning, { color: palette.accentStrong }]}>
                You need {reviewTheme.price - mavPoints} more MavPoints for this unlock.
              </Text>
            )}
          </View>

          <View style={styles.actionRow}>
            {isPreviewing ? (
              <TouchableOpacity
                style={[styles.secondaryAction, { backgroundColor: palette.surfaceAlt }]}
                onPress={stopPreview}>
                <Text style={[styles.secondaryActionText, { color: palette.text }]}>
                  End Preview
                </Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.secondaryAction, { backgroundColor: palette.surfaceAlt }]}
                onPress={() => startPreview(reviewTheme)}>
                <Text style={[styles.secondaryActionText, { color: palette.text }]}>
                  Preview Theme
                </Text>
              </TouchableOpacity>
            )}

            {isApplied ? (
              <View style={[styles.primaryAction, { backgroundColor: palette.accent }]}>
                <Text style={[styles.primaryActionText, { color: palette.accentText }]}>
                  Applied
                </Text>
              </View>
            ) : isUnlocked ? (
              <TouchableOpacity
                style={[styles.primaryAction, { backgroundColor: palette.accent }]}
                onPress={() => handleApply(reviewTheme.id)}
                disabled={isBusy}>
                <Text style={[styles.primaryActionText, { color: palette.accentText }]}>
                  {isBusy ? "Applying..." : "Apply"}
                </Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[
                  styles.primaryAction,
                  {
                    backgroundColor: canAfford ? palette.accent : palette.mutedText,
                  },
                ]}
                onPress={() => handleUnlock(reviewTheme)}
                disabled={isBusy || !canAfford}>
                <Text style={styles.primaryActionText}>
                  {isBusy
                    ? "Unlocking..."
                    : canAfford
                      ? `Unlock for ${reviewTheme.price}`
                      : "Not enough points"}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <View
          style={[
            styles.infoCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}>
          <Text style={[styles.infoTitle, { color: palette.text }]}>How it works</Text>
          <Text style={[styles.infoLine, { color: palette.mutedText }]}>
            1. Earn 10 points per survey submission.
          </Text>
          <Text style={[styles.infoLine, { color: palette.mutedText }]}>
            2. Tap any theme to preview it directly on this page.
          </Text>
          <Text style={[styles.infoLine, { color: palette.mutedText }]}>
            3. Keep browsing, compare details, then unlock it when ready.
          </Text>
          <Text style={[styles.infoLine, { color: palette.mutedText }]}>
            4. Save `selectedTheme` and `unlockedThemes` in Firebase for the user profile.
          </Text>
        </View>

        {isGuest && (
          <View
            style={[
              styles.guestBanner,
              { backgroundColor: palette.surfaceAlt, borderColor: palette.border },
            ]}>
            <Text style={[styles.guestText, { color: palette.text }]}>
              Guest accounts can preview the full palette, but only signed-in Mavericks can unlock
              and save themes.
            </Text>
          </View>
        )}
      </ScrollView>
    </AppBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 30,
    paddingTop: 20,
    paddingBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 14,
  },
  heroCard: {
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
  },
  activePreview: {
    height: 160,
    borderRadius: 18,
    padding: 14,
    justifyContent: "space-between",
    marginBottom: 14,
  },
  activeOverlayRow: {
    flexDirection: "row",
    gap: 10,
  },
  mockPanel: {
    backgroundColor: "rgba(255,255,255,0.22)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
    borderRadius: 14,
  },
  mockPanelWide: {
    flex: 1,
    height: 34,
  },
  mockPanelShort: {
    width: 74,
    height: 34,
  },
  mockCard: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.18)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    borderRadius: 14,
  },
  mockCardTall: {
    height: 72,
  },
  heroMetaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
  },
  heroLabel: {
    fontSize: 12,
    textTransform: "uppercase",
    fontWeight: "600",
    marginBottom: 4,
  },
  heroThemeName: {
    fontSize: 22,
    fontWeight: "bold",
  },
  heroVibe: {
    fontSize: 13,
    marginTop: 4,
  },
  pointsBadge: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  pointsBadgeText: {
    fontSize: 14,
    fontWeight: "700",
  },
  previewBanner: {
    marginTop: 14,
    borderRadius: 16,
    padding: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  previewBannerText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "600",
  },
  previewBannerBtn: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  previewBannerBtnText: {
    fontSize: 12,
    fontWeight: "800",
  },
  bandRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 14,
  },
  bandCard: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: "center",
  },
  bandTitle: {
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 2,
  },
  bandValue: {
    fontSize: 12,
    fontWeight: "600",
  },
  paletteCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
  },
  paletteHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
    gap: 12,
  },
  paletteTitle: {
    fontSize: 20,
    fontWeight: "bold",
  },
  paletteSubtitle: {
    fontSize: 13,
    marginTop: 4,
  },
  surpriseBtn: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  surpriseBtnText: {
    fontSize: 13,
    fontWeight: "700",
  },
  swatchGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  swatchWrap: {
    marginBottom: 2,
  },
  swatch: {
    borderRadius: 14,
    borderWidth: 2,
    justifyContent: "space-between",
    padding: 8,
  },
  selectedBadge: {
    minWidth: 28,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  selectedBadgeText: {
    color: "#FFFFFF",
    fontWeight: "900",
    fontSize: 10,
  },
  swatchFooter: {
    alignSelf: "flex-end",
    backgroundColor: "rgba(0,0,0,0.26)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  swatchLabel: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  highlightCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
  },
  highlightStrip: {
    height: 58,
    borderRadius: 14,
    marginBottom: 14,
  },
  highlightHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
    marginBottom: 12,
  },
  highlightName: {
    fontSize: 19,
    fontWeight: "bold",
    marginBottom: 4,
  },
  highlightDesc: {
    fontSize: 13,
    lineHeight: 18,
    maxWidth: 230,
  },
  priceBadge: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  priceBadgeText: {
    fontSize: 12,
    fontWeight: "700",
  },
  detailRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 14,
  },
  detailPill: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  detailPillText: {
    fontSize: 12,
    fontWeight: "700",
  },
  reviewInfoCard: {
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
  },
  reviewInfoTitle: {
    fontSize: 15,
    fontWeight: "800",
    marginBottom: 10,
  },
  reviewInfoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
    gap: 12,
  },
  reviewInfoLabel: {
    fontSize: 13,
  },
  reviewInfoValue: {
    fontSize: 13,
    fontWeight: "700",
    flexShrink: 1,
    textAlign: "right",
  },
  reviewWarning: {
    fontSize: 13,
    fontWeight: "700",
    marginTop: 4,
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
  },
  secondaryAction: {
    flex: 1,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
  },
  secondaryActionText: {
    fontSize: 15,
    fontWeight: "700",
  },
  primaryAction: {
    flex: 1.2,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
  },
  primaryActionText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
  infoCard: {
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    marginBottom: 14,
  },
  infoTitle: {
    fontSize: 17,
    fontWeight: "bold",
    marginBottom: 10,
  },
  infoLine: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 6,
  },
  guestBanner: {
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
  },
  guestText: {
    fontSize: 13,
    lineHeight: 20,
  },
});
