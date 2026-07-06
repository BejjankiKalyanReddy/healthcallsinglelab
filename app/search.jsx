import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Platform,
  Modal,
  Alert,
  BackHandler,
  Image,
} from "react-native";
import { Ionicons, MaterialCommunityIcons, FontAwesome, MaterialIcons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";
import Constants from "expo-constants";
import { useDefaultLocPincodeStore, useCartStore, useLanguageStore } from "../scripts/store";
import { t, tTest } from "../scripts/localization";

const conditionFilters = [
  { label: "Diabetes", icon: "water", category: "Diabetes" },
  { label: "Heart", icon: "heart", category: "Heart" },
  { label: "Thyroid", icon: "dna", category: "Thyroid" },
  { label: "Checkups", icon: "clipboard-pulse", category: "Health Checkups" },
  { label: "Infection", icon: "virus", category: "RTPCR Test" },
];

const popularSearches = [
  "Complete Blood Count (CBC) - 3 Part",
  "Thyroid Profile (T3, T4, TSH)",
  "Lipid Profile (Cholesterol, Triglycerides)",
  "Diabetes Health Checkup",
  "HbA1c Blood Test",
];

export default function Search() {
  const backendApi = Constants.expoConfig?.extra?.backendIp;
  const { defaultPincode } = useDefaultLocPincodeStore();
  const addToCart = useCartStore((state) => state.addToCart);
  const { language } = useLanguageStore();
  const params = useLocalSearchParams();
  const from = params.from;

  const handleBack = React.useCallback(() => {
    if (from) {
      if (from.startsWith('/(tabs)/') || from.startsWith('/')) {
        router.replace(from);
      } else {
        router.replace('/(tabs)');
      }
    } else {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/(tabs)');
      }
    }
  }, [from]);

  useFocusEffect(
    React.useCallback(() => {
      const onBackPress = () => {
        handleBack();
        return true;
      };

      const subscription = BackHandler.addEventListener("hardwareBackPress", onBackPress);

      return () => {
        subscription.remove();
      };
    }, [handleBack])
  );

  const [query, setQuery] = useState("");
  const [tests, setTests] = useState([]);
  const [labs, setLabs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedCondition, setSelectedCondition] = useState(null);

  // Lab modal profile overlay
  const [selectedLab, setSelectedLab] = useState(null);
  const [isLabModalVisible, setIsLabModalVisible] = useState(false);

  // Fetch tests and labs scoping by user pincode
  const fetchData = async () => {
    if (!defaultPincode) return;
    try {
      setLoading(true);
      const [testsRes, labsRes] = await Promise.all([
        fetch(`http://${backendApi}/api/test/bypincode/${defaultPincode}`),
        fetch(`http://${backendApi}/api/lab/`),
      ]);

      if (!testsRes.ok || !labsRes.ok) {
        console.error("Server returned error status");
        return;
      }

      const [testsData, labsData] = await Promise.all([
        testsRes.json(),
        labsRes.json(),
      ]);

      setTests(testsData || []);
      setLabs(labsData || []);
    } catch (err) {
      console.error("Error fetching data inside search:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [defaultPincode, backendApi]);

  const getLabName = (labId) => {
    const lab = labs.find((l) => l.labId === labId);
    return lab ? lab.labName : "Associated Diagnostics Lab";
  };

  const handleLabPress = (labId) => {
    const lab = labs.find((l) => l.labId === labId) || {
      labId: labId,
      labName: "Associated Diagnostics Lab",
    };
    setSelectedLab(lab);
    setIsLabModalVisible(true);
  };

  // Filtering calculations
  const getFilteredResults = () => {
    let result = tests.filter((t) => t.labId === 440287);

    // Filter by biological condition category first if selected
    if (selectedCondition) {
      result = result.filter(
        (t) => t.categoryName?.toLowerCase() === selectedCondition.toLowerCase()
      );
    }

    // Filter by text search query
    if (query.trim().length > 0) {
      const q = query.toLowerCase();
      result = result.filter(
        (t) =>
          t.testName?.toLowerCase().includes(q) ||
          t.testDescription?.toLowerCase().includes(q)
      );
    }

    return result;
  };

  const filteredTests = getFilteredResults();

  // Autocomplete matching list suggestions
  const getQuerySuggestions = () => {
    if (query.trim().length === 0) return [];
    const q = query.toLowerCase();
    return tests
      .filter((t) => t.labId === 440287)
      .map((t) => t.testName)
      .filter((name, idx, self) => self.indexOf(name) === idx) // unique list
      .filter((name) => name.toLowerCase().includes(q))
      .slice(0, 4);
  };

  const autocompleteSuggestions = getQuerySuggestions();

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Search Bar */}
      <View style={styles.searchBarContainer}>
        <TouchableOpacity style={styles.backBtn} onPress={handleBack}>
          <Ionicons name="arrow-back" size={24} color="#1e293b" />
        </TouchableOpacity>
        <View style={styles.inputWrapper}>
          <Ionicons name="search" size={18} color="#64748b" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder={t("search_placeholder", language)}
            placeholderTextColor="#94a3b8"
            value={query}
            onChangeText={(text) => {
              setQuery(text);
              setSelectedCondition(null); // Reset condition filter when user starts typing
            }}
            autoFocus
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery("")}>
              <Ionicons name="close-circle" size={18} color="#94a3b8" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Main content */}
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#0ea5e9" />
          <Text style={styles.loadingText}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "పరీక్షలను లోడ్ చేస్తోంది..." : "Fetching available tests..."}</Text>
        </View>
      ) : (
        <ScrollView style={styles.scrollContainer} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          
          {/* Autocomplete suggestions dropdown matches */}
          {autocompleteSuggestions.length > 0 && (
            <View style={styles.suggestionBox}>
              {autocompleteSuggestions.map((suggestion, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={styles.suggestionRow}
                  onPress={() => setQuery(suggestion)}
                >
                  <Ionicons name="search-outline" size={14} color="#64748b" style={{ marginRight: 10 }} />
                  <Text style={styles.suggestionText}>{suggestion}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Condition Category Filtering carousel (Only shown when not typing or if category chosen) */}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>{t("browse_concerns", language)}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterCarousel}>
              {conditionFilters.map((filter, idx) => {
                const isActive = selectedCondition === filter.category;
                return (
                  <TouchableOpacity
                    key={idx}
                    style={[styles.filterButton, isActive && styles.filterActive]}
                    onPress={() => {
                      if (isActive) {
                        setSelectedCondition(null);
                      } else {
                        setSelectedCondition(filter.category);
                        setQuery(""); // Clear text search when category filter clicked
                      }
                    }}
                  >
                    <MaterialCommunityIcons
                      name={filter.icon}
                      size={16}
                      color={isActive ? "#fff" : "#0ea5e9"}
                      style={{ marginRight: 6 }}
                    />
                    <Text style={[styles.filterLabel, isActive && styles.filterLabelActive]}>
                      {t(filter.label, language)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* Default suggestion searches when search is empty */}
          {query.trim().length === 0 && !selectedCondition && (
            <View style={styles.sectionContainer}>
              <Text style={styles.sectionTitle}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "ప్రసిద్ధ డయాగ్నోస్టిక్ శోధనలు" : "Popular Diagnostic Searches"}</Text>
              <View style={styles.popularContainer}>
                {popularSearches.map((search, idx) => (
                  <TouchableOpacity
                    key={idx}
                    style={styles.popularSearchTag}
                    onPress={() => setQuery(search)}
                  >
                    <Ionicons name="trending-up" size={14} color="#0ea5e9" style={{ marginRight: 6 }} />
                    <Text style={styles.popularSearchTagText}>{tTest(search, language)}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* List of matched tests search results */}
          {(query.trim().length > 0 || selectedCondition) && (
            <View style={styles.resultsContainer}>
              <View style={styles.resultsHeader}>
                <Text style={styles.resultsCount}>
                  {t("fasting_req", language) === "ఉపవాసం అవసరం" ? "మీ ఎంపికకు సరిపోయే " : "Showing "}{filteredTests.length}{t("fasting_req", language) === "ఉపవాసం అవసరం" ? " పరీక్షలు చూపిస్తోంది" : " tests matching your selection"}
                </Text>
              </View>

              {filteredTests.length === 0 ? (
                <View style={styles.emptyResultsCard}>
                  <Ionicons name="search-outline" size={48} color="#cbd5e1" />
                  <Text style={styles.emptyResultsTitle}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "సరిపోలే పరీక్షలు ఏవీ కనుగొనబడలేదు" : "No Matching Tests Found"}</Text>
                  <Text style={styles.emptyResultsDesc}>
                    {t("fasting_req", language) === "ఉపవాసం అవసరం" ? "మరొక డయాగ్నోస్టిక్ కీవర్డ్ కోసం వెతకండి లేదా వేరే ఆరోగ్య వర్గాన్ని ఎంచుకోండి." : "Try searching for another diagnostic keyword or select a different health category."}
                  </Text>
                </View>
              ) : (
                filteredTests.map((item) => {
                  const discountPercent = item.testOriginalPrice && item.testDiscountedPrice
                    ? Math.round(((item.testOriginalPrice - item.testDiscountedPrice) / item.testOriginalPrice) * 100)
                    : 0;

                  return (
                    <View key={item.testId} style={styles.testCard}>
                      {/* Test Title & Lab details with Image */}
                      <View style={styles.testCardMainRow}>
                        <Image
                          source={item.testImage ? { uri: item.testImage } : require("../assets/images/Body_Icon.png")}
                          style={styles.testCardImage}
                          resizeMode="cover"
                        />
                        <View style={styles.testCardHeaderInfo}>
                          <Text style={styles.testNameText}>{tTest(item.testName, language)}</Text>
                          <TouchableOpacity onPress={() => handleLabPress(item.labId)}>
                            <Text style={styles.labLinkText}>🏥 {getLabName(item.labId)}</Text>
                          </TouchableOpacity>
                        </View>
                      </View>

                      <Text style={styles.testDescriptionText} numberOfLines={2}>
                        {item.testDescription}
                      </Text>

                      <View style={styles.testFooterRow}>
                        <View>
                          <View style={styles.priceRow}>
                            <Text style={styles.priceText}>₹{item.testDiscountedPrice}</Text>
                            <Text style={styles.originalPriceText}>₹{item.testOriginalPrice}</Text>
                            {discountPercent > 0 && (
                              <View style={styles.discountBadgeSearch}>
                                <Text style={styles.discountTextSearch}>{discountPercent}% OFF</Text>
                              </View>
                            )}
                          </View>
                          <View style={styles.searchFooterMeta}>
                            <Text style={styles.reportTimeText}>⏱️ {t("report_time", language)}: {item.testReportTime}</Text>
                            {item.collectionTube ? (
                              <View style={styles.tubeRowSearch}>
                                <Ionicons name="funnel-outline" size={10} color="#059669" style={{ marginRight: 4 }} />
                                <Text style={styles.tubeTextSearch}>{t("collection_tube", language)}: {item.collectionTube}</Text>
                              </View>
                            ) : null}
                            {item.testCode ? (
                              <View style={styles.tubeRowSearch}>
                                <Ionicons name="key-outline" size={10} color="#0ea5e9" style={{ marginRight: 4 }} />
                                <Text style={styles.tubeTextSearch}>{t("test_code", language)}: {item.testCode}</Text>
                              </View>
                            ) : null}
                            {item.method ? (
                              <View style={styles.tubeRowSearch}>
                                <Ionicons name="flask-outline" size={10} color="#8b5cf6" style={{ marginRight: 4 }} />
                                <Text style={styles.tubeTextSearch}>{t("method", language)}: {item.method}</Text>
                              </View>
                            ) : null}
                            {item.schedule ? (
                              <View style={styles.tubeRowSearch}>
                                <Ionicons name="calendar-outline" size={10} color="#f59e0b" style={{ marginRight: 4 }} />
                                <Text style={styles.tubeTextSearch}>{t("schedule", language)}: {item.schedule}</Text>
                              </View>
                            ) : null}
                          </View>
                        </View>

                        <TouchableOpacity
                          style={styles.addToCartBtn}
                          onPress={() => {
                            addToCart(item);
                            Alert.alert(t("fasting_req", language) === "ఉపవాసం అవసరం" ? "విజయం" : "Success", t("fasting_req", language) === "ఉపవాసం అవసరం" ? "పరీక్ష విజయవంతంగా కార్ట్‌కు జోడించబడింది." : "Test successfully added to your cart.");
                          }}
                        >
                          <Ionicons name="add" size={16} color="#fff" style={{ marginRight: 4 }} />
                          <Text style={styles.addToCartBtnText}>ADD</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })
              )}
            </View>
          )}

        </ScrollView>
      )}

      {/* ==================== HIGH-FIDELITY LAB PROFILE MODAL ==================== */}
      {selectedLab && (
        <Modal
          visible={isLabModalVisible}
          animationType="slide"
          transparent
          onRequestClose={() => setIsLabModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              
              {/* Header */}
              <View style={styles.modalHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalSubtitle}>Accredited Partner Lab</Text>
                  <Text style={styles.modalTitle}>{selectedLab.labName}</Text>
                </View>
                <TouchableOpacity onPress={() => setIsLabModalVisible(false)}>
                  <Ionicons name="close" size={24} color="#64748b" />
                </TouchableOpacity>
              </View>

              <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
                {/* Certifications and Badges Row */}
                <View style={styles.badgeRow}>
                  <View style={[styles.certBadge, styles.badgeGreen]}>
                    <MaterialIcons name="verified" size={14} color="#16a34a" style={{ marginRight: 4 }} />
                    <Text style={[styles.certBadgeText, styles.textGreen]}>NABL Accredited</Text>
                  </View>
                  <View style={[styles.certBadge, styles.badgeBlue]}>
                    <MaterialCommunityIcons name="certificate" size={14} color="#0284c7" style={{ marginRight: 4 }} />
                    <Text style={[styles.certBadgeText, styles.textBlue]}>ISO Certified</Text>
                  </View>
                </View>

                {/* Lab Operation details */}
                <View style={styles.infoSection}>
                  <View style={styles.infoItemRow}>
                    <Ionicons name="time-outline" size={16} color="#475569" style={{ marginRight: 8 }} />
                    <Text style={styles.infoText}>Operating Hours: <Text style={{ fontWeight: "700" }}>7 AM - 9 PM</Text></Text>
                  </View>
                  <View style={styles.infoItemRow}>
                    <Ionicons name="star" size={16} color="#eab308" style={{ marginRight: 8 }} />
                    <Text style={styles.infoText}>Rating: <Text style={{ fontWeight: "700" }}>4.8</Text> from 350+ customer checkups</Text>
                  </View>
                  <View style={styles.infoItemRow}>
                    <Ionicons name="navigate-outline" size={16} color="#475569" style={{ marginRight: 8 }} />
                    <Text style={styles.infoText}>Coordinates: 19.0416° N, 78.3329° E (Mock Map)</Text>
                  </View>
                </View>

                {/* Visual Map Simulator */}
                <View style={styles.mapSimulatorCard}>
                  <Ionicons name="map" size={32} color="#0ea5e9" />
                  <Text style={styles.mapSimulatorTitle}>Visual Map Coordinates Loaded</Text>
                  <Text style={styles.mapSimulatorDesc}>Distance: 2.4 km away from your saved location pincode.</Text>
                </View>

                {/* Patient Reviews logs */}
                <Text style={styles.reviewsSectionTitle}>Recent Patient Reviews</Text>
                <View style={styles.reviewLogCard}>
                  <View style={styles.reviewHeader}>
                    <Text style={styles.reviewAuthor}>Kalyan R.</Text>
                    <View style={styles.starsRow}>
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Ionicons key={s} name="star" size={12} color="#eab308" />
                      ))}
                    </View>
                  </View>
                  <Text style={styles.reviewBody}>
                    &quot;Very professional collection agent. Got my Blood Glucose and CBC report values within 8 hours. Highly recommended.&quot;
                  </Text>
                </View>

                <View style={styles.reviewLogCard}>
                  <View style={styles.reviewHeader}>
                    <Text style={styles.reviewAuthor}>Anitha S.</Text>
                    <View style={styles.starsRow}>
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Ionicons key={s} name="star" size={12} color="#eab308" />
                      ))}
                    </View>
                  </View>
                  <Text style={styles.reviewBody}>
                    &quot;Safety PIN verification was carried out when the technician arrived. The collection procedure was quick and pain-free.&quot;
                  </Text>
                </View>
              </ScrollView>

              <TouchableOpacity style={styles.modalPrimaryBtn} onPress={() => setIsLabModalVisible(false)}>
                <Text style={styles.modalPrimaryBtnText}>Close Profile</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  searchBarContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: Platform.OS === "ios" ? 10 : 20,
    paddingBottom: 12,
    paddingHorizontal: 16,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
  },
  backBtn: {
    padding: 6,
    marginRight: 8,
  },
  inputWrapper: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f1f5f9",
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 40,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: "#1e293b",
    fontWeight: "500",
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
  scrollContainer: {
    flex: 1,
  },
  suggestionBox: {
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
    paddingHorizontal: 16,
  },
  suggestionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  suggestionText: {
    fontSize: 13,
    color: "#334155",
    fontWeight: "500",
  },
  sectionContainer: {
    paddingHorizontal: 16,
    marginTop: 20,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1e293b",
    marginBottom: 10,
  },
  filterCarousel: {
    paddingVertical: 4,
  },
  filterButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 14,
    marginRight: 10,
  },
  filterActive: {
    backgroundColor: "#0ea5e9",
    borderColor: "#0ea5e9",
  },
  filterLabel: {
    fontSize: 12,
    color: "#475569",
    fontWeight: "600",
  },
  filterLabelActive: {
    color: "#fff",
  },
  popularContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  popularSearchTag: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginRight: 8,
    marginBottom: 8,
  },
  popularSearchTagText: {
    fontSize: 12,
    color: "#475569",
    fontWeight: "500",
  },
  resultsContainer: {
    paddingHorizontal: 16,
    marginTop: 24,
    paddingBottom: 40,
  },
  resultsHeader: {
    marginBottom: 12,
  },
  resultsCount: {
    fontSize: 12,
    color: "#64748b",
    fontWeight: "500",
  },
  emptyResultsCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 32,
    alignItems: "center",
    marginTop: 10,
  },
  emptyResultsTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#475569",
    marginTop: 12,
  },
  emptyResultsDesc: {
    fontSize: 12,
    color: "#64748b",
    textAlign: "center",
    marginTop: 6,
    lineHeight: 18,
  },
  testCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 16,
    marginBottom: 12,
  },
  testCardMainRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  testCardImage: {
    width: 50,
    height: 50,
    borderRadius: 6,
    marginRight: 12,
    backgroundColor: "#f1f5f9",
  },
  testCardHeaderInfo: {
    flex: 1,
  },
  discountBadgeSearch: {
    backgroundColor: "#fee2e2",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 8,
  },
  discountTextSearch: {
    color: "#ef4444",
    fontSize: 9,
    fontWeight: "700",
  },
  searchFooterMeta: {
    marginTop: 4,
  },
  tubeRowSearch: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
    backgroundColor: "#ecfdf5",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: "flex-start",
  },
  tubeTextSearch: {
    fontSize: 9,
    fontWeight: "600",
    color: "#059669",
  },
  testCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 6,
  },
  testNameText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1e293b",
    flex: 1,
    marginRight: 10,
  },
  labLinkText: {
    fontSize: 11,
    color: "#0ea5e9",
    fontWeight: "600",
  },
  testDescriptionText: {
    fontSize: 12,
    color: "#64748b",
    lineHeight: 16,
    marginBottom: 12,
  },
  testFooterRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    paddingTop: 10,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  priceText: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0ea5e9",
    marginRight: 6,
  },
  originalPriceText: {
    fontSize: 12,
    color: "#94a3b8",
    textDecorationLine: "line-through",
  },
  reportTimeText: {
    fontSize: 11,
    color: "#475569",
    fontWeight: "500",
    marginTop: 2,
  },
  addToCartBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0ea5e9",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  addToCartBtnText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "700",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: Platform.OS === "ios" ? 40 : 24,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
    paddingBottom: 14,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1e293b",
    marginTop: 2,
  },
  modalSubtitle: {
    fontSize: 11,
    color: "#64748b",
    fontWeight: "600",
    textTransform: "uppercase",
  },
  badgeRow: {
    flexDirection: "row",
    marginBottom: 16,
  },
  certBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginRight: 8,
  },
  badgeGreen: {
    backgroundColor: "#f0fdf4",
  },
  badgeBlue: {
    backgroundColor: "#f0f9ff",
  },
  certBadgeText: {
    fontSize: 10,
    fontWeight: "600",
  },
  textGreen: {
    color: "#16a34a",
  },
  textBlue: {
    color: "#0ea5e9",
  },
  infoSection: {
    marginBottom: 16,
  },
  infoItemRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  infoText: {
    fontSize: 13,
    color: "#475569",
  },
  mapSimulatorCard: {
    backgroundColor: "#f0f9ff",
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: "#bae6fd",
    alignItems: "center",
    marginBottom: 20,
  },
  mapSimulatorTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#0369a1",
    marginTop: 6,
  },
  mapSimulatorDesc: {
    fontSize: 11,
    color: "#0284c7",
    textAlign: "center",
    marginTop: 2,
  },
  reviewsSectionTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1e293b",
    marginBottom: 10,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    paddingTop: 16,
  },
  reviewLogCard: {
    backgroundColor: "#f8fafc",
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginBottom: 8,
  },
  reviewHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  reviewAuthor: {
    fontSize: 12,
    fontWeight: "600",
    color: "#334155",
  },
  starsRow: {
    flexDirection: "row",
  },
  reviewBody: {
    fontSize: 11,
    color: "#64748b",
    lineHeight: 15,
  },
  modalPrimaryBtn: {
    backgroundColor: "#0ea5e9",
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 12,
  },
  modalPrimaryBtnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 15,
  },
});
