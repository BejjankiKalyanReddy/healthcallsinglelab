import React, { useEffect, useState } from "react";
import {
  View,
  TouchableOpacity,
  Text,
  ScrollView,
  StyleSheet,
  TextInput,
  ActivityIndicator,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { useDefaultLocPincodeStore } from "../../scripts/store";
import { Ionicons, MaterialIcons, MaterialCommunityIcons, FontAwesome } from "@expo/vector-icons";
import Constants from "expo-constants";

export default function Labs() {
  const backendApi = Constants.expoConfig?.extra?.backendIp;
  const router = useRouter();

  const [labs, setLabs] = useState([]);
  const [labLocations, setLabLocations] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // 'all', 'open'
  const [highlightedLabId, setHighlightedLabId] = useState(null);

  const { defaultPincode } = useDefaultLocPincodeStore();

  const fetchLabs = async () => {
    const activePincode = defaultPincode || "504102";
    try {
      setLoading(true);
      const [labRes, locationRes] = await Promise.all([
        fetch(`http://${backendApi}/api/lab/bypincode/${activePincode}`),
        fetch(`http://${backendApi}/api/lab-locations/bypincode/${activePincode}`),
      ]);

      if (!labRes.ok || !locationRes.ok) {
        console.error("Error fetching labs: server returned error status");
        return;
      }

      const [labsData, locData] = await Promise.all([
        labRes.json(),
        locationRes.json(),
      ]);

      setLabs(Array.isArray(labsData) ? labsData : []);
      setLabLocations(Array.isArray(locData) ? locData : []);
    } catch (error) {
      console.error("Error fetching labs:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLabs();
  }, [defaultPincode, backendApi]);

  // Filtering calculations
  const getFilteredLabs = () => {
    let result = labs;

    // Search query filter
    if (searchQuery.trim().length > 0) {
      const q = searchQuery.toLowerCase();
      result = result.filter((l) => l.labName?.toLowerCase().includes(q));
    }

    // Status filter
    if (statusFilter === "open") {
      result = result.filter((l) => l.labStatus?.toLowerCase() === "open");
    }

    return result;
  };

  const filteredLabs = getFilteredLabs();

  // Positions on mock visual map grid (absolute positions on canvas)
  const mapPositions = [
    { left: "20%", top: "25%" },
    { left: "75%", top: "20%" },
    { left: "62%", top: "65%" },
    { left: "15%", top: "70%" },
  ];

  return (
    <View style={styles.container}>
      {/* 1. Header with Pincode and Search */}
      <View style={styles.topBar}>
        <View style={styles.topBarHeader}>
          <Text style={styles.headerTitle}>Partner Laboratories</Text>
          <View style={styles.pincodeContainer}>
            <Ionicons name="location" size={13} color="#0ea5e9" style={{ marginRight: 4 }} />
            <Text style={styles.pincodeText}>PIN: {defaultPincode || "N/A"}</Text>
          </View>
        </View>

        <View style={styles.searchWrapper}>
          <Ionicons name="search" size={18} color="#94a3b8" style={{ marginRight: 8 }} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search partnered labs by name..."
            placeholderTextColor="#94a3b8"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery("")}>
              <Ionicons name="close-circle" size={18} color="#cbd5e1" />
            </TouchableOpacity>
          )}
        </View>

        {/* Status filters toggles */}
        <View style={styles.filterRow}>
          <TouchableOpacity
            style={[styles.filterBtn, statusFilter === "all" && styles.filterBtnActive]}
            onPress={() => setStatusFilter("all")}
          >
            <Text style={[styles.filterBtnText, statusFilter === "all" && styles.filterBtnTextActive]}>
              All Partner Labs ({labs.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterBtn, statusFilter === "open" && styles.filterBtnActive]}
            onPress={() => setStatusFilter("open")}
          >
            <Text style={[styles.filterBtnText, statusFilter === "open" && styles.filterBtnTextActive]}>
              Open Now
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Main content scroll */}
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#0ea5e9" />
          <Text style={styles.loadingText}>Locating diagnostic labs...</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          
          {/* 2. Interactive Mock Map Canvas */}
          <View style={styles.mapCard}>
            <View style={styles.mapHeader}>
              <Text style={styles.mapTitle}>Interactive Lab Locator Map</Text>
              <Text style={styles.mapSubtitle}>Tap on any pin marker to locate in directory</Text>
            </View>

            <View style={styles.mapCanvas}>
              {/* Grid Canvas Lines */}
              <View style={styles.mapGridLineH1} />
              <View style={styles.mapGridLineH2} />
              <View style={styles.mapGridLineV1} />
              <View style={styles.mapGridLineV2} />

              {/* User marker pin (Center) */}
              <View style={styles.userMarkerPin}>
                <View style={styles.userMarkerDot} />
                <View style={styles.userMarkerPulse} />
                <Text style={styles.userMarkerLabel}>You</Text>
              </View>

              {/* Dynamic Coordinate Mapped pins */}
              {filteredLabs.map((lab, idx) => {
                const pos = mapPositions[idx % mapPositions.length];
                const isHighlighted = highlightedLabId === lab.labId;

                return (
                  <TouchableOpacity
                    key={lab.labId}
                    style={[
                      styles.labMarkerPin,
                      { left: pos.left, top: pos.top },
                      isHighlighted && styles.labMarkerHighlighted,
                    ]}
                    onPress={() => {
                      setHighlightedLabId(lab.labId === highlightedLabId ? null : lab.labId);
                    }}
                  >
                    <Ionicons
                      name="location"
                      size={isHighlighted ? 28 : 22}
                      color={isHighlighted ? "#f43f5e" : "#0ea5e9"}
                    />
                    <View style={styles.labMarkerLabelBox}>
                      <Text style={styles.labMarkerLabel} numberOfLines={1}>{lab.labName.split(" ")[0]}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* 3. Labs Directory Listings */}
          <Text style={styles.sectionTitle}>Lab Listings Directory ({filteredLabs.length})</Text>

          {filteredLabs.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="map-outline" size={48} color="#cbd5e1" />
              <Text style={styles.emptyTitle}>No Partner Labs Found</Text>
              <Text style={styles.emptyDesc}>
                We couldn&apos;t locate diagnostic laboratories near your active location pincode. Please select another pincode.
              </Text>
            </View>
          ) : (
            filteredLabs.map((lab) => {
              const currentLabLocation = labLocations.find(
                (location) => String(location.lab_id) === String(lab.lab_id)
              );

              const isOpen = lab.labStatus?.toLowerCase() === "open";
              const isHighlighted = highlightedLabId === lab.labId;

              // Mock distances and review counts
              const mockDist = currentLabLocation?.latitude ? (Math.round((currentLabLocation.latitude - 18.0) * 10) / 10 + 1.2) : 1.8;
              const mockStars = 4.8;
              const mockReviewCount = 220 + (lab.labId % 50);

              return (
                <TouchableOpacity
                  key={lab.labId}
                  style={[styles.labCard, isHighlighted && styles.labCardHighlighted]}
                  activeOpacity={0.8}
                  onPress={() =>
                    router.push({
                      pathname: "/(tabs)/TestsByLab",
                      params: { labId: lab.labId },
                    })
                  }
                >
                  <View style={styles.labCardHeader}>
                    <View style={styles.labAvatar}>
                      <MaterialIcons name="local-hospital" size={20} color="#0ea5e9" />
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text style={styles.labNameText}>{lab.labName}</Text>
                      <View style={{ flexDirection: "row", alignItems: "center", marginTop: 4 }}>
                        <View style={[styles.statusBadge, isOpen ? styles.badgeOpen : styles.badgeClosed]}>
                          <Text style={[styles.statusBadgeText, isOpen ? styles.textOpen : styles.textClosed]}>
                            {lab.labStatus}
                          </Text>
                        </View>
                        <Text style={styles.distanceText}>📍 {mockDist} km away</Text>
                      </View>
                    </View>

                    <Ionicons name="chevron-forward" size={20} color="#cbd5e1" />
                  </View>

                  <View style={styles.divider} />

                  {/* Accreditations Badges and Ratings Row */}
                  <View style={styles.accreditRow}>
                    <View style={styles.ratingBox}>
                      <Ionicons name="star" size={14} color="#eab308" style={{ marginRight: 4 }} />
                      <Text style={styles.ratingText}>
                        {mockStars} ({mockReviewCount} reviews)
                      </Text>
                    </View>
                    <View style={styles.badgeRow}>
                      <Text style={styles.accreditLabel}>NABL</Text>
                      <Text style={styles.accreditLabel}>ISO</Text>
                    </View>
                  </View>

                  {/* Address Details */}
                  {currentLabLocation && (
                    <View style={styles.addressRow}>
                      <Ionicons name="map-outline" size={14} color="#64748b" style={{ marginRight: 6 }} />
                      <Text style={styles.addressText} numberOfLines={2}>
                        {currentLabLocation.addressLine1}
                        {currentLabLocation.addressLine2 ? `, ${currentLabLocation.addressLine2}` : ""}
                        {`, ${currentLabLocation.city}`}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  topBar: {
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
    paddingHorizontal: 16,
    paddingTop: Platform.OS === "ios" ? 50 : 20,
    paddingBottom: 12,
  },
  topBarHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1e293b",
  },
  pincodeContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f0f9ff",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  pincodeText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#0ea5e9",
  },
  searchWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f1f5f9",
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 40,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: "#1e293b",
    fontWeight: "500",
  },
  filterRow: {
    flexDirection: "row",
    marginTop: 4,
  },
  filterBtn: {
    backgroundColor: "#f1f5f9",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: "transparent",
  },
  filterBtnActive: {
    backgroundColor: "#f0f9ff",
    borderColor: "#0ea5e9",
  },
  filterBtnText: {
    fontSize: 11,
    color: "#475569",
    fontWeight: "600",
  },
  filterBtnTextActive: {
    color: "#0ea5e9",
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  loadingText: {
    marginTop: 12,
    color: "#64748b",
    fontSize: 15,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 32,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#475569",
    marginTop: 16,
  },
  emptyDesc: {
    fontSize: 13,
    color: "#64748b",
    textAlign: "center",
    marginTop: 6,
    lineHeight: 18,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  mapCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 14,
    marginBottom: 20,
  },
  mapHeader: {
    marginBottom: 12,
  },
  mapTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1e293b",
  },
  mapSubtitle: {
    fontSize: 10,
    color: "#64748b",
    marginTop: 1,
  },
  mapCanvas: {
    height: 180,
    backgroundColor: "#e0f2fe",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#bae6fd",
    position: "relative",
    overflow: "hidden",
  },
  mapGridLineH1: {
    position: "absolute",
    top: "33%",
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: "rgba(14, 165, 233, 0.15)",
  },
  mapGridLineH2: {
    position: "absolute",
    top: "66%",
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: "rgba(14, 165, 233, 0.15)",
  },
  mapGridLineV1: {
    position: "absolute",
    left: "33%",
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: "rgba(14, 165, 233, 0.15)",
  },
  mapGridLineV2: {
    position: "absolute",
    left: "66%",
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: "rgba(14, 165, 233, 0.15)",
  },
  userMarkerPin: {
    position: "absolute",
    left: "50%",
    top: "50%",
    marginLeft: -12,
    marginTop: -12,
    alignItems: "center",
    zIndex: 5,
  },
  userMarkerDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#0ea5e9",
    borderWidth: 2,
    borderColor: "#fff",
    zIndex: 2,
  },
  userMarkerPulse: {
    position: "absolute",
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(14, 165, 233, 0.25)",
    top: -6,
    left: -6,
    zIndex: 1,
  },
  userMarkerLabel: {
    fontSize: 9,
    fontWeight: "700",
    color: "#0369a1",
    marginTop: 2,
  },
  labMarkerPin: {
    position: "absolute",
    alignItems: "center",
    zIndex: 4,
  },
  labMarkerHighlighted: {
    zIndex: 6,
    transform: [{ scale: 1.15 }],
  },
  labMarkerLabelBox: {
    backgroundColor: "#fff",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    marginTop: -2,
  },
  labMarkerLabel: {
    fontSize: 8,
    fontWeight: "600",
    color: "#334155",
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1e293b",
    marginBottom: 12,
  },
  emptyResultsCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 24,
    alignItems: "center",
  },
  emptyResultsText: {
    fontSize: 12,
    color: "#64748b",
  },
  labCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 16,
    marginBottom: 12,
  },
  labCardHighlighted: {
    borderColor: "#0ea5e9",
    borderWidth: 2,
    shadowColor: "#0ea5e9",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  labCardHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  labAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#e0f2fe",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  labNameText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1e293b",
  },
  statusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    alignSelf: "flex-start",
    marginRight: 8,
  },
  badgeOpen: {
    backgroundColor: "#f0fdf4",
  },
  badgeClosed: {
    backgroundColor: "#fee2e2",
  },
  statusBadgeText: {
    fontSize: 9,
    fontWeight: "700",
  },
  textOpen: {
    color: "#16a34a",
  },
  textClosed: {
    color: "#ef4444",
  },
  distanceText: {
    fontSize: 11,
    color: "#64748b",
    fontWeight: "500",
  },
  divider: {
    height: 1,
    backgroundColor: "#f1f5f9",
    marginVertical: 12,
  },
  accreditRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  ratingBox: {
    flexDirection: "row",
    alignItems: "center",
  },
  ratingText: {
    fontSize: 12,
    color: "#475569",
    fontWeight: "600",
  },
  badgeRow: {
    flexDirection: "row",
  },
  accreditLabel: {
    fontSize: 9,
    color: "#0369a1",
    backgroundColor: "#e0f2fe",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    fontWeight: "700",
    marginLeft: 6,
  },
  addressRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  addressText: {
    fontSize: 12,
    color: "#64748b",
    lineHeight: 16,
    flex: 1,
  },
});
