import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  Linking,
  ActivityIndicator,
} from "react-native";
import { useNavigation } from "expo-router";
import { DrawerActions } from "@react-navigation/native";
import { Ionicons, FontAwesome, MaterialIcons } from "@expo/vector-icons";
import Constants from "expo-constants";
import axios from "axios";
import { useLanguageStore } from "../scripts/store";
import { t } from "../scripts/localization";

export default function HelpScreen() {
  const navigation = useNavigation();
  const backendApi = Constants.expoConfig?.extra?.backendIp;
  const { language } = useLanguageStore();

  const [lab, setLab] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fallback defaults for Lab ID 440287
  const defaultLabName = "Associated Diagnostics Lab";
  const defaultContact = "+91 98765 43210";
  const defaultEmail = "support@associateddiagnostics.com";

  useEffect(() => {
    const fetchLabDetails = async () => {
      try {
        setLoading(true);
        const response = await axios.get(`http://${backendApi}/api/lab/labbyid?id=440287`);
        if (response.data) {
          setLab(response.data);
        }
      } catch (err) {
        console.log("Error fetching lab details in HelpScreen:", err);
      } finally {
        setLoading(false);
      }
    };
    if (backendApi) {
      fetchLabDetails();
    } else {
      setLoading(false);
    }
  }, [backendApi]);

  const labName = lab?.labName || defaultLabName;
  const rawContact = lab?.labContactNumber || defaultContact;
  // Clean up contact number for WhatsApp / Calling
  const contactClean = rawContact.replace(/[^0-9]/g, "");
  const emailAddress = labName.toLowerCase().replace(/\s+/g, "") + "@healthcall.com";

  const handleCall = () => {
    const url = `tel:${contactClean}`;
    Linking.canOpenURL(url)
      .then((supported) => {
        if (supported) {
          Linking.openURL(url);
        } else {
          alert(t("fasting_req", language) === "ఉపవాసం అవసరం" ? "ఈ పరికరంలో ఫోన్ కాల్స్ మద్దతు లేదు." : "Phone calls are not supported on this device.");
        }
      })
      .catch((err) => console.log("Error opening dialer:", err));
  };

  const handleWhatsApp = () => {
    const url = `https://wa.me/${contactClean.startsWith("91") ? contactClean : "91" + contactClean}?text=Hello%20${encodeURIComponent(labName)},%20I%20need%20assistance%20with%20my%20test%20booking.`;
    Linking.openURL(url).catch(() => {
      alert(t("fasting_req", language) === "ఉపవాసం అవసరం" ? "ఈ పరికరంలో వాట్సాప్ ఇన్‌స్టాల్ చేయబడలేదు." : "WhatsApp is not installed on this device.");
    });
  };

  const handleEmail = () => {
    const url = `mailto:${emailAddress}?subject=Support%20Request%20-%20HealthCall`;
    Linking.openURL(url).catch(() => {
      alert(t("fasting_req", language) === "ఉపవాసం అవసరం" ? "మెయిల్ యాప్ అందుబాటులో లేదు." : "Mail app is not available.");
    });
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
          style={styles.menuButton}
        >
          <Ionicons name="menu" size={26} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("help_us", language)}</Text>
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#0ea5e9" />
          <Text style={styles.loadingText}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "మద్దతు వివరాలను లోడ్ చేస్తోంది..." : "Loading support details..."}</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {/* Lab Info Card */}
          <View style={styles.labCard}>
            <View style={styles.labIconWrapper}>
              <MaterialIcons name="local-hospital" size={32} color="#fff" />
            </View>
            <Text style={styles.labNameTitle}>{labName}</Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "అంగీకృత లాబొరేటరీ భాగస్వామి" : "ACCREDITED LABORATORY PARTNER"}</Text>
            </View>
            <Text style={styles.labDescription}>
              {t("fasting_req", language) === "ఉపవాసం అవసరం" ? "మేము అత్యంత పరిశుభ్రతతో మరియు స్పర్శరహిత నమూనా సేకరణతో అత్యంత ఖచ్చితమైన విశ్లేషణ నివేదికలను అందించడానికి కట్టుబడి ఉన్నాము. ఏదైనా బుకింగ్ సహాయం, రీషెడ్యూల్ లేదా రిపోర్ట్ ప్రశ్నల కోసం క్రింద మమ్మల్ని సంప్రదించండి." : "We are committed to delivering highly accurate diagnostic reports with extreme hygiene and contactless sample collection. Contact us below for any booking help, rescheduling, or report queries."}
            </Text>
          </View>

          {/* Help Options List */}
          <Text style={styles.sectionTitle}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "నేరుగా సంప్రదించండి" : "Get in touch directly"}</Text>

          {/* Call Card */}
          <TouchableOpacity style={styles.supportItemCard} onPress={handleCall} activeOpacity={0.8}>
            <View style={[styles.iconBox, { backgroundColor: "#e0f2fe" }]}>
              <Ionicons name="call" size={24} color="#0ea5e9" />
            </View>
            <View style={styles.supportInfo}>
              <Text style={styles.supportLabel}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "ఫోన్ కాల్ మద్దతు" : "Phone Call Support"}</Text>
              <Text style={styles.supportValue}>{rawContact}</Text>
            </View>
            <View style={styles.actionArrow}>
              <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
            </View>
          </TouchableOpacity>

          {/* WhatsApp Card */}
          <TouchableOpacity style={styles.supportItemCard} onPress={handleWhatsApp} activeOpacity={0.8}>
            <View style={[styles.iconBox, { backgroundColor: "#dcfce7" }]}>
              <FontAwesome name="whatsapp" size={26} color="#22c55e" />
            </View>
            <View style={styles.supportInfo}>
              <Text style={styles.supportLabel}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "వాట్సాప్ చాట్ మద్దతు" : "WhatsApp Chat Support"}</Text>
              <Text style={styles.supportValue}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "మా కార్యనిర్వాహకుడితో చాట్ చేయండి" : "Chat with our executive"}</Text>
            </View>
            <View style={styles.actionArrow}>
              <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
            </View>
          </TouchableOpacity>

          {/* Email Card */}
          <TouchableOpacity style={styles.supportItemCard} onPress={handleEmail} activeOpacity={0.8}>
            <View style={[styles.iconBox, { backgroundColor: "#fef2f2" }]}>
              <Ionicons name="mail" size={24} color="#ef4444" />
            </View>
            <View style={styles.supportInfo}>
              <Text style={styles.supportLabel}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "ఇమెయిల్ మద్దతు" : "Email Support"}</Text>
              <Text style={styles.supportValue}>{emailAddress}</Text>
            </View>
            <View style={styles.actionArrow}>
              <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
            </View>
          </TouchableOpacity>

          {/* Quick Notice */}
          <View style={styles.noticeBox}>
            <Ionicons name="information-circle-outline" size={20} color="#0369a1" style={{ marginRight: 10 }} />
            <Text style={styles.noticeText}>
              {t("fasting_req", language) === "ఉపవాసం అవసరం" ? "ఫ్లేబోటోమిస్ట్ సేకరణ ఏజెంట్లు ఉదయం 7:00 నుండి రాత్రి 8:00 గంటల మధ్య పని చేస్తారు. సాధారణంగా నమూనా సేకరణ తర్వాత 8 నుండి 12 గಂಟల వ్యవధిలో నిവേదికలు సిద్ధమవుతాయి." : "Phlebotomist collection agents operate between 7:00 AM and 8:00 PM. Reports are typically ready within 8 to 12 hours after sample collection."}
            </Text>
          </View>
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
    paddingHorizontal: 15,
    flexDirection: "row",
    alignItems: "center",
  },
  menuButton: {
    marginRight: 15,
    padding: 4,
  },
  headerTitle: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "700",
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 12,
    color: "#64748b",
  },
  labCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 20,
    alignItems: "center",
    marginBottom: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 6,
    elevation: 2,
  },
  labIconWrapper: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#0ea5e9",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
  },
  labNameTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1e293b",
    textAlign: "center",
  },
  badge: {
    backgroundColor: "#f0f9ff",
    borderWidth: 1,
    borderColor: "#bae6fd",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginTop: 8,
    marginBottom: 14,
  },
  badgeText: {
    color: "#0369a1",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  labDescription: {
    fontSize: 13,
    color: "#64748b",
    lineHeight: 18,
    textAlign: "center",
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0f172a",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  supportItemCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.01,
    shadowRadius: 3,
    elevation: 1,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  supportInfo: {
    flex: 1,
  },
  supportLabel: {
    fontSize: 12,
    color: "#94a3b8",
    fontWeight: "600",
    textTransform: "uppercase",
  },
  supportValue: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1e293b",
    marginTop: 2,
  },
  actionArrow: {
    padding: 4,
  },
  noticeBox: {
    backgroundColor: "#f0f9ff",
    borderWidth: 1,
    borderColor: "#bae6fd",
    borderRadius: 12,
    padding: 14,
    flexDirection: "row",
    alignItems: "flex-start",
    marginTop: 16,
  },
  noticeText: {
    fontSize: 12,
    color: "#0369a1",
    flex: 1,
    lineHeight: 16,
  },
});
