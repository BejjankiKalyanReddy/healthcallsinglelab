import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, Alert, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useCartStore } from "../scripts/store";
import { t, tTest } from "../scripts/localization";

export default function TestCard({ item, getLabName, onShowAll, language = "en" }) {
  const addToCart = useCartStore((state) => state.addToCart);
  const cartItems = useCartStore((state) => state.cartItems);

  const discountPercent = item.testOriginalPrice && item.testDiscountedPrice
    ? Math.round(((item.testOriginalPrice - item.testDiscountedPrice) / item.testOriginalPrice) * 100)
    : 0;

  return (
    <View style={styles.card}>
      {/* Header Info */}
      <View style={styles.mainRow}>
        <View style={styles.headerInfo}>
          {item.isPackage === 1 && (
            <View style={styles.packageBadgeInline}>
              <Text style={styles.packageBadgeText}>HEALTH PACKAGE</Text>
            </View>
          )}
          <Text style={styles.cardTitle}>{tTest(item.testName, language)}</Text>
          <Text style={styles.labNameSub}>
            🏥 {getLabName(item.labId)} • <Text style={styles.typeTextInline}>{item.testType || "Lab Test"}</Text>
          </Text>
          {item.isPackage === 1 && (
            <Text style={styles.packageCountText}>
              📦 {t("fasting_req", language) === "ఉపవాసం అవసరం" ? "ప్యాకేజీలో" : "Contains"} {item.packageTestIds?.split(',').length || 0} {t("fasting_req", language) === "ఉపవాసం అవసరం" ? "పరీక్షలు ఉన్నాయి" : "Tests"}
            </Text>
          )}
        </View>
        <Image
          source={item.testImage ? { uri: item.testImage } : require("../assets/images/Body_Icon.png")}
          style={styles.testImage}
          resizeMode="cover"
        />
      </View>

      {/* Description */}
      <Text style={styles.cardDesc} numberOfLines={1}>
        {item.testDescription}
      </Text>

      {/* Footer / Price & Add */}
      <View style={styles.cardFooter}>
        <View>
          <View style={styles.priceRow}>
            <Text style={styles.discountPrice}>₹{item.testDiscountedPrice}</Text>
            <Text style={styles.originalPrice}>₹{item.testOriginalPrice}</Text>
            {discountPercent > 0 && (
              <View style={styles.discountBadgeInline}>
                <Text style={styles.discountTextInline}>{discountPercent}% OFF</Text>
              </View>
            )}
          </View>
          <Text style={styles.reportTime}>⏱️ {t("report_time", language)}: {item.testReportTime || "12 Hours"}</Text>
          {item.collectionTube ? (
            <View style={styles.tubeRow}>
              <Ionicons name="funnel-outline" size={10} color="#059669" style={{ marginRight: 4 }} />
              <Text style={styles.tubeText}>{t("collection_tube", language)}: {item.collectionTube}</Text>
            </View>
          ) : null}
          {item.testCode ? (
            <View style={styles.tubeRow}>
              <Ionicons name="key-outline" size={10} color="#0ea5e9" style={{ marginRight: 4 }} />
              <Text style={styles.tubeText}>{t("test_code", language)}: {item.testCode}</Text>
            </View>
          ) : null}
          {item.method ? (
            <View style={styles.tubeRow}>
              <Ionicons name="flask-outline" size={10} color="#8b5cf6" style={{ marginRight: 4 }} />
              <Text style={styles.tubeText}>{t("method", language)}: {item.method}</Text>
            </View>
          ) : null}
          {item.schedule ? (
            <View style={styles.tubeRow}>
              <Ionicons name="calendar-outline" size={10} color="#f59e0b" style={{ marginRight: 4 }} />
              <Text style={styles.tubeText}>{t("schedule", language)}: {item.schedule}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.actionButtons}>
          <TouchableOpacity style={styles.infoBtn} onPress={() => onShowAll(item)}>
            <Ionicons name="information-circle-outline" size={14} color="#64748b" />
            <Text style={styles.infoBtnText}>{t("test_details", language) === "పరీక్ష వివరాలు" ? "వివరాలు" : "Details"}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => {
              const isAlreadyInCart = cartItems.some((ci) => ci.testId === item.testId);
              if (isAlreadyInCart) {
                Alert.alert(
                  language === 'te' ? 'హెచ్చరిక' : 'Alert',
                  language === 'te' ? 'ఈ పరీక్ష ఇప్పటికే కార్ట్‌లో ఉంది.' : 'Cannot add same test again'
                );
                return;
              }
              addToCart(item);
              Alert.alert(t("fasting_req", language) === "ఉపవాసం అవసరం" ? "విజయం" : "Success", t("fasting_req", language) === "ఉపవాసం అవసరం" ? "డయాగ్నోస్టిక్ పరీక్ష కార్ట్‌కు జోడించబడింది." : "Diagnostic test added to your cart.");
            }}
          >
            <Ionicons name="add" size={14} color="#0ea5e9" style={{ marginRight: 2 }} />
            <Text style={styles.addBtnText}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "చేర్చు" : "ADD"}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    paddingVertical: 12,
    paddingHorizontal: 12,
    marginBottom: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 2,
    elevation: 1,
  },
  mainRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 2,
  },
  testImage: {
    width: 48,
    height: 48,
    borderRadius: 8,
    marginLeft: 10,
    backgroundColor: "#f1f5f9",
  },
  headerInfo: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1e293b",
    lineHeight: 18,
  },
  labNameSub: {
    fontSize: 11,
    color: "#64748b",
    marginTop: 2,
    fontWeight: "500",
  },
  typeTextInline: {
    color: "#0ea5e9",
    fontSize: 10,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  cardDesc: {
    fontSize: 11,
    color: "#64748b",
    lineHeight: 16,
    marginBottom: 1,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    paddingTop: 8,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  discountPrice: {
    fontSize: 15,
    fontWeight: "800",
    color: "#0ea5e9",
    marginRight: 6,
  },
  originalPrice: {
    fontSize: 11,
    color: "#94a3b8",
    textDecorationLine: "line-through",
    marginRight: 6,
  },
  discountBadgeInline: {
    backgroundColor: "#fee2e2",
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  discountTextInline: {
    color: "#ef4444",
    fontSize: 9,
    fontWeight: "700",
  },
  reportTime: {
    fontSize: 10,
    color: "#64748b",
    fontWeight: "500",
    marginTop: 1,
  },
  tubeRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
    backgroundColor: "#ecfdf5",
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
    alignSelf: "flex-start",
  },
  tubeText: {
    fontSize: 9,
    fontWeight: "600",
    color: "#059669",
  },
  actionButtons: {
    flexDirection: "row",
    alignItems: "center",
  },
  infoBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f1f5f9",
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    marginRight: 6,
  },
  infoBtnText: {
    color: "#475569",
    fontSize: 10,
    fontWeight: "600",
    marginLeft: 3,
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#0ea5e9",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  addBtnText: {
    color: "#0ea5e9",
    fontSize: 10,
    fontWeight: "700",
  },
  packageBadgeInline: {
    backgroundColor: "#ecfdf5",
    borderWidth: 1,
    borderColor: "#a7f3d0",
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    alignSelf: "flex-start",
    marginBottom: 4,
  },
  packageBadgeText: {
    fontSize: 8,
    fontWeight: "700",
    color: "#059669",
  },
  packageCountText: {
    fontSize: 11,
    color: "#4f46e5",
    fontWeight: "700",
    marginTop: 2,
  },
});
