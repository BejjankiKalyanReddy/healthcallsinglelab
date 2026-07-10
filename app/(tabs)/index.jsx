import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Platform,
  Alert,
  Dimensions,
} from "react-native";
import { useIsFocused } from "@react-navigation/native";
import { Ionicons, FontAwesome5, MaterialCommunityIcons, MaterialIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import Constants from "expo-constants";
import axios from "axios";
import { useUserStore, useDefaultLocPincodeStore, useCartStore, useLanguageStore } from "../../scripts/store";
import { t } from "../../scripts/localization";

export default function Home() {
  const isFocused = useIsFocused();
  const { user } = useUserStore();
  const { language } = useLanguageStore();
  const { defaultPincode } = useDefaultLocPincodeStore();
  const cartItems = useCartStore((state) => state.cartItems);
  const addToCart = useCartStore((state) => state.addToCart);
  
  const backendApi = Constants.expoConfig?.extra?.backendIp;
  const { width: screenWidth } = Dimensions.get("window");
  const slideWidth = screenWidth - 32;

  const [activeOrders, setActiveOrders] = useState([]);
  const [loadingOrder, setLoadingOrder] = useState(false);
  const [banners, setBanners] = useState([]);
  
  const bannerScrollRef = useRef(null);
  const [activeBannerIndex, setActiveBannerIndex] = useState(0);

  // Dynamic Greeting depending on time of day
  const getGreeting = () => {
    const hr = new Date().getHours();
    if (hr < 12) return t("greeting_morning", language);
    if (hr < 17) return t("greeting_afternoon", language);
    return t("greeting_evening", language);
  };

  // Check active checkup bookings to track
  const checkActiveOrders = async () => {
    if (!user || !user.user_id) return;
    try {
      setLoadingOrder(true);
      const response = await axios.get(`http://${backendApi}/api/orders/user/${user.user_id}`);
      const orders = Array.isArray(response.data) ? response.data : [];

      // Filter active orders: booked, pending, en-route, arrived, sample collected, collected
      const inProgress = orders.filter(
        (o) => {
          const status = o.orderStatus?.toLowerCase() || "";
          return status === "booked" || status === "pending" || status === "en-route" || status === "arrived" || status === "sample collected" || status === "collected";
        }
      );
      // Sort or limit to max 5
      setActiveOrders(inProgress.slice(0, 5));
    } catch (err) {
      console.log("Error querying active orders:", err);
    } finally {
      setLoadingOrder(false);
    }
  };

  const fetchBanners = async () => {
    try {
      const response = await axios.get(`http://${backendApi}/api/banners/lab/440287`);
      setBanners(response.data || []);
    } catch (err) {
      console.log("Error loading banners:", err);
    }
  };

  useEffect(() => {
    if (isFocused) {
      checkActiveOrders();
      fetchBanners();
    }
  }, [isFocused, user, backendApi]);

  useEffect(() => {
    if (banners.length <= 1) return;
    const interval = setInterval(() => {
      const nextIndex = (activeBannerIndex + 1) % banners.length;
      bannerScrollRef.current?.scrollTo({
        x: nextIndex * slideWidth,
        animated: true,
      });
      setActiveBannerIndex(nextIndex);
    }, 10000);
    return () => clearInterval(interval);
  }, [activeBannerIndex, banners.length, slideWidth]);

  const handleBannerScroll = (event) => {
    const scrollOffset = event.nativeEvent.contentOffset.x;
    const index = Math.round(scrollOffset / slideWidth);
    if (index !== activeBannerIndex) {
      setActiveBannerIndex(index);
    }
  };

  const handleCategoryPress = (category) => {
    router.push({
      pathname: "/(tabs)/Tests",
      params: { testName: category },
    });
  };

  // Structured medical categories list
  const categoriesGrid = [
    { label: "Diabetes", icon: "water", color: "#fef2f2", iconColor: "#ef4444", category: "Diabetes" },
    { label: "Heart", icon: "heart", color: "#fff5f5", iconColor: "#f43f5e", category: "Heart" },
    { label: "Thyroid", icon: "dna", color: "#f0fdf4", iconColor: "#10b981", category: "Thyroid" },
    { label: "RTPCR Test", icon: "virus", color: "#f0f9ff", iconColor: "#0ea5e9", category: "RTPCR Test" },
    { label: "Checkups", icon: "clipboard-pulse", color: "#faf5ff", iconColor: "#a855f7", category: "Health Checkups" },
    { label: "Bone & Joint", icon: "bone", color: "#fffbeb", iconColor: "#d97706", category: "Bone & Joint" },
  ];

  // Static bestseller test profiles
  const bestSellers = [
    {
      testId: 10222,
      testName: "Complete Blood Count (CBC) - 3 Part",
      categoryName: "Health Checkups",
      testDescription: "Evaluates overall cellular health and screens for anemia, infections, or leukemia.",
      testOriginalPrice: 450.0,
      testDiscountedPrice: 225.0,
      testReportTime: "8 Hours",
      params: "24 Parameters",
      labId: 440287,
    },
    {
      testId: 10223,
      testName: "Thyroid Profile (T3, T4, TSH)",
      categoryName: "Thyroid",
      testDescription: "Measures blood levels of thyroid hormones to detect hypo or hyperthyroidism.",
      testOriginalPrice: 700.0,
      testDiscountedPrice: 350.0,
      testReportTime: "12 Hours",
      params: "3 Parameters",
      labId: 440287,
    },
    {
      testId: 10224,
      testName: "Lipid Profile (Cholesterol, Triglycerides)",
      categoryName: "Heart",
      testDescription: "Measures cholesterol and fat values to calculate clinical cardiac risk.",
      testOriginalPrice: 900.0,
      testDiscountedPrice: 450.0,
      testReportTime: "12 Hours",
      params: "7 Parameters",
      labId: 440287,
    },
  ];

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* 1. Welcoming Greeting Row */}
        <View style={styles.welcomeContainer}>
          <View>
            <Text style={styles.welcomeSub}>{getGreeting()},</Text>
            <Text style={styles.welcomeTitle}>{user?.fullname || "Kalyan Reddy"}</Text>
          </View>
          <View style={styles.welcomeEmojiBox}>
            <Text style={styles.welcomeEmoji}>👋</Text>
          </View>
        </View>

        {/* 2. Simulated Explorer Search Bar */}
        <TouchableOpacity style={styles.searchBarTrigger} onPress={() => router.push({ pathname: "/search", params: { from: "/(tabs)" } })}>
          <Ionicons name="search" size={18} color="#94a3b8" style={{ marginRight: 10 }} />
          <Text style={styles.searchBarText}>{t("search_placeholder", language)}</Text>
        </TouchableOpacity>

        {/* 4. Promotional Swipe Slider Banners */}
        {banners && banners.length > 0 ? (
          <ScrollView
            ref={bannerScrollRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            style={styles.bannersSlider}
            contentContainerStyle={styles.bannersSliderContent}
            onMomentumScrollEnd={handleBannerScroll}
          >
            {banners.map((banner, index) => (
              <View key={banner.bannerId || index} style={[styles.bannerSlide, { width: slideWidth }]}>
                <Image
                  source={{ uri: banner.imageUrl }}
                  style={styles.bannerSlideImage}
                  resizeMode="cover"
                />
              </View>
            ))}
          </ScrollView>
        ) : (
          <View style={styles.promoBanner}>
            <View style={{ flex: 1 }}>
              <View style={styles.promoBadge}>
                <Text style={styles.promoBadgeText}>LIMITED OFFER</Text>
              </View>
              <Text style={styles.promoTitle}>Up to 50% OFF</Text>
              <Text style={styles.promoSubtitle}>Book Diagnostic Tests</Text>
              <Text style={styles.promoDesc}>Free hygienic sample collection from your doorstep.</Text>
              <TouchableOpacity style={styles.promoBtn} onPress={() => handleCategoryPress("Health Checkups")}>
                <Text style={styles.promoBtnText}>Browse Packages</Text>
              </TouchableOpacity>
            </View>
            <Image
              source={require("../../assets/images/Laboratory.png")}
              style={styles.promoImage}
            />
          </View>
        )}

        {/* 3. Active Checkup Booking Slider (Moved below the offers banner) */}
        {activeOrders && activeOrders.length > 0 ? (
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            style={styles.trackingSlider}
            contentContainerStyle={styles.trackingSliderContent}
          >
            {activeOrders.map((order, index) => (
              <View key={order.orderId || index} style={[styles.trackingCard, { width: slideWidth, marginBottom: 0 }]}>
                <View style={styles.trackingHeaderRow}>
                  <View style={styles.trackingBadge}>
                    <View style={styles.glowingDot} />
                    <Text style={styles.trackingBadgeText}>{t("live_tracking", language)}</Text>
                  </View>
                  <Text style={styles.trackingOrderText}>{t("order_id", language)}: #{order.orderId}</Text>
                </View>
                
                <View style={styles.trackingBody}>
                  <Text style={styles.trackingTitle}>{t("upcoming_checkup", language)}</Text>
                  <Text style={styles.trackingSlotText}>
                    {t("order_details", language)}: {order.slotDate} at {order.slotTime}
                  </Text>
                  <Text style={styles.trackingDesc}>
                    {order.orderStatus?.toLowerCase() === "booked" || order.orderStatus?.toLowerCase() === "pending" || order.orderStatus?.toLowerCase() === "en-route" || order.orderStatus?.toLowerCase() === "arrived"
                      ? `${t("fasting_req", language) === "ఉపవాసం అవసరం" ? "టెక్నీషియన్ కేటాయించబడ్డారు" : "Technician Assigned"}: ${order.agentName || "Rahul Sharma"} ${t("fasting_req", language) === "ఉపవాసం అవసరం" ? "దారిలో ఉన్నారు." : "is en route."}`
                      : t("collected_desc", language)}
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.trackButton}
                  onPress={() =>
                    router.push({
                      pathname: "/(stack)/OrderDetails",
                      params: { orderId: order.orderId, from: "home" },
                    })
                  }
                >
                  <Ionicons name="navigate" size={16} color="#fff" style={{ marginRight: 6 }} />
                  <Text style={styles.trackButtonText}>{t("track_btn", language)}</Text>
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
        ) : null}

        {/* 5. Health Condition visual grid */}
        <Text style={styles.sectionTitle}>{t("browse_concerns", language)}</Text>
        <View style={styles.gridContainer}>
          {categoriesGrid.map((item, idx) => (
            <TouchableOpacity
              key={idx}
              style={styles.gridCard}
              onPress={() => handleCategoryPress(item.category)}
            >
              <View style={[styles.gridIconBox, { backgroundColor: item.color }]}>
                <MaterialCommunityIcons name={item.icon} size={24} color={item.iconColor} />
              </View>
              <Text style={styles.gridLabel}>{t(item.label, language)}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* 6. Best Seller Diagnostic Cards */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Best Sellers Diagnostic Tests</Text>
          <TouchableOpacity onPress={() => handleCategoryPress("Health Checkups")}>
            <Text style={styles.seeAllText}>See all</Text>
          </TouchableOpacity>
        </View>

        {bestSellers.map((item) => (
          <View key={item.testId} style={styles.bestSellerCard}>
            <View style={styles.bestSellerBadge}>
              <Text style={styles.bestSellerBadgeText}>50% OFF</Text>
            </View>
            
            <View style={styles.bestSellerHeader}>
              <Text style={styles.bestSellerName}>{item.testName}</Text>
              <Text style={styles.bestSellerParams}>{item.params}</Text>
            </View>

            <Text style={styles.bestSellerDesc} numberOfLines={2}>
              {item.testDescription}
            </Text>

            <View style={styles.bestSellerFooter}>
              <View>
                <View style={styles.priceRow}>
                  <Text style={styles.discountPrice}>₹{item.testDiscountedPrice}</Text>
                  <Text style={styles.originalPrice}>₹{item.testOriginalPrice}</Text>
                </View>
                <Text style={styles.reportMeta}>⏱️ Reports in: {item.testReportTime}</Text>
              </View>

              <TouchableOpacity
                style={styles.addCartBtn}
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
                  Alert.alert(language === 'te' ? "విజయం" : "Success", language === 'te' ? "డయాగ్నోస్టిక్ పరీక్ష కార్ట్‌కు జోడించబడింది." : "Diagnostic test added to your cart.");
                }}
              >
                <Ionicons name="add" size={14} color="#0ea5e9" style={{ marginRight: 2 }} />
                <Text style={styles.addCartBtnText}>ADD</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  welcomeContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 2,
    elevation: 1,
  },
  welcomeSub: {
    fontSize: 12,
    color: "#64748b",
    fontWeight: "500",
  },
  welcomeTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0f172a",
    marginTop: 2,
  },
  welcomeEmojiBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#fff7ed",
    justifyContent: "center",
    alignItems: "center",
  },
  welcomeEmoji: {
    fontSize: 18,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  searchBarTrigger: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  searchBarText: {
    fontSize: 13,
    color: "#94a3b8",
    fontWeight: "500",
  },
  trackingSlider: {
    height: 185,
    marginBottom: 16,
  },
  trackingSliderContent: {
    paddingRight: 0,
  },
  trackingCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#bae6fd",
    borderLeftWidth: 5,
    borderLeftColor: "#0ea5e9",
    padding: 16,
    marginBottom: 16,
    shadowColor: "#0ea5e9",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  trackingHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  trackingBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f0f9ff",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  glowingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#0ea5e9",
    marginRight: 6,
  },
  trackingBadgeText: {
    fontSize: 10,
    color: "#0284c7",
    fontWeight: "700",
    textTransform: "uppercase",
  },
  trackingOrderText: {
    fontSize: 11,
    color: "#64748b",
    fontWeight: "600",
  },
  trackingBody: {
    marginBottom: 14,
  },
  trackingTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0f172a",
  },
  trackingSlotText: {
    fontSize: 12,
    color: "#475569",
    fontWeight: "500",
    marginTop: 2,
  },
  trackingDesc: {
    fontSize: 12,
    color: "#64748b",
    marginTop: 6,
    lineHeight: 16,
  },
  trackButton: {
    backgroundColor: "#0ea5e9",
    paddingVertical: 10,
    borderRadius: 8,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  trackButtonText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "700",
  },
  promoBanner: {
    backgroundColor: "#f0f9ff",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#bae6fd",
    flexDirection: "row",
    marginBottom: 20,
  },
  bannersSlider: {
    height: 150,
    marginBottom: 20,
  },
  bannersSliderContent: {
    paddingRight: 0,
  },
  bannerSlide: {
    height: 150,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#f1f5f9",
  },
  bannerSlideImage: {
    width: "100%",
    height: "100%",
  },
  promoBadge: {
    backgroundColor: "#0ea5e9",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: "flex-start",
    marginBottom: 6,
  },
  promoBadgeText: {
    color: "#fff",
    fontSize: 8,
    fontWeight: "700",
  },
  promoTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#0369a1",
  },
  promoSubtitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0f172a",
    marginTop: 2,
  },
  promoDesc: {
    fontSize: 11,
    color: "#475569",
    marginTop: 4,
    lineHeight: 15,
  },
  promoBtn: {
    backgroundColor: "#0ea5e9",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    alignSelf: "flex-start",
    marginTop: 12,
  },
  promoBtnText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "700",
  },
  promoImage: {
    width: 100,
    height: 100,
    alignSelf: "center",
    resizeMode: "contain",
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1e293b",
    marginBottom: 12,
  },
  gridContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 24,
  },
  gridCard: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    width: "31%",
    paddingVertical: 14,
    alignItems: "center",
    marginBottom: 10,
  },
  gridIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  gridLabel: {
    fontSize: 11,
    color: "#475569",
    fontWeight: "600",
    textAlign: "center",
  },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  seeAllText: {
    fontSize: 13,
    color: "#0ea5e9",
    fontWeight: "600",
  },
  bestSellerCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 16,
    marginBottom: 12,
  },
  bestSellerBadge: {
    backgroundColor: "#fee2e2",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: "flex-start",
    marginBottom: 8,
  },
  bestSellerBadgeText: {
    color: "#ef4444",
    fontSize: 9,
    fontWeight: "700",
  },
  bestSellerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 6,
  },
  bestSellerName: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1e293b",
    flex: 1,
    marginRight: 10,
  },
  bestSellerParams: {
    fontSize: 11,
    color: "#64748b",
    fontWeight: "500",
  },
  bestSellerDesc: {
    fontSize: 12,
    color: "#64748b",
    lineHeight: 16,
    marginBottom: 12,
  },
  bestSellerFooter: {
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
  discountPrice: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0ea5e9",
    marginRight: 6,
  },
  originalPrice: {
    fontSize: 12,
    color: "#94a3b8",
    textDecorationLine: "line-through",
  },
  reportMeta: {
    fontSize: 11,
    color: "#475569",
    fontWeight: "500",
    marginTop: 2,
  },
  addCartBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#0ea5e9",
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 6,
  },
  addCartBtnText: {
    color: "#0ea5e9",
    fontSize: 11,
    fontWeight: "700",
  },
});
