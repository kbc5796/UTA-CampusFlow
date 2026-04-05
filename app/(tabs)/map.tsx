import { AppBackground } from "@/components/app-background";
import { useAppTheme } from "@/components/app-theme-provider";
import { auth, db } from "@/firebase/firebase";
import {
  collection,
  onSnapshot,
  orderBy,
  query,
  where,
} from "firebase/firestore";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Easing,
  ScrollView,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import MapView, { Heatmap, Marker, PROVIDER_GOOGLE } from "react-native-maps";
import { UTA } from "../../constants/theme";

type FilterKey = "all" | "academic" | "student" | "dining";
type CampusLocation = {
  id: string;
  label: string;
  short: string;
  row: number;
  col: number;
  type: Exclude<FilterKey, "all">;
  hasFloors?: boolean;
  floors?: number[];
};
type CrowdLevel = "unknown" | "low" | "medium" | "high";
type CrowdData = {
  level: CrowdLevel;
  reportCount: number;
  noiseLevel: string;
};

const campusLocations: CampusLocation[] = [
  { id: "nedderman-hall", label: "Nedderman Hall", short: "NH", row: 0, col: 0, type: "academic" },
  { id: "ero-building", label: "ERB Building", short: "ERB", row: 0, col: 1, type: "academic" },
  { id: "woolf-hall", label: "Woolf Hall", short: "WH", row: 0, col: 2, type: "academic" },
  { id: "science-hall", label: "Science Hall", short: "SH", row: 1, col: 0, type: "academic" },
  { id: "life-science", label: "Life Science", short: "LS", row: 1, col: 1, type: "academic" },
  { id: "pickard-hall", label: "Pickard Hall", short: "PKH", row: 1, col: 2, type: "academic" },
  { id: "college-of-business", label: "College of Business", short: "COBA", row: 2, col: 0, type: "academic" },
  { id: "university-hall", label: "University Hall", short: "UH", row: 2, col: 1, type: "academic" },
  { id: "trimble-hall", label: "Trimble Hall", short: "TH", row: 2, col: 2, type: "academic" },
  { id: "university-center", label: "University Center", short: "UC", row: 3, col: 0, type: "student", hasFloors: false },
  { id: "central-library", label: "Central Library", short: "LIB", row: 3, col: 1, type: "student", hasFloors: true, floors: [1, 2, 3, 4, 5, 6] },
  { id: "mac-fitness", label: "MAC Fitness", short: "MAC", row: 3, col: 2, type: "student" },
  { id: "commons", label: "The Commons", short: "COM", row: 4, col: 0, type: "dining" },
  { id: "college-park-center", label: "College Park Center", short: "CPC", row: 4, col: 1, type: "student" },
  { id: "smart-hospital", label: "SMART Hospital", short: "SMRT", row: 4, col: 2, type: "academic" },
];

const campusMarkers = [
  {
    id: "nedderman-hall",
    title: "Nedderman Hall",
    coordinate: { latitude: 32.73232414728388, longitude: -97.11427682887216 },
  },  
  {
    id: "ero-building",
    title: "Engineering Research Building",
    coordinate: { latitude: 32.733409747443545, longitude: -97.11272154250182 },
  },
  {
    id: "woolf-hall",
    title: "Woolf Hall",
    coordinate: { latitude: 32.73152634617023, longitude: -97.11264915556725 },
  },
  {
    id: "science-hall",
    title: "Science Hall",
    coordinate: { latitude: 32.73054354218558, longitude: -97.11363918495864 },
  },
  {
    id: "life-science",
    title: "Life Science",
    coordinate: { latitude: 32.728686396014524, longitude: -97.11231535250118 },
  },
  {
    id: "pickard-hall",
    title: "Pickard Hall",
    coordinate: { latitude: 32.72903421499007, longitude: -97.1114049806393 },
  },
  {
    id: "college-of-business",
    title: "College of Business",
    coordinate: { latitude: 32.72972273211371, longitude: -97.11059318810737 },
  }, 
  {
    id: "university-hall",
    title: "University Hall",
    coordinate: { latitude: 32.72909961387194, longitude: -97.11390421051703 },
  }, 
  {
    id: "trimble-hall",
    title: "Trimble Hall",
    coordinate: { latitude: 32.72968848602892, longitude: -97.11171409756815 },
  }, 
  {
    id: "university-center",
    title: "EH Hereford University Center",
    coordinate: { latitude: 32.73168448874286, longitude: -97.11099911672139 },
  }, 
  {
    id: "central-library",
    title: "Central Library",
    coordinate: { latitude: 32.729718404681165, longitude: -97.1128425497474 },
  }, 
  {
    id: "mac-fitness",
    title: "MAC Fitness",
    coordinate: { latitude: 32.73200836183603, longitude: -97.11695477306283 },
  },  
  {
    id: "commons",
    title: "The Commons",
    coordinate: { latitude: 32.73280887562872, longitude: -97.11708298458836 },
  }, 
  {
    id: "college-park-center",
    title: "College Park Center",
    coordinate: { latitude: 32.730672415834, longitude: -97.10804151314355 },
  }, 
  {
    id: "smart-hospital",
    title: "SMART Hospital",
    coordinate: { latitude: 32.7273272403283, longitude: -97.1113246809804 },
  }, 
];

function crowdToColor(level: CrowdLevel): string {
  switch (level) {
    case "low":
      return UTA.green;
    case "medium":
      return UTA.yellow;
    case "high":
      return UTA.red;
    default:
      return UTA.gray200;
  }
}

function crowdToOpacity(level: CrowdLevel): number {
  switch (level) {
    case "low":
      return 0.55;
    case "medium":
      return 0.72;
    case "high":
      return 0.9;
    default:
      return 0.28;
  }
}

function crowdLabel(level: CrowdLevel): string {
  switch (level) {
    case "low":
      return "Quiet";
    case "medium":
      return "Moderate";
    case "high":
      return "Busy";
    default:
      return "No Data";
  }
}

function normalizeCrowdLevel(raw: string): "low" | "medium" | "high" {
  const value = raw.toLowerCase().trim();
  if (value.includes("high") || value.includes("crowded") || value.includes("busy")) return "high";
  if (value.includes("medium") || value.includes("moderate") || value.includes("mid")) return "medium";
  return "low";
}

function timeBasedEstimate(): CrowdLevel {
  const hour = new Date().getHours();
  const day = new Date().getDay();
  if (day === 0 || day === 6) return "low";
  if (hour >= 10 && hour <= 14) return "high";
  if ((hour >= 8 && hour < 10) || (hour > 14 && hour <= 18)) return "medium";
  return "low";
}

function PulsingDot({ color }: { color: string }) {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 4,
          duration: 900,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 900,
          easing: Easing.in(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [pulseAnim]);

  return (
    <View style={styles.pulseWrapper}>
      <Animated.View
        style={[
          styles.pulseRing,
          { backgroundColor: `${color}40`, transform: [{ scale: pulseAnim }] },
        ]}
      />
      <View style={[styles.pulseDot, { backgroundColor: color }]} />
    </View>
  );
}

export default function MapScreen() {
  const { palette } = useAppTheme();
  const user = auth.currentUser;
  const [crowdMap, setCrowdMap] = useState<Record<string, CrowdData>>({});
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterKey>("all");
  const [libraryFloor, setLibraryFloor] = useState(1);
  const [showHeatmap, setShowHeatmap] = useState(false);

  useEffect(() => {
    const threeHoursAgo = new Date();
    threeHoursAgo.setHours(threeHoursAgo.getHours() - 3);

    const reportQuery = query(
      collection(db, "campusReports"),
      where("createdAt", ">=", threeHoursAgo),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(reportQuery, (snapshot) => {
      const aggregated: Record<string, { crowds: string[]; noises: string[] }> = {};

      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const location = (data.location || "").toLowerCase().trim();
        if (!aggregated[location]) aggregated[location] = { crowds: [], noises: [] };
        if (data.crowdLevel) aggregated[location].crowds.push(data.crowdLevel);
        if (data.noiseLevel) aggregated[location].noises.push(data.noiseLevel);
      });

      const result: Record<string, CrowdData> = {};

      for (const location of campusLocations) {
        const matchKey = Object.keys(aggregated).find(
          (key) =>
            key.includes(location.label.toLowerCase()) ||
            key.includes(location.short.toLowerCase()) ||
            location.label.toLowerCase().includes(key)
        );

        if (matchKey && aggregated[matchKey].crowds.length > 0) {
          const crowds = aggregated[matchKey].crowds.map(normalizeCrowdLevel);
          const counts = { low: 0, medium: 0, high: 0 };
          crowds.forEach((crowd) => counts[crowd]++);
          const level = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0] as CrowdLevel;

          result[location.id] = {
            level,
            reportCount: crowds.length,
            noiseLevel: aggregated[matchKey].noises[0] || "Unknown",
          };
        }
      }

      setCrowdMap(result);
    });

    return unsubscribe;
  }, []);

  const filteredLocations = useMemo(() => {
    if (filter === "all") return campusLocations;
    return campusLocations.filter((location) => location.type === filter);
  }, [filter]);

  const rows = useMemo(() => {
    const grouped: Record<number, CampusLocation[]> = {};
    for (const location of filteredLocations) {
      if (!grouped[location.row]) grouped[location.row] = [];
      grouped[location.row].push(location);
    }

    return Object.entries(grouped)
      .sort(([a], [b]) => Number(a) - Number(b))
      .map(([, locations]) => locations.sort((a, b) => a.col - b.col));
  }, [filteredLocations]);

  const selected = selectedLocation
    ? campusLocations.find((location) => location.id === selectedLocation) ?? null
    : null;
  const selectedData = selectedLocation ? crowdMap[selectedLocation] : null;

  return (
    <AppBackground>
      <SafeAreaView style={{ flex: 1, backgroundColor: "transparent" }}>
      <ScrollView contentContainerStyle={[
        styles.container,
          { paddingTop: 50 } 
        ]}
          showsVerticalScrollIndicator={false}>
        <Text style={[styles.title, { color: palette.text }]}>Campus Heat Map</Text>
        <Text style={[styles.subtitle, { color: palette.mutedText }]}>
          Real-time crowd and noise trends from student reports
          {user?.isAnonymous ? " with guest view enabled." : "."}
        </Text>

        <View style={[styles.legend, { backgroundColor: palette.surface }]}>
          {[
            { color: UTA.gray200, label: "No Data" },
            { color: UTA.green, label: "Quiet" },
            { color: UTA.yellow, label: "Moderate" },
            { color: UTA.red, label: "Busy/Loud" },
          ].map((item) => (
            <View key={item.label} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: item.color }]} />
              <Text style={[styles.legendText, { color: palette.text }]}>{item.label}</Text>
            </View>
          ))}
        </View>

        <View style={styles.filterRow}>
          {(["all", "academic", "student", "dining"] as const).map((key) => (
            <TouchableOpacity
              key={key}
              style={[
                styles.filterTab,
                { backgroundColor: palette.surface },
                filter === key && [styles.filterTabActive, { backgroundColor: palette.accent }],
              ]}
              onPress={() => setFilter(key)}>
              <Text
                style={[
                  styles.filterText,
                  { color: palette.text },
                  filter === key && styles.filterTextActive,
                ]}>
                {key === "all"
                  ? "All"
                  : key === "academic"
                    ? "Academic"
                    : key === "student"
                      ? "Student"
                      : "Dining"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.gridContainer}>
          {rows.map((row, rowIdx) => (
            <View key={rowIdx} style={styles.gridRow}>
              {row.map((location) => {
                const data = crowdMap[location.id];
                const level = data?.level || timeBasedEstimate();
                const color = crowdToColor(level);
                const opacity = crowdToOpacity(level);
                const isSelected = selectedLocation === location.id;

                return (
                  <TouchableOpacity
                    key={location.id}
                    style={[
                      styles.gridCell,
                      { backgroundColor: color, opacity },
                      isSelected && [styles.gridCellSelected, { borderColor: palette.accent }],
                    ]}
                    onPress={() => setSelectedLocation(isSelected ? null : location.id)}
                    activeOpacity={0.65}>
                    {level === "high" && <PulsingDot color={UTA.red} />}
                    <Text style={styles.cellShort}>{location.short}</Text>
                    <Text style={styles.cellLabel}>{crowdLabel(level)}</Text>
                    {data && (
                      <Text style={styles.cellReports}>
                        {data.reportCount} report{data.reportCount !== 1 ? "s" : ""}
                      </Text>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}
        </View>

        {selected && (
          <View style={[styles.detailCard, { backgroundColor: palette.surface }]}>
            <Text style={[styles.detailTitle, { color: palette.text }]}>{selected.label}</Text>

            <View style={styles.detailRow}>
              <Text style={[styles.detailKey, { color: palette.text }]}>Crowd Level:</Text>
              <Text
                style={[
                  styles.detailValue,
                  { color: crowdToColor(selectedData?.level || timeBasedEstimate()) },
                ]}>
                {crowdLabel(selectedData?.level || timeBasedEstimate())}
              </Text>
            </View>

            {selectedData && (
              <>
                <View style={styles.detailRow}>
                  <Text style={[styles.detailKey, { color: palette.text }]}>Noise Level:</Text>
                  <Text style={[styles.detailValue, { color: palette.text }]}>{selectedData.noiseLevel}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={[styles.detailKey, { color: palette.text }]}>Reports (3h):</Text>
                  <Text style={[styles.detailValue, { color: palette.text }]}>{selectedData.reportCount}</Text>
                </View>
              </>
            )}

            {selected.hasFloors && (
              <View style={styles.floorSection}>
                <Text style={[styles.floorLabel, { color: palette.text }]}>Floor:</Text>
                <View style={styles.floorRow}>
                  {selected.floors?.map((floor) => (
                    <TouchableOpacity
                      key={floor}
                      style={[
                        styles.floorBtn,
                        { backgroundColor: palette.surfaceAlt },
                        libraryFloor === floor && [styles.floorBtnActive, { backgroundColor: palette.accent }],
                      ]}
                      onPress={() => setLibraryFloor(floor)}>
                      <Text
                        style={[
                          styles.floorBtnText,
                          { color: palette.text },
                          libraryFloor === floor && styles.floorBtnTextActive,
                        ]}>
                        {floor}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Text style={[styles.floorNote, { color: palette.mutedText }]}>
                  Floor {libraryFloor} data shown from crowd reports mentioning this floor
                </Text>
              </View>
            )}

            {!selectedData && (
              <Text style={[styles.detailNote, { color: palette.mutedText }]}>
                No recent reports yet. This card is showing a time-based estimate.
              </Text>
            )}
          </View>
        )}

        <TouchableOpacity
          style={[styles.heatmapToggle, { backgroundColor: palette.accent }]}
          onPress={() => setShowHeatmap((value) => !value)}>
          <Text style={styles.heatmapToggleText}>
            {showHeatmap ? "Hide Campus Heatmap" : "View Campus Heatmap"}
          </Text>
        </TouchableOpacity>

        {showHeatmap && (
        <View style={styles.fullMapContainer}>
          <MapView
            provider={PROVIDER_GOOGLE}
            style={{ flex: 1 }}
            initialRegion={{
              latitude: 32.7303,
              longitude: -97.114,
              latitudeDelta: 0.01,
              longitudeDelta: 0.01,
            }}
          >
            {/* Heatmap */}
            <Heatmap
              points={campusMarkers.map((location) => ({
                latitude: location.coordinate.latitude,
                longitude: location.coordinate.longitude,
                weight: (crowdMap[location.id]?.reportCount || 0) + 1,
              }))}
              radius={100}
              opacity={0.7}
              gradient={{
                colors: ["#00ff00", "#ffff00", "#ff0000"],
                startPoints: [0.1, 0.5, 1],
                colorMapSize: 256,
              }}
            />

            {/* Markers colored by crowd level */}
            {campusMarkers.map((location) => {
              const level = crowdMap[location.id]?.level || timeBasedEstimate();
              return (
                <Marker
                  key={location.id}
                  coordinate={location.coordinate}
                  title={location.title}
                  description={`${crowdLabel(level)} (${crowdMap[location.id]?.reportCount || 0} reports)`}
                  pinColor={crowdToColor(level)} // color based on crowd level
                />
              );
            })}
        </MapView>
      </View>
    )}
      </ScrollView>
      </SafeAreaView>
    </AppBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingBottom: 36,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    marginBottom: 16,
  },
  legend: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: 16,
    borderRadius: 12,
    paddingVertical: 12,
  },
  legendItem: { flexDirection: "row", alignItems: "center" },
  legendDot: { width: 12, height: 12, borderRadius: 6, marginRight: 6 },
  legendText: { fontSize: 12 },
  filterRow: {
    flexDirection: "row",
    marginBottom: 16,
    justifyContent: "space-between",
  },
  filterTab: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  filterTabActive: {},
  filterText: { fontSize: 12 },
  filterTextActive: { color: "#FFFFFF" },
  gridContainer: { marginBottom: 16 },
  gridRow: { flexDirection: "row", marginBottom: 8 },
  gridCell: {
    flex: 1,
    marginHorizontal: 4,
    padding: 6,
    borderRadius: 8,
    alignItems: "center",
  },
  gridCellSelected: {
    borderWidth: 2,
  },
  cellShort: { fontWeight: "bold" },
  cellLabel: { fontSize: 10 },
  cellReports: { fontSize: 10, color: "#333333" },
  pulseWrapper: { position: "absolute", top: 6, left: 6 },
  pulseRing: {
    width: 20,
    height: 20,
    borderRadius: 10,
    position: "absolute",
  },
  pulseDot: { width: 12, height: 12, borderRadius: 6 },
  detailCard: {
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  detailTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 6,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  detailKey: { fontWeight: "600" },
  detailValue: { fontWeight: "600" },
  floorSection: { marginTop: 8 },
  floorLabel: { fontSize: 12, fontWeight: "600", marginBottom: 4 },
  floorRow: { flexDirection: "row" },
  floorBtn: {
    padding: 6,
    borderRadius: 6,
    marginRight: 4,
  },
  floorBtnActive: {},
  floorBtnText: { fontSize: 12 },
  floorBtnTextActive: { color: "#FFFFFF" },
  floorNote: { fontSize: 10, marginTop: 4 },
  detailNote: { fontSize: 12, marginTop: 4 },
  heatmapToggle: {
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    marginVertical: 12,
  },
  heatmapToggleText: { color: "#FFFFFF", fontWeight: "bold" },
  fullMapContainer: {
    height: 400,
    borderRadius: 14,
    overflow: "hidden",
    marginBottom: 16,
  },
});
