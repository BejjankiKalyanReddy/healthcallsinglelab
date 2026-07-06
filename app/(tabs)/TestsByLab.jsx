import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  Modal,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  ScrollView,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useDefaultLocPincodeStore, useCartStore, useLabIdStore, useLanguageStore } from "../../scripts/store";
import { t, tTest } from "../../scripts/localization";
import TestCard from "../../components/TestCard";
import Constants from "expo-constants";
import { MaterialIcons, Ionicons } from "@expo/vector-icons";

export default function TestsByLab() {
  const backendApi = Constants.expoConfig?.extra?.backendIp;
  const { labId } = useLocalSearchParams();
  const { defaultPincode } = useDefaultLocPincodeStore();
  const addToCart = useCartStore((state) => state.addToCart);
  const setSelectedLab = useCartStore((state) => state.setSelectedLab);
  const { setLabId } = useLabIdStore();
  const { language } = useLanguageStore();

  const [lab, setLab] = useState(null);
  const [labLocation, setLabLocation] = useState(null);
  const [tests, setTests] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTest, setSelectedTest] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (labId) {
      setLabId(labId);
    }
  }, [labId]);

  useEffect(() => {
    const fetchData = async () => {
      if (!defaultPincode) {
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const [testsRes, labsRes, locsRes] = await Promise.all([
          fetch(`http://${backendApi}/api/test/bypincode/${defaultPincode}`),
          fetch(`http://${backendApi}/api/lab/bypincode/${defaultPincode}`),
          fetch(`http://${backendApi}/api/lab-locations/bypincode/${defaultPincode}`),
        ]);

        if (!testsRes.ok || !labsRes.ok || !locsRes.ok) {
          console.error("Error fetching data: server returned error status");
          return;
        }

        const [testsData, labsData, locsData] = await Promise.all([
          testsRes.json(),
          labsRes.json(),
          locsRes.json(),
        ]);

        // Find current lab
        const currentLab = labsData.find((l) => l.lab_id == labId || l.labId == labId);
        setLab(currentLab || null);
        if (currentLab) {
          setSelectedLab(currentLab);
        }

        // Find current lab location
        const currentLoc = locsData.find((l) => l.lab_id == labId || l.labId == labId);
        setLabLocation(currentLoc || null);

        // Filter tests for this lab
        const labTests = testsData.filter((t) => t.labId == labId);
        setTests(labTests);
      } catch (err) {
        console.error("Error fetching data:", err);
      } finally {
        setLoading(false);
      }
    };

    if (labId) {
      fetchData();
    }
  }, [defaultPincode, labId]);

  // Filter tests by search query
  const filteredTests = tests.filter((t) =>
    t.testName?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getLabName = () => {
    return lab ? lab.labName : "Unknown Lab";
  };

  return (
    <View style={styles.container}>
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#0ea5e9" />
          <Text style={styles.loadingText}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "పరీక్షల కేటలాగ్ లోడ్ అవుతోంది..." : "Loading tests catalog..."}</Text>
        </View>
      ) : (
        <FlatList
          data={filteredTests}
          keyExtractor={(item, index) => item.testId?.toString() || index.toString()}
          ListHeaderComponent={
            <View>
              {/* Premium Lab Banner */}
              <View style={styles.labBanner}>
                <View style={styles.bannerContent}>
                  <View style={styles.labIconContainer}>
                    <MaterialIcons name="local-hospital" size={32} color="#fff" />
                  </View>
                  <View style={styles.labInfo}>
                    <Text style={styles.labTitle}>{lab ? lab.labName : (t("fasting_req", language) === "ఉపవాసం అవసరం" ? "ల్యాబ్ లోడ్ అవుతోంది..." : "Loading Lab...")}</Text>
                    {labLocation ? (
                      <View style={styles.address}>
                        <Text style={styles.addressText} numberOfLines={2}>
                          📍 {labLocation.addressLine1}
                          {labLocation.addressLine2 ? `, ${labLocation.addressLine2}` : ""}
                        </Text>
                        <Text style={styles.cityText}>{labLocation.city}</Text>
                      </View>
                    ) : (
                      <Text style={styles.addressText}>📍 {t("fasting_req", language) === "ఉపవాసం అవసరం" ? "చిరునామా నమోదు చేయబడలేదు" : "Address not registered"}</Text>
                    )}
                  </View>
                </View>
                <View style={styles.messageContainer}>
                  <Text style={styles.message}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "🎁 అన్ని పరీక్షల బుకింగ్‌లపై 50% తగ్గింపు" : "🎁 Flat 50% OFF on all booking tests"}</Text>
                </View>
              </View>

              {/* Search Bar */}
              <View style={styles.searchContainer}>
                <MaterialIcons name="search" size={20} color="#94a3b8" style={styles.searchIcon} />
                <TextInput
                  style={styles.searchInput}
                  placeholder={t("search_catalog_placeholder", language)}
                  placeholderTextColor="#94a3b8"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
              </View>

              <Text style={styles.testCount}>{filteredTests.length} {t("fasting_req", language) === "ఉపవాసం అవసరం" ? "పరీక్షలు అందుబాటులో ఉన్నాయి" : "Tests Available"}</Text>
            </View>
          }
          renderItem={({ item }) => (
            <TestCard
              item={item}
              getLabName={getLabName}
              language={language}
              onShowAll={(test) => {
                setSelectedTest(test);
                setShowModal(true);
              }}
            />
          )}
          contentContainerStyle={styles.testList}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Show Details Modal */}
      {selectedTest && (
        <Modal
          visible={showModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{tTest(selectedTest.testName, language)}</Text>
                <TouchableOpacity onPress={() => setShowModal(false)} style={styles.modalCloseBtn}>
                  <Ionicons name="close" size={20} color="#64748b" />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalScrollBody} showsVerticalScrollIndicator={false}>
                <Text style={styles.modalSectionTitle}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "వివరణ" : "Description"}</Text>
                <Text style={styles.modalDesc}>{selectedTest.testDescription}</Text>

                <View style={styles.divider} />

                <Text style={styles.modalSectionTitle}>{t("test_details", language)}</Text>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "ల్యాబ్ ప్రొవైడర్" : "Lab Provider"}</Text>
                  <Text style={styles.detailValue}>{getLabName(selectedTest.labId)}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "నమూనా అవసరం" : "Sample Required"}</Text>
                  <Text style={styles.detailValue}>{selectedTest.testType || "Blood"}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{t("collection_tube", language)}</Text>
                  <Text style={[styles.detailValue, { color: "#059669", fontWeight: "600" }]}>
                    {selectedTest.collectionTube || "N/A"}
                  </Text>
                </View>
                {selectedTest.testCode ? (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>{t("test_code", language)}</Text>
                    <Text style={[styles.detailValue, { color: "#0ea5e9", fontWeight: "600" }]}>
                      {selectedTest.testCode}
                    </Text>
                  </View>
                ) : null}
                {selectedTest.method ? (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>{t("method", language)}</Text>
                    <Text style={[styles.detailValue, { color: "#8b5cf6", fontWeight: "600" }]}>
                      {selectedTest.method}
                    </Text>
                  </View>
                ) : null}
                {selectedTest.schedule ? (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>{t("schedule", language)}</Text>
                    <Text style={[styles.detailValue, { color: "#f59e0b", fontWeight: "600" }]}>
                      {selectedTest.schedule}
                    </Text>
                  </View>
                ) : null}
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{t("report_time", language)}</Text>
                  <Text style={styles.detailValue}>{selectedTest.testReportTime || "12 Hours"}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "లభ్యత స్థితి" : "Coverage Status"}</Text>
                  <Text style={[styles.detailValue, { color: "#22c55e", fontWeight: "600" }]}>
                    {selectedTest.testAvailability ? (t("fasting_req", language) === "ఉపవాసం అవసరం" ? "లభిస్తుంది" : "Available") : (t("fasting_req", language) === "ఉపవాసం అవసరం" ? "లభించదు" : "Unavailable")}
                  </Text>
                </View>

                <View style={styles.divider} />

                <Text style={styles.modalSectionTitle}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "ధర వివరాలు" : "Pricing Info"}</Text>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{t("original_price", language)}</Text>
                  <Text style={[styles.detailValue, styles.strikethroughMRP]}>₹{selectedTest.testOriginalPrice}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{t("discounted_price", language)}</Text>
                  <Text style={[styles.detailValue, styles.highlightPrice]}>₹{selectedTest.testDiscountedPrice}</Text>
                </View>
              </ScrollView>

              <TouchableOpacity
                style={styles.addToCartBtn}
                onPress={() => {
                  addToCart(selectedTest);
                  setShowModal(false);
                  Alert.alert(t("fasting_req", language) === "ఉపవాసం అవసరం" ? "విజయం" : "Success", t("fasting_req", language) === "ఉపవాసం అవసరం" ? "డయాగ్నోస్టిక్ పరీక్ష కార్ట్‌కు జోడించబడింది." : "Diagnostic test added to your cart.");
                }}
              >
                <Ionicons name="cart-outline" size={18} color="#fff" style={{ marginRight: 8 }} />
                <Text style={styles.addToCartText}>{t("add_to_cart", language)}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  loadingText: {
    marginTop: 12,
    color: "#64748b",
    fontSize: 14,
  },
  labBanner: {
    backgroundColor: "#1e1b4b", // Premium Deep Indigo
    borderRadius: 16,
    padding: 20,
    marginTop: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  bannerContent: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  labIconContainer: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.15)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  labInfo: {
    flex: 1,
  },
  labTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#ffffff",
    marginBottom: 4,
  },
  address: {
    marginTop: 2,
  },
  addressText: {
    color: "#cbd5e1",
    fontSize: 12,
    lineHeight: 18,
  },
  cityText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
    marginTop: 2,
  },
  messageContainer: {
    backgroundColor: "rgba(255,255,255,0.12)",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  message: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "600",
    textAlign: "center",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 48,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: "#1e293b",
    fontWeight: "500",
  },
  testCount: {
    fontSize: 14,
    fontWeight: "600",
    color: "#64748b",
    marginBottom: 12,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  testList: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: "#fff",
    borderRadius: 16,
    width: "100%",
    maxHeight: "80%",
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
    paddingBottom: 12,
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1e293b",
    flex: 1,
    marginRight: 12,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#f1f5f9",
    justifyContent: "center",
    alignItems: "center",
  },
  modalScrollBody: {
    marginBottom: 16,
  },
  modalSectionTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#94a3b8",
    textTransform: "uppercase",
    marginBottom: 6,
  },
  modalDesc: {
    fontSize: 13,
    color: "#475569",
    lineHeight: 18,
    marginBottom: 14,
  },
  divider: {
    height: 1,
    backgroundColor: "#f1f5f9",
    marginVertical: 14,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginVertical: 6,
  },
  detailLabel: {
    fontSize: 13,
    color: "#64748b",
  },
  detailValue: {
    fontSize: 13,
    fontWeight: "500",
    color: "#1e293b",
  },
  strikethroughMRP: {
    textDecorationLine: "line-through",
    color: "#94a3b8",
  },
  highlightPrice: {
    color: "#0ea5e9",
    fontWeight: "700",
  },
  addToCartBtn: {
    backgroundColor: "#0ea5e9",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
  },
  addToCartText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
});
