import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Modal,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { useDefaultLocPincodeStore, useCartStore, useLanguageStore } from "../../scripts/store";
import { t, tTest } from "../../scripts/localization";
import TestCard from "../../components/TestCard";
import Constants from "expo-constants";
import { Ionicons } from "@expo/vector-icons";

const categories = [
  "All",
  "Health Checkups",
  "General",
  "RTPCR Test",
  "Diabetes",
  "Heart",
  "Thyroid",
];

export default function Tests() {
  const backendApi = Constants.expoConfig?.extra?.backendIp;
  const { testName } = useLocalSearchParams();
  const { defaultPincode } = useDefaultLocPincodeStore();
  const addToCart = useCartStore((state) => state.addToCart);
  const cartItems = useCartStore((state) => state.cartItems);
  const { language } = useLanguageStore();

  const [activeCategory, setActiveCategory] = useState(testName || "All");
  const [selectedTest, setSelectedTest] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [tests, setTests] = useState([]);
  const [labs, setLabs] = useState([]);
  const [filteredTests, setFilteredTests] = useState([]);
  const [loading, setLoading] = useState(true);

  // Handle navigation from Home or Categories with selected category
  useEffect(() => {
    if (testName) {
      setActiveCategory(testName);
    }
  }, [testName]);

  // Fetch tests and labs
  useEffect(() => {
    const fetchData = async () => {
      if (!defaultPincode) {
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const [testsRes, labsRes] = await Promise.all([
          fetch(`http://${backendApi}/api/test/bypincode/${defaultPincode}`),
          fetch(`http://${backendApi}/api/lab/`),
        ]);

        if (!testsRes.ok || !labsRes.ok) {
          console.error("Error fetching data: server returned error status");
          return;
        }

        const [testsData, labsData] = await Promise.all([
          testsRes.json(),
          labsRes.json(),
        ]);

        setTests(testsData);
        setLabs(labsData);

        const filtered = testsData.filter(
          (test) => (activeCategory.toLowerCase() === "all" || test.categoryName?.toLowerCase() === activeCategory.toLowerCase()) && test.labId === 440287
        );
        setFilteredTests(filtered);
      } catch (err) {
        console.error("Error fetching data:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [defaultPincode, activeCategory, backendApi]);

  // When active category or tests state changes
  useEffect(() => {
    const filtered = tests.filter(
      (test) => (activeCategory.toLowerCase() === "all" || test.categoryName?.toLowerCase() === activeCategory.toLowerCase()) && test.labId === 440287
    );
    setFilteredTests(filtered);
  }, [activeCategory, tests]);

  const getLabName = (labId) => {
    const lab = labs.find((l) => l.labId === labId);
    return lab ? lab.labName : "Unknown Lab";
  };

  const getPackageTestsNames = () => {
    if (!selectedTest?.packageTestIds) return [];
    const ids = selectedTest.packageTestIds.split(",").map(Number);
    return tests
      .filter(t => ids.includes(t.testId))
      .map(t => t.testName);
  };

  return (
    <View style={styles.container}>
      {/* Search Bar Trigger */}
      <TouchableOpacity
        style={styles.searchBarTrigger}
        onPress={() => router.push({ pathname: "/search", params: { from: "/(tabs)/Tests" } })}
      >
        <Ionicons name="search" size={18} color="#94a3b8" style={{ marginRight: 10 }} />
        <Text style={styles.searchBarText}>{t("search_placeholder", language)}</Text>
      </TouchableOpacity>

      {/* Category Navigation Bar */}
      <View style={styles.topBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabContainer}
        >
          {categories.map((cat) => {
            const isActive = activeCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                onPress={() => setActiveCategory(cat)}
                style={[styles.tabItem, isActive && styles.activeTab]}
                activeOpacity={0.8}
              >
                <Text style={[styles.tabText, isActive && styles.activeTabText]}>
                  {t(cat, language)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Loading & Lists */}
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#0ea5e9" />
          <Text style={styles.loadingText}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "లభించే పరీక్షలను లోడ్ చేస్తోంది..." : "Fetching available tests..."}</Text>
        </View>
      ) : filteredTests.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="search-outline" size={48} color="#cbd5e1" />
          <Text style={styles.emptyText}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "పैशेंट लैब टेस्ट्स नहीं मिले" : "No Tests Found"}</Text>
          <Text style={styles.emptyDesc}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "ఈ వర్గంలో మీ సమీపంలో ఏ పరీక్షలు లభించవు." : "We couldn't find any diagnostics in this category near you."}</Text>
        </View>
      ) : (
        <FlatList
          data={filteredTests}
          keyExtractor={(item, index) => item.testId?.toString() || index.toString()}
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

      {/* Details Modal */}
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

                {selectedTest.isPackage === 1 && (
                  <>
                    <View style={styles.divider} />
                    <Text style={styles.modalSectionTitle}>
                      {t("fasting_req", language) === "ఉపవాసం అవసరం" ? "చేర్చబడిన పరీక్షలు" : "Included Tests"} ({selectedTest.packageTestIds?.split(",").length || 0})
                    </Text>
                    {getPackageTestsNames().map((name, index) => (
                      <View key={index} style={styles.packageItemRow}>
                        <Ionicons name="checkmark-circle" size={16} color="#059669" style={{ marginRight: 6 }} />
                        <Text style={styles.packageItemText}>{tTest(name, language)}</Text>
                      </View>
                    ))}
                  </>
                )}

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
                  const isAlreadyInCart = cartItems.some((ci) => ci.testId === selectedTest.testId);
                  if (isAlreadyInCart) {
                    Alert.alert(
                      language === 'te' ? 'హెచ్చరిక' : 'Alert',
                      language === 'te' ? 'ఈ పరీక్ష ఇప్పటికే కార్ట్‌లో ఉంది.' : 'Cannot add same test again'
                    );
                    return;
                  }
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
  topBar: {
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
    paddingVertical: 12,
  },
  tabContainer: {
    paddingHorizontal: 16,
  },
  tabItem: {
    backgroundColor: "#f1f5f9",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    marginRight: 8,
  },
  activeTab: {
    backgroundColor: "#0ea5e9",
  },
  tabText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#64748b",
  },
  activeTabText: {
    color: "#fff",
  },
  searchBarTrigger: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 16,
    marginHorizontal: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  searchBarText: {
    color: "#94a3b8",
    fontSize: 14,
    fontWeight: "500",
  },
  testList: {
    paddingHorizontal: 16,
    paddingBottom: 40,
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
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 32,
    marginTop: 40,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#475569",
    marginTop: 12,
  },
  emptyDesc: {
    fontSize: 13,
    color: "#94a3b8",
    textAlign: "center",
    marginTop: 4,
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
  packageItemRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 4,
  },
  packageItemText: {
    fontSize: 13,
    color: "#334155",
    fontWeight: "500",
  },
});
