import React from "react";
import {
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons, MaterialCommunityIcons, MaterialIcons } from "@expo/vector-icons";

const categories = [
  {
    title: "Health Checkups",
    discount: "Up to 74% OFF",
    desc: "Complete, full body general wellness diagnostic panels.",
    icon: "clipboard-pulse",
    bgColor: "#faf5ff",
    iconColor: "#a855f7",
  },
  {
    title: "RTPCR Test",
    discount: "Up to 74% OFF",
    desc: "Active Covid-19 screening and viral respiratory panels.",
    icon: "virus",
    bgColor: "#f0f9ff",
    iconColor: "#0ea5e9",
  },
  {
    title: "Diabetes",
    discount: "Up to 68% OFF",
    desc: "Fasting blood glucose parameters and HbA1c panels.",
    icon: "water",
    bgColor: "#fef2f2",
    iconColor: "#ef4444",
  },
  {
    title: "Heart",
    discount: "Up to 74% OFF",
    desc: "Cardiac lipid profiles, cholesterol values, and cardiac health checkups.",
    icon: "heart",
    bgColor: "#fff5f5",
    iconColor: "#f43f5e",
  },
  {
    title: "Thyroid",
    discount: "Up to 74% OFF",
    desc: "TSH, Free T3, and Free T4 endocrine screening.",
    icon: "dna",
    bgColor: "#f0fdf4",
    iconColor: "#10b981",
  },
  {
    title: "Bone & Joint",
    discount: "Up to 70% OFF",
    desc: "Essential Calcium levels, Vitamin D3, and uric acid panels.",
    icon: "bone",
    bgColor: "#fffbeb",
    iconColor: "#d97706",
  },
  {
    title: "General",
    discount: "Up to 60% OFF",
    desc: "Basic general health screening and common medical diagnostics.",
    icon: "stethoscope",
    bgColor: "#fef3c7",
    iconColor: "#d97706",
  },
];

export default function BrowseByHealth() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      {/* Search Trigger */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.searchBarTrigger} onPress={() => router.push({ pathname: "/search", params: { from: "/(tabs)/browsebyhealth" } })}>
          <Ionicons name="search" size={18} color="#94a3b8" style={{ marginRight: 10 }} />
          <Text style={styles.searchBarText}>Search for blood tests, health packages...</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionTitle}>Browse by Health Concerns</Text>

        {/* Categories Cards Grid */}
        <View style={styles.grid}>
          {categories.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={styles.card}
              onPress={() =>
                router.push({
                  pathname: `/(tabs)/Tests`,
                  params: { testName: item.title },
                })
              }
              activeOpacity={0.9}
            >
              {/* Card Header: Icon and Discount badge */}
              <View style={styles.cardHeader}>
                <View style={[styles.iconContainer, { backgroundColor: item.bgColor }]}>
                  <MaterialCommunityIcons name={item.icon} size={24} color={item.iconColor} />
                </View>
                <View style={styles.discountBadge}>
                  <Text style={styles.discountText}>{item.discount}</Text>
                </View>
              </View>

              {/* Card Body */}
              <View style={styles.cardBody}>
                <Text style={styles.titleText}>{item.title}</Text>
                <Text style={styles.descText} numberOfLines={3}>
                  {item.desc}
                </Text>
              </View>

              {/* Card Footer Action */}
              <View style={styles.cardFooter}>
                <Text style={styles.actionText}>Browse Catalog</Text>
                <Ionicons name="chevron-forward" size={14} color="#0ea5e9" style={{ marginLeft: 2 }} />
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Clinical Guideline Alert Card */}
        <View style={styles.guidelineCard}>
          <MaterialIcons name="info-outline" size={20} color="#0284c7" style={{ marginRight: 10 }} />
          <View style={{ flex: 1 }}>
            <Text style={styles.guidelineTitle}>Fasting Notice Guidelines</Text>
            <Text style={styles.guidelineDesc}>
              Standard checks like lipid profiles, fasting blood glucose, and comprehensive health panels require 10-12 hours of overnight fasting prior to your sample collection appointment.
            </Text>
          </View>
        </View>

      </ScrollView>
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
    paddingTop: Platform.OS === "ios" ? 10 : 16,
    paddingBottom: 12,
  },
  searchBarTrigger: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f1f5f9",
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 40,
  },
  searchBarText: {
    fontSize: 13,
    color: "#94a3b8",
    fontWeight: "500",
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1e293b",
    marginBottom: 16,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  card: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    width: "48%",
    padding: 14,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 2,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  discountBadge: {
    backgroundColor: "#fee2e2",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  discountText: {
    color: "#ef4444",
    fontSize: 8,
    fontWeight: "700",
  },
  cardBody: {
    flex: 1,
    marginBottom: 14,
  },
  titleText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1e293b",
    marginBottom: 4,
  },
  descText: {
    fontSize: 11,
    color: "#64748b",
    lineHeight: 15,
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    paddingTop: 10,
  },
  actionText: {
    color: "#0ea5e9",
    fontSize: 11,
    fontWeight: "700",
  },
  guidelineCard: {
    backgroundColor: "#f0f9ff",
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: "#bae6fd",
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
    marginBottom: 20,
  },
  guidelineTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#0369a1",
  },
  guidelineDesc: {
    fontSize: 11,
    color: "#0284c7",
    marginTop: 2,
    lineHeight: 15,
  },
});
