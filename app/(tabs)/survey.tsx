import { AppBackground } from "@/components/app-background";
import { useAppTheme } from "@/components/app-theme-provider";
import { buildDefaultUserProfile } from "@/firebase/user-profile";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import React, { useState } from "react";
import {
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { auth, db } from "../../firebase/firebase";

export default function SurveyScreen() {
  const { palette } = useAppTheme();
  const [location, setLocation] = useState("");
  const [noiseLevel, setNoiseLevel] = useState("");
  const [crowdLevel, setCrowdLevel] = useState("");

  const user = auth.currentUser;
  const isGuest = user?.isAnonymous;

  const handleSubmit = async () => {
    if (isGuest || !user) {
      Alert.alert("Only registered users can submit surveys.");
      return;
    }

    if (!location || !noiseLevel || !crowdLevel) {
      Alert.alert("Please fill in all fields");
      return;
    }

    try {
      const userRef = doc(db, "users", user.uid);
      const userSnap = await getDoc(userRef);

      let lastReportTime: Date | null = null;
      let currentPoints = 0;

      if (userSnap.exists()) {
        const data = userSnap.data();
        lastReportTime = data.lastReportTime?.toDate() || null;
        currentPoints = data.points || 0;
      } else {
        await setDoc(userRef, buildDefaultUserProfile({ lastReportTime: null }));
      }

      const now = new Date();
      if (lastReportTime && now.getTime() - lastReportTime.getTime() < 30 * 60 * 1000) {
        const minutesLeft = Math.ceil(
          (30 * 60 * 1000 - (now.getTime() - lastReportTime.getTime())) / 60000
        );
        Alert.alert(`Please wait ${minutesLeft} more minutes before submitting again.`);
        return;
      }

      await addDoc(collection(db, "campusReports"), {
        location,
        noiseLevel,
        crowdLevel,
        createdAt: serverTimestamp(),
        userId: user.uid,
      });

      await updateDoc(userRef, {
        lastReportTime: serverTimestamp(),
        points: currentPoints + 10,
      });

      Alert.alert("Report submitted! You earned 10 points 🎉");
      setLocation("");
      setNoiseLevel("");
      setCrowdLevel("");
    } catch (error) {
      console.error("Error submitting report:", error);
      Alert.alert("Failed to submit report");
    }
  };

  return (
    <AppBackground>
      <View style={styles.container}>
        <Text style={[styles.title, { color: palette.text }]}>Campus Activity Survey</Text>
        <Text style={[styles.subtitle, { color: palette.mutedText }]}>
          Submit a quick report and earn 10 MavPoints toward new background themes.
        </Text>

        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: palette.inputBackground,
              borderColor: palette.border,
              color: palette.text,
            },
          ]}
          placeholder="Location (e.g., Library Floor 2)"
          placeholderTextColor={palette.mutedText}
          value={location}
          onChangeText={setLocation}
        />
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: palette.inputBackground,
              borderColor: palette.border,
              color: palette.text,
            },
          ]}
          placeholder="Noise Level (Quiet, Moderate, Social)"
          placeholderTextColor={palette.mutedText}
          value={noiseLevel}
          onChangeText={setNoiseLevel}
        />
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: palette.inputBackground,
              borderColor: palette.border,
              color: palette.text,
            },
          ]}
          placeholder="Crowd Level (Low, Medium, High)"
          placeholderTextColor={palette.mutedText}
          value={crowdLevel}
          onChangeText={setCrowdLevel}
        />

        <TouchableOpacity
          style={[
            styles.submitBtn,
            {
              backgroundColor: isGuest ? palette.mutedText : palette.accent,
            },
          ]}
          onPress={handleSubmit}
          disabled={isGuest}>
          <Text style={styles.submitBtnText}>Submit Report</Text>
        </TouchableOpacity>

        {isGuest && (
          <Text style={[styles.note, { color: palette.mutedText }]}>
            Only registered users can submit surveys.
          </Text>
        )}
      </View>
    </AppBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 10,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 20,
  },
  input: {
    height: 50,
    borderWidth: 1,
    borderRadius: 8,
    marginBottom: 15,
    paddingHorizontal: 10,
  },
  submitBtn: {
    marginTop: 10,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  submitBtnText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 16,
  },
  note: {
    marginTop: 10,
    textAlign: "center",
    fontStyle: "italic",
  },
});
