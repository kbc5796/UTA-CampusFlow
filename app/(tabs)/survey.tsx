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
  TouchableOpacity,
  View,
  FlatList,
  Modal,
} from "react-native";
import { auth, db } from "../../firebase/firebase";

const campusLocations = [
  { id: "nedderman-hall", label: "Nedderman Hall" },
  { id: "ero-building", label: "ERB Building" },
  { id: "woolf-hall", label: "Woolf Hall" },
  { id: "science-hall", label: "Science Hall" },
  { id: "life-science", label: "Life Science" },
  { id: "pickard-hall", label: "Pickard Hall" },
  { id: "college-of-business", label: "College of Business" },
  { id: "university-hall", label: "University Hall" },
  { id: "trimble-hall", label: "Trimble Hall" },
  { id: "university-center", label: "University Center" },
  {
    id: "central-library",
    label: "Central Library",
    floors: [1, 2, 3, 4, 5, 6],
  },
  { id: "mac-fitness", label: "MAC Fitness" },
  { id: "commons", label: "The Commons" },
  { id: "college-park-center", label: "College Park Center" },
  { id: "smart-hospital", label: "SMART Hospital" },
];

const noiseLevels = ["Quiet", "Moderate", "Social"];
const crowdLevels = ["Low", "Medium", "High"];

export default function SurveyScreen() {
  const { palette } = useAppTheme();
  const [location, setLocation] = useState("");
  const [floor, setFloor] = useState<number | null>(null);
  const [noiseLevel, setNoiseLevel] = useState("");
  const [crowdLevel, setCrowdLevel] = useState("");

  const [locationModalVisible, setLocationModalVisible] = useState(false);
  const [floorModalVisible, setFloorModalVisible] = useState(false);
  const [noiseModalVisible, setNoiseModalVisible] = useState(false);
  const [crowdModalVisible, setCrowdModalVisible] = useState(false);

  const user = auth.currentUser;
  const isGuest = user?.isAnonymous;

  const selectedLocation = campusLocations.find((loc) => loc.id === location);

  const handleSubmit = async () => {
    if (isGuest || !user) {
      Alert.alert("Only registered users can submit surveys.");
      return;
    }

    if (!location || !noiseLevel || !crowdLevel) {
      Alert.alert("Please fill in all fields");
      return;
    }

    const fullLocation =
      selectedLocation?.floors && floor
        ? `${selectedLocation.label} Floor ${floor}`
        : selectedLocation?.label;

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
        location: fullLocation,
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
      setFloor(null);
      setNoiseLevel("");
      setCrowdLevel("");
    } catch (error) {
      console.error("Error submitting report:", error);
      Alert.alert("Failed to submit report");
    }
  };

  const renderModal = (visible, setVisible, options: any[], value, setValue, title) => (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.modalContainer}>
        <View style={[styles.modalContent, { backgroundColor: palette.inputBackground }]}>
          <Text style={[styles.modalTitle, { color: palette.text }]}>{title}</Text>
          <FlatList
              data={options}
              keyExtractor={(item) => {
                if (typeof item === "string" || typeof item === "number") return item.toString();
                return item.id;
              }}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => {
                    setValue(typeof item === "object" && item.id ? item.id : item);
                    setVisible(false);
                  }}
                  style={styles.modalItem}
                >
                  <Text style={{ color: palette.text }}>
                    {typeof item === "string" || typeof item === "number"
                      ? item
                      : item.label || `Floor ${item}`}
                  </Text>
                </TouchableOpacity>
              )}
            />
          <TouchableOpacity onPress={() => setVisible(false)} style={styles.modalClose}>
            <Text style={{ color: palette.accent }}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  return (
    <AppBackground>
      <View style={styles.container}>
        <Text style={[styles.title, { color: palette.text }]}>Campus Activity Survey</Text>
        <Text style={[styles.subtitle, { color: palette.mutedText }]}>
          Submit a quick report and earn 10 MavPoints toward new background themes.
        </Text>

        {/* Location */}
        <TouchableOpacity
          style={[styles.dropdown, { backgroundColor: palette.inputBackground, borderColor: palette.border }]}
          onPress={() => setLocationModalVisible(true)}
        >
          <Text style={{ color: palette.text }}>
            {selectedLocation ? selectedLocation.label : "Select location..."}
          </Text>
        </TouchableOpacity>

        {/* Floor */}
        {selectedLocation?.floors && (
          <TouchableOpacity
            style={[styles.dropdown, { backgroundColor: palette.inputBackground, borderColor: palette.border }]}
            onPress={() => setFloorModalVisible(true)}
          >
            <Text style={{ color: palette.text }}>
              {floor ? `Floor ${floor}` : "Select floor..."}
            </Text>
          </TouchableOpacity>
        )}

        {/* Noise */}
        <TouchableOpacity
          style={[styles.dropdown, { backgroundColor: palette.inputBackground, borderColor: palette.border }]}
          onPress={() => setNoiseModalVisible(true)}
        >
          <Text style={{ color: palette.text }}>{noiseLevel || "Select noise level..."}</Text>
        </TouchableOpacity>

        {/* Crowd */}
        <TouchableOpacity
          style={[styles.dropdown, { backgroundColor: palette.inputBackground, borderColor: palette.border }]}
          onPress={() => setCrowdModalVisible(true)}
        >
          <Text style={{ color: palette.text }}>{crowdLevel || "Select crowd level..."}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.submitBtn, { backgroundColor: isGuest ? palette.mutedText : palette.accent }]}
          onPress={handleSubmit}
          disabled={isGuest}
        >
          <Text style={styles.submitBtnText}>Submit Report</Text>
        </TouchableOpacity>

        {isGuest && (
          <Text style={[styles.note, { color: palette.mutedText }]}>
            Only registered users can submit surveys.
          </Text>
        )}

        {/* Modals */}
        {renderModal(locationModalVisible, setLocationModalVisible, campusLocations, location, setLocation, "Select Location")}
        {selectedLocation?.floors &&
          renderModal(floorModalVisible, setFloorModalVisible, selectedLocation.floors, floor, setFloor, "Select Floor")}
        {renderModal(noiseModalVisible, setNoiseModalVisible, noiseLevels, noiseLevel, setNoiseLevel, "Select Noise Level")}
        {renderModal(crowdModalVisible, setCrowdModalVisible, crowdLevels, crowdLevel, setCrowdLevel, "Select Crowd Level")}
      </View>
    </AppBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 20 },
  title: { fontSize: 24, fontWeight: "bold", marginBottom: 10, textAlign: "center" },
  subtitle: { fontSize: 14, textAlign: "center", lineHeight: 20, marginBottom: 20 },
  dropdown: { height: 50, borderWidth: 1, borderRadius: 8, marginBottom: 15, justifyContent: "center", paddingHorizontal: 10 },
  submitBtn: { marginTop: 10, paddingVertical: 14, borderRadius: 12, alignItems: "center" },
  submitBtnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  note: { marginTop: 10, textAlign: "center", fontStyle: "italic" },
  modalContainer: { flex: 1, justifyContent: "center", backgroundColor: "rgba(0,0,0,0.5)" },
  modalContent: { margin: 20, borderRadius: 12, padding: 20, maxHeight: "80%" },
  modalTitle: { fontSize: 18, fontWeight: "bold", marginBottom: 10, textAlign: "center" },
  modalItem: { paddingVertical: 10 },
  modalClose: { marginTop: 10, alignItems: "center" },
});