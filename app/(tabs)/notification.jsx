import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  Alert,
} from "react-native";
import { useIsFocused } from "@react-navigation/native";
import { Ionicons, MaterialCommunityIcons, FontAwesome5 } from "@expo/vector-icons";
import { useUserStore } from "../../scripts/store";
import axios from "axios";
import Constants from "expo-constants";
import * as WebBrowser from "expo-web-browser";

export default function Notification() {
  const { user } = useUserStore();
  const isFocused = useIsFocused();
  const backendApi = Constants.expoConfig?.extra?.backendIp;

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState("all"); // 'all', 'diagnostic', 'reminder'

  // Fetch orders and generate dynamic notifications
  const fetchOrdersAndGenerateNotifications = async () => {
    if (!user || !user.user_id) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const response = await axios.get(`http://${backendApi}/api/orders/user/${user.user_id}`);
      const orders = Array.isArray(response.data) ? response.data : [];

      // Static health tip notifications to enrich the feed
      const generatedList = [
        {
          id: "tip-hydration",
          orderId: null,
          title: "Pre-Collection Hydration Tip",
          body: "Drink 1-2 glasses of plain water before your blood draw slot. Proper hydration makes veins easier to locate and ensures a smooth, pain-free procedure.",
          category: "reminder",
          icon: "water-outline",
          read: false,
          date: "Today",
        },
        {
          id: "tip-vaccination",
          orderId: null,
          title: "Safety Code Verification Check",
          body: "Our partnered collection technicians follow strict medical safety codes. Always verify the technician's details and your unique 4-digit security PIN upon arrival.",
          category: "reminder",
          icon: "shield-checkmark-outline",
          read: true,
          date: "Yesterday",
        },
      ];

      // Generate dynamic notifications based on active order states
      orders.forEach((order) => {
        const statusLower = order.orderStatus?.toLowerCase() || "";
        const isBooked = statusLower === "booked" || statusLower === "pending";
        const isCollected = statusLower === "sample collected" || statusLower === "collected";
        const isReady = statusLower === "reports ready" || statusLower === "completed";

        if (isBooked) {
          // 1. Slot confirmed alert
          generatedList.unshift({
            id: `booking-conf-${order.orderId}`,
            orderId: order.orderId,
            title: "Checkup Booking Confirmed",
            body: `Your slot is confirmed for ${order.slotDate} during ${order.slotTime}. Technician ${order.agentName || "Agent"} is assigned. Security PIN: ${order.otpCode || order.otp_code || "N/A"}.`,
            category: "reminder",
            icon: "calendar-check-outline",
            read: false,
            date: "Today",
          });

          // 2. Overnight Fasting warning if fasting-sensitive tests exist
          const hasFastingTest = order.items?.some((item) => {
            const name = item.testName?.toLowerCase() || "";
            return name.includes("lipid") || name.includes("glucose") || name.includes("sugar") || name.includes("diabetes");
          });

          if (hasFastingTest) {
            generatedList.unshift({
              id: `fasting-warn-${order.orderId}`,
              orderId: order.orderId,
              title: "10-12 Hr Fasting Instructions",
              body: `Important: Your checkup contains fasting-sensitive diagnostics. Please do not consume food or sugary drinks for 10-12 hours prior to your collection at ${order.slotTime}.`,
              category: "reminder",
              icon: "alert-circle-outline",
              read: false,
              date: "Today",
            });
          }
        }

        if (isCollected) {
          generatedList.unshift({
            id: `sample-coll-${order.orderId}`,
            orderId: order.orderId,
            title: "Samples Under Analysis",
            body: `Your biological samples collected by ${order.agentName || "Agent"} have been transferred and are undergoing clinical processing at the laboratory.`,
            category: "diagnostic",
            icon: "flask-outline",
            read: false,
            date: "Today",
          });
        }

        if (isReady) {
          generatedList.unshift({
            id: `reports-rdy-${order.orderId}`,
            orderId: order.orderId,
            title: "Diagnostic Reports Available",
            body: `Great news! Diagnostic report values for checkup ID #${order.orderId} are completed and uploaded. You can now download or view your PDF results.`,
            category: "diagnostic",
            icon: "document-text-outline",
            read: false,
            date: "Today",
            pdfUrl: order.reportUrl || null,
          });
        }
      });

      setNotifications(generatedList);
    } catch (err) {
      console.log("Error generating notifications:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isFocused) {
      fetchOrdersAndGenerateNotifications();
    }
  }, [isFocused, user, backendApi]);

  const handleMarkAsRead = (id) => {
    setNotifications(
      notifications.map((notif) => (notif.id === id ? { ...notif, read: true } : notif))
    );
  };

  const handleMarkAllRead = () => {
    setNotifications(notifications.map((notif) => ({ ...notif, read: true })));
    Alert.alert("Success", "All alerts marked as read.");
  };

  const handleDeleteNotification = (id) => {
    setNotifications(notifications.filter((notif) => notif.id !== id));
  };

  const handleDownloadPDF = async (orderId) => {
    try {
      const response = await axios.get(`http://${backendApi}/api/orders/report/${orderId}`);
      const pdfUrl = response.data ? decodeURIComponent(response.data) : null;
      if (pdfUrl) {
        await WebBrowser.openBrowserAsync(pdfUrl);
      } else {
        Alert.alert("Error", "Report file is not available.");
      }
    } catch (err) {
      console.log("Error downloading report:", err);
      Alert.alert("Network Error", "Could not fetch report PDF.");
    }
  };

  const getFilteredNotifications = () => {
    if (activeFilter === "all") return notifications;
    return notifications.filter((notif) => notif.category === activeFilter);
  };

  const filteredNotifications = getFilteredNotifications();
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <View style={styles.container}>
      {/* Notifications Control Bar */}
      {notifications.length > 0 && (
        <View style={styles.controlBar}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Ionicons name="notifications-outline" size={16} color="#64748b" style={{ marginRight: 6 }} />
            {unreadCount > 0 ? (
              <Text style={styles.unreadCountText}>{unreadCount} New</Text>
            ) : (
              <Text style={styles.unreadCountText}>0 New</Text>
            )}
          </View>
          <TouchableOpacity onPress={handleMarkAllRead}>
            <Text style={styles.markAllReadText}>Mark all read</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Categorized Filter tags */}
      <View style={styles.filterBar}>
        <TouchableOpacity
          style={[styles.filterButton, activeFilter === "all" && styles.filterActive]}
          onPress={() => setActiveFilter("all")}
        >
          <Text style={[styles.filterLabel, activeFilter === "all" && styles.filterLabelActive]}>
            All Notifications
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterButton, activeFilter === "diagnostic" && styles.filterActive]}
          onPress={() => setActiveFilter("diagnostic")}
        >
          <Text style={[styles.filterLabel, activeFilter === "diagnostic" && styles.filterLabelActive]}>
            Diagnostics
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterButton, activeFilter === "reminder" && styles.filterActive]}
          onPress={() => setActiveFilter("reminder")}
        >
          <Text style={[styles.filterLabel, activeFilter === "reminder" && styles.filterLabelActive]}>
            Reminders
          </Text>
        </TouchableOpacity>
      </View>

      {/* Notifications list feed */}
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#0ea5e9" />
          <Text style={styles.loadingText}>Fetching recent updates...</Text>
        </View>
      ) : filteredNotifications.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="notifications-off-outline" size={60} color="#cbd5e1" />
          <Text style={styles.emptyTitle}>All caught up!</Text>
          <Text style={styles.emptyDesc}>
            There are currently no alerts or checkup instructions under this category.
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
          {filteredNotifications.map((notif) => {
            const isUnread = !notif.read;
            const isFasting = notif.id.startsWith("fasting");
            const isReady = notif.id.startsWith("reports-rdy");

            return (
              <TouchableOpacity
                key={notif.id}
                style={[styles.notifCard, isUnread && styles.notifCardUnread]}
                onPress={() => handleMarkAsRead(notif.id)}
                activeOpacity={0.8}
              >
                {/* Left col: Icon */}
                <View
                  style={[
                    styles.iconContainer,
                    isFasting ? styles.iconFasting : isReady ? styles.iconReady : styles.iconNormal,
                  ]}
                >
                  <Ionicons
                    name={notif.icon}
                    size={20}
                    color={isFasting ? "#f97316" : isReady ? "#16a34a" : "#0ea5e9"}
                  />
                </View>

                {/* Right col: Content */}
                <View style={styles.contentContainer}>
                  <View style={styles.notifHeader}>
                    <Text style={[styles.notifTitle, isUnread && styles.textBold]}>
                      {notif.title}
                    </Text>
                    <View style={styles.metaRow}>
                      <Text style={styles.dateText}>{notif.date}</Text>
                      {isUnread && <View style={styles.unreadDot} />}
                    </View>
                  </View>

                  <Text style={styles.bodyText}>{notif.body}</Text>

                  {/* Actions Row */}
                  <View style={styles.actionContainer}>
                    {isReady && notif.orderId && (
                      <TouchableOpacity
                        style={styles.downloadBtn}
                        onPress={() => handleDownloadPDF(notif.orderId)}
                      >
                        <Ionicons name="document-text" size={14} color="#fff" style={{ marginRight: 4 }} />
                        <Text style={styles.downloadBtnText}>View PDF Report</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      style={styles.deleteBtn}
                      onPress={() => handleDeleteNotification(notif.id)}
                    >
                      <Ionicons name="trash-outline" size={14} color="#ef4444" />
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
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
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerTitleRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  headerTitle: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "600",
  },
  unreadBadge: {
    backgroundColor: "#ef4444",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: 8,
  },
  unreadBadgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "700",
  },
  headerActionLabel: {
    color: "rgba(255, 255, 255, 0.9)",
    fontSize: 13,
    fontWeight: "500",
  },
  filterBar: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
    paddingHorizontal: 12,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 14,
    alignItems: "center",
    borderBottomWidth: 3,
    borderBottomColor: "transparent",
  },
  filterActive: {
    borderBottomColor: "#0ea5e9",
  },
  filterLabel: {
    fontSize: 12,
    fontWeight: "500",
    color: "#64748b",
  },
  filterLabelActive: {
    color: "#0ea5e9",
    fontWeight: "700",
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
  scrollContainer: {
    padding: 16,
    paddingBottom: 40,
  },
  notifCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 14,
    flexDirection: "row",
    marginBottom: 12,
  },
  notifCardUnread: {
    backgroundColor: "#f8fafc",
    borderColor: "#bae6fd",
    borderLeftWidth: 4,
    borderLeftColor: "#0ea5e9",
  },
  iconContainer: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  iconFasting: {
    backgroundColor: "#fff7ed",
  },
  iconReady: {
    backgroundColor: "#f0fdf4",
  },
  iconNormal: {
    backgroundColor: "#f0f9ff",
  },
  contentContainer: {
    flex: 1,
  },
  notifHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 4,
  },
  notifTitle: {
    fontSize: 14,
    color: "#1e293b",
    fontWeight: "600",
    flex: 1,
    marginRight: 10,
  },
  textBold: {
    fontWeight: "700",
    color: "#0f172a",
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  dateText: {
    fontSize: 11,
    color: "#94a3b8",
  },
  unreadDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#ef4444",
    marginLeft: 6,
  },
  bodyText: {
    fontSize: 12,
    color: "#475569",
    lineHeight: 17,
  },
  actionContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    paddingTop: 8,
  },
  downloadBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#16a34a",
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 6,
  },
  downloadBtnText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "600",
  },
  deleteBtn: {
    padding: 4,
    marginLeft: "auto",
  },
  controlBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#fff",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  unreadCountText: {
    fontSize: 13,
    color: "#64748b",
    fontWeight: "600",
  },
  markAllReadText: {
    fontSize: 13,
    color: "#0ea5e9",
    fontWeight: "700",
  },
});
