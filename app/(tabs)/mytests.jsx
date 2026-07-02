import React, { useState, useEffect, useCallback } from "react";
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Platform, ActivityIndicator, Alert, RefreshControl } from "react-native";
import { useIsFocused } from "@react-navigation/native";
import { router } from "expo-router";
import { Ionicons, MaterialIcons, FontAwesome } from "@expo/vector-icons";
import { useUserStore, useLanguageStore } from "../../scripts/store";
import { t, tTest } from "../../scripts/localization";
import axios from "axios";
import Constants from "expo-constants";
import * as WebBrowser from "expo-web-browser";

const formatBookingDate = (dateStr) => {
  if (!dateStr) return "N/A";
  try {
    const normalized = dateStr.replace(' ', 'T');
    const date = new Date(normalized);
    if (isNaN(date.getTime())) return dateStr;
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const day = date.getDate();
    const month = months[date.getMonth()];
    const year = date.getFullYear();
    let hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    return `${day} ${month} ${year}, ${hours}:${minutes} ${ampm}`;
  } catch (e) {
    return dateStr;
  }
};

export default function MyTests() {
  const { user } = useUserStore();
  const { language } = useLanguageStore();
  const isFocused = useIsFocused();
  
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState("booked"); // 'booked', 'sample collected', 'reports ready'

  const backendApi = Constants.expoConfig?.extra?.backendIp;

  const fetchOrders = async (showSpinner = true) => {
    if (!user || !user.user_id) {
      setLoading(false);
      return;
    }
    try {
      if (showSpinner) setLoading(true);
      const response = await axios.get(`http://${backendApi}/api/orders/user/${user.user_id}`);
      const data = response.data || [];
      data.sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt.replace(' ', 'T')).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt.replace(' ', 'T')).getTime() : 0;
        return timeB - timeA;
      });
      setOrders(data);
    } catch (err) {
      console.log("Error fetching user orders:", err);
    } finally {
      if (showSpinner) setLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchOrders(false);
    setRefreshing(false);
  }, [user, backendApi]);

  useEffect(() => {
    if (isFocused) {
      fetchOrders(true);
    }
  }, [isFocused, user, backendApi]);

  // Filter orders by status
  const bookedOrders = orders.filter(
    (o) => o.orderStatus?.toLowerCase() === "booked" || o.orderStatus?.toLowerCase() === "pending"
  );
  const collectedOrders = orders.filter(
    (o) => o.orderStatus?.toLowerCase() === "sample collected" || o.orderStatus?.toLowerCase() === "collected"
  );
  const readyOrders = orders.filter(
    (o) => o.orderStatus?.toLowerCase() === "reports ready" || o.orderStatus?.toLowerCase() === "completed"
  );

  const getFilteredOrders = () => {
    if (activeTab === "booked") return bookedOrders;
    if (activeTab === "sample collected") return collectedOrders;
    if (activeTab === "reports ready") return readyOrders;
    return [];
  };

  const handleDownloadReport = async (orderId) => {
    try {
      const response = await axios.get(`http://${backendApi}/api/orders/report/${orderId}`);
      const pdfUrl = response.data ? decodeURIComponent(response.data) : null;
      if (pdfUrl) {
        await WebBrowser.openBrowserAsync(pdfUrl);
      } else {
        Alert.alert(t("fasting_req", language) === "ఉపవాసం అవసరం" ? "లోపం" : "Error", t("fasting_req", language) === "ఉపవాసం అవసరం" ? "రిపోర్ట్ ఫైల్ అందుబాటులో లేదు." : "Report file is not available.");
      }
    } catch (err) {
      console.log("Error downloading report:", err);
      Alert.alert(t("fasting_req", language) === "ఉపవాసం అవసరం" ? "నెట్‌వర్క్ లోపం" : "Network Error", t("fasting_req", language) === "ఉపవాసం అవసరం" ? "రిపోర్ట్ పిడిఎఫ్ పొందడం సాధ్యం కాలేదు." : "Could not fetch report PDF.");
    }
  };

  const currentList = getFilteredOrders();

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "నా టెస్ట్ బుకింగ్‌లు" : "My Test Bookings"}</Text>
      </View>

      {/* Segmented Tab Controls */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === "booked" && styles.tabButtonActive]}
          onPress={() => setActiveTab("booked")}
        >
          <Text style={[styles.tabLabel, activeTab === "booked" && styles.tabLabelActive]}>
            {t("booked", language)} ({bookedOrders.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabButton, activeTab === "sample collected" && styles.tabButtonActive]}
          onPress={() => setActiveTab("sample collected")}
        >
          <Text style={[styles.tabLabel, activeTab === "sample collected" && styles.tabLabelActive]}>
            {t("fasting_req", language) === "ఉపవాసం అవసరం" ? "సేకరించబడింది" : "Collected"} ({collectedOrders.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabButton, activeTab === "reports ready" && styles.tabButtonActive]}
          onPress={() => setActiveTab("reports ready")}
        >
          <Text style={[styles.tabLabel, activeTab === "reports ready" && styles.tabLabelActive]}>
            {t("fasting_req", language) === "ఉపవాసం అవసరం" ? "రిపోర్ట్‌లు" : "Reports"} ({readyOrders.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Scrollable Bookings List */}
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#0ea5e9" />
          <Text style={styles.loadingText}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "బుకింగ్‌లను లోడ్ చేస్తోంది..." : "Loading bookings..."}</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            currentList.length === 0 && { flexGrow: 1, justifyContent: "center" }
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={["#0ea5e9"]}
              tintColor="#0ea5e9"
            />
          }
        >
          {currentList.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="receipt-outline" size={60} color="#cbd5e1" />
              <Text style={styles.emptyTitle}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "బుకింగ్‌లు ఏవీ కనుగొనబడలేదు" : "No Bookings Found"}</Text>
              <Text style={styles.emptyDesc}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "ఈ స్థితి వర్గం క్రింద ప్రస్తుతం ఎటువంటి చెకప్‌లు లేవు." : "There are currently no checkups under this status category."}</Text>
            </View>
          ) : (
            currentList.map((order) => {
              const isBooked = activeTab === "booked";
              const isCollected = activeTab === "sample collected";
              const isReady = activeTab === "reports ready";

              return (
                <TouchableOpacity
                  key={order.orderId}
                  style={styles.orderCard}
                  activeOpacity={0.9}
                  onPress={() =>
                    router.push({
                      pathname: "/(stack)/OrderDetails",
                      params: { orderId: order.orderId, from: "mytests" },
                    })
                  }
                >
                  {/* Header info */}
                  <View style={styles.cardHeader}>
                    <Text style={styles.orderIdText}>{t("order_id", language)}: #{order.orderId}</Text>
                    {isBooked && (
                      <View style={[styles.badge, styles.badgeBooked]}>
                        <Text style={[styles.badgeText, styles.badgeTextBooked]}>{t("booked", language)}</Text>
                      </View>
                    )}
                    {isCollected && (
                      <View style={[styles.badge, styles.badgeCollected]}>
                        <Text style={[styles.badgeText, styles.badgeTextCollected]}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "సేకరించబడింది" : "Collected"}</Text>
                      </View>
                    )}
                    {isReady && (
                      <View style={[styles.badge, styles.badgeReady]}>
                        <Text style={[styles.badgeText, styles.badgeTextReady]}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "రిపోర్ట్‌లు సిద్ధంగా ఉన్నాయి" : "Reports Ready"}</Text>
                      </View>
                    )}
                  </View>

                  {/* Lab & Details */}
                  <View style={styles.cardBody}>
                    <Text style={styles.labTitle}>{t("selected_patient", language) === "Selected Patient" ? "Patient" : t("selected_patient", language)}: {order.fullname}</Text>
                    <Text style={styles.slotText}>
                      {t("fasting_req", language) === "ఉపవాసం అవసరం" ? "షెడ్యూల్ చేయబడింది" : "Scheduled"}: {order.slotDate}, {order.slotTime}
                    </Text>
                    <Text style={styles.bookingTimeText}>
                      {t("order_date_time", language) === "Order Date & Time" ? "Booked On" : t("order_date_time", language)}: {formatBookingDate(order.createdAt)}
                    </Text>
                    <Text style={styles.addressText} numberOfLines={2}>
                      {t("address_name", language)}: {order.addressDetails}
                    </Text>
                    <Text style={styles.priceText}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "చెల్లించిన మొత్తం" : "Amount Paid"}: ₹{order.totalAmount} (CASH)</Text>
                    
                    {/* Ordered tests lists */}
                    <View style={styles.testsListContainer}>
                      <Text style={styles.testsTitle}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "బుక్ చేసిన పరీక్షలు:" : "Booked Tests:"}</Text>
                      {order.items?.map((item, idx) => (
                        <View key={item.itemId || idx} style={styles.testItemRow}>
                          <View style={styles.bulletPoint} />
                          <Text style={styles.testItemName}>{tTest(item.testName, language)}</Text>
                        </View>
                      ))}
                    </View>
                  </View>

                  {/* Conditional Actions Section */}
                  <View style={styles.cardFooter}>
                    {isBooked && (
                      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                        <View style={styles.footerInfoBox}>
                          <MaterialIcons name="info-outline" size={16} color="#0ea5e9" />
                          <Text style={styles.footerInfoText}>
                            {t("fasting_req", language) === "ఉపవాసం అవసరం" ? "రాకపై ఏజెంట్‌తో భద్రతా ధృవీకరణ పిన్‌ను పంచుకోండి." : "Share safety verification PIN with agent on arrival."}
                          </Text>
                        </View>
                        <View style={styles.otpCardBadge}>
                          <Text style={styles.otpCardLabel}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "పిన్" : "PIN"}</Text>
                          <Text style={styles.otpCardValue}>{order.otpCode || order.otp_code || "N/A"}</Text>
                        </View>
                      </View>
                    )}

                    {isCollected && (
                      <View style={styles.progressContainer}>
                        <View style={styles.progressHeader}>
                          <Text style={styles.progressLabel}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "ప్రాసెసింగ్ స్థితి" : "Processing Status"}</Text>
                          <Text style={styles.progressVal}>50%</Text>
                        </View>
                        <View style={styles.progressBarOuter}>
                          <View style={styles.progressBarInner} />
                        </View>
                        <Text style={styles.progressDesc}>
                          {t("collected_desc", language)}
                        </Text>
                      </View>
                    )}

                    {isReady && (
                      <TouchableOpacity
                        style={styles.downloadButton}
                        onPress={() => handleDownloadReport(order.orderId)}
                        activeOpacity={0.7}
                      >
                        <FontAwesome name="file-pdf-o" size={18} color="#fff" style={{ marginRight: 8 }} />
                        <Text style={styles.downloadButtonText}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "రిపోర్ట్‌ను డౌన్‌లోడ్ చేయండి" : "Download Report"}</Text>
                      </TouchableOpacity>
                    )}
                  </View>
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
  header: {
    backgroundColor: "#0ea5e9",
    paddingTop: Platform.OS === "ios" ? 50 : 20,
    paddingBottom: 15,
    paddingHorizontal: 20,
  },
  headerTitle: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "600",
  },
  tabBar: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
  },
  tabButton: {
    flex: 1,
    paddingVertical: 14,
    alignItems: "center",
    borderBottomWidth: 3,
    borderBottomColor: "transparent",
  },
  tabButtonActive: {
    borderBottomColor: "#0ea5e9",
  },
  tabLabel: {
    fontSize: 13,
    fontWeight: "500",
    color: "#64748b",
  },
  tabLabelActive: {
    color: "#0ea5e9",
    fontWeight: "600",
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 80,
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
    fontSize: 15,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#475569",
    marginTop: 16,
  },
  emptyDesc: {
    fontSize: 14,
    color: "#94a3b8",
    textAlign: "center",
    marginTop: 8,
    lineHeight: 20,
  },
  orderCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
    overflow: "hidden",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#f8fafc",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
  },
  orderIdText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#475569",
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeBooked: {
    backgroundColor: "#e0f2fe",
  },
  badgeCollected: {
    backgroundColor: "#ffedd5",
  },
  badgeReady: {
    backgroundColor: "#dcfce7",
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "600",
  },
  badgeTextBooked: {
    color: "#0ea5e9",
  },
  badgeTextCollected: {
    color: "#f97316",
  },
  badgeTextReady: {
    color: "#22c55e",
  },
  cardBody: {
    padding: 16,
  },
  labTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1e293b",
    marginBottom: 8,
  },
  slotText: {
    fontSize: 13,
    color: "#475569",
    marginBottom: 2,
    fontWeight: "500",
  },
  bookingTimeText: {
    fontSize: 12,
    color: "#64748b",
    marginBottom: 6,
    fontWeight: "400",
  },
  addressText: {
    fontSize: 13,
    color: "#64748b",
    marginBottom: 8,
    lineHeight: 18,
  },
  priceText: {
    fontSize: 13,
    color: "#334155",
    fontWeight: "600",
    marginBottom: 12,
  },
  testsListContainer: {
    backgroundColor: "#f8fafc",
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: "#f1f5f9",
  },
  testsTitle: {
    fontSize: 12,
    fontWeight: "600",
    color: "#94a3b8",
    textTransform: "uppercase",
    marginBottom: 6,
  },
  testItemRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 3,
  },
  bulletPoint: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#0ea5e9",
    marginRight: 8,
  },
  testItemName: {
    fontSize: 13,
    color: "#334155",
    fontWeight: "500",
  },
  cardFooter: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    backgroundColor: "#fafafa",
  },
  footerInfoBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f0f9ff",
    borderWidth: 1,
    borderColor: "#e0f2fe",
    borderRadius: 8,
    padding: 10,
    flex: 1,
  },
  footerInfoText: {
    fontSize: 12,
    color: "#0ea5e9",
    marginLeft: 8,
    flex: 1,
    lineHeight: 16,
  },
  progressContainer: {
    padding: 2,
  },
  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  progressLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#f97316",
  },
  progressVal: {
    fontSize: 12,
    fontWeight: "600",
    color: "#f97316",
  },
  progressBarOuter: {
    height: 8,
    borderRadius: 4,
    backgroundColor: "#ffedd5",
    overflow: "hidden",
    marginBottom: 8,
  },
  progressBarInner: {
    height: "100%",
    width: "50%",
    backgroundColor: "#f97316",
    borderRadius: 4,
  },
  progressDesc: {
    fontSize: 12,
    color: "#64748b",
    lineHeight: 16,
  },
  downloadButton: {
    backgroundColor: "#22c55e",
    height: 44,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    shadowColor: "#22c55e",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  downloadButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  otpCardBadge: {
    backgroundColor: "#f0f9ff",
    borderWidth: 1.5,
    borderColor: "#0ea5e9",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 12,
  },
  otpCardLabel: {
    fontSize: 9,
    fontWeight: "600",
    color: "#64748b",
    textTransform: "uppercase",
  },
  otpCardValue: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0369a1",
    marginTop: 1,
  },
});
