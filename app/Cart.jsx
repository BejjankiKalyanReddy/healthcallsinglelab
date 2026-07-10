import React, { useState ,useEffect} from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet, Image, Platform, Alert, ActivityIndicator } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons, MaterialIcons, Feather } from '@expo/vector-icons';
import { useCartStore, useLabIdStore, useUserStore, useLanguageStore } from '../scripts/store';
import { t, tTest } from '../scripts/localization';
import axios from 'axios';
import Constants from 'expo-constants';
import * as ImagePicker from 'expo-image-picker';

const fallbackImage = require('../assets/images/Body_Icon.png');

export default function Cart() {
  const { from } = useLocalSearchParams();
  const backendApi = Constants.expoConfig?.extra?.backendIp;
  const { cartItems, removeFromCart, collectionType, setCollectionType, selectedSlot, selectedAddress, selectedLab, setSelectedLab, prescriptionUrl, setPrescriptionUrl } = useCartStore();
  const [coupon, setCoupon] = useState('');
  const [labLocations, setLabLocations] = useState([]);
  const { labId } = useLabIdStore();
  const { user } = useUserStore();
  const { language } = useLanguageStore();

  const [selectedBranch, setSelectedBranch] = useState(null);
  const [showBranchDropdown, setShowBranchDropdown] = useState(false);

  const [uploadingPrescription, setUploadingPrescription] = useState(false);

  const handlePickPrescription = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        language === 'te' ? 'అనుమతి అవసరం' : 'Permission Required',
        language === 'te' 
          ? 'ప్రిస్క్రిప్షన్ అప్‌లోడ్ చేయడానికి దయచేసి ఫోటో లైబ్రరీ అనుమతిని మంజూరు చేయండి.' 
          : 'Please grant photo library access to upload prescriptions.'
      );
      return;
    }

    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: false,
      quality: 0.8,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      const localUri = result.assets[0].uri;
      setUploadingPrescription(true);
      try {
        const formData = new FormData();
        const filename = localUri.split('/').pop();
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : 'image';

        formData.append('file', {
          uri: localUri,
          name: filename,
          type: type,
        });
        formData.append('folder', 'prescriptions');

        const response = await axios.post(`http://${backendApi}/api/upload`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });

        if (response.status === 200 && response.data.url) {
          setPrescriptionUrl(response.data.url);
          Alert.alert(
            language === 'te' ? 'అప్‌లోడ్ పూర్తయింది' : 'Upload Success',
            language === 'te' ? 'ప్రిస్క్రిప్షన్ విజయవంతంగా అప్‌లోడ్ చేయబడింది!' : 'Prescription uploaded successfully!'
          );
        } else {
          Alert.alert('Error', 'Upload failed');
        }
      } catch (err) {
        console.log('Error uploading prescription:', err);
        Alert.alert('Error', 'An error occurred during file upload.');
      } finally {
        setUploadingPrescription(false);
      }
    }
  };

  const handleBack = () => {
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
  };

  const effectiveLabId = labId || cartItems[0]?.labId || cartItems[0]?.lab_id;

  useEffect(() => {
    const fetchLabLocations = async () => {
      if (!effectiveLabId) return;
      try {
        const response = await axios.get(`http://${backendApi}/api/lab-locations/bylabid/${effectiveLabId}`);
        setLabLocations(response.data);
        if (response.data && response.data.length > 0 && !selectedBranch) {
          setSelectedBranch(response.data[0]);
        }
        console.log("Lab Locations: ", response.data);
      } catch (err) {
        console.log("Error fetching labs:", err);
      }
    };

    if (effectiveLabId) {
      fetchLabLocations();
    }
  }, [effectiveLabId, backendApi, selectedBranch]);

  useEffect(() => {
    const fetchLabDetails = async () => {
      if (!effectiveLabId || selectedLab) return;
      try {
        const response = await axios.get(`http://${backendApi}/api/lab/`);
        if (response.data && Array.isArray(response.data)) {
          const foundLab = response.data.find(
            l => String(l.labId) === String(effectiveLabId) || String(l.lab_id) === String(effectiveLabId)
          );
          if (foundLab) {
            setSelectedLab(foundLab);
          }
        }
      } catch (err) {
        console.log("Error fetching lab details:", err);
      }
    };
    fetchLabDetails();
  }, [effectiveLabId, selectedLab, backendApi, setSelectedLab]);

  const handleProceed = () => {
    if (cartItems.length === 0) {
      Alert.alert(t("fasting_req", language) === "ఉపవాసం అవసరం" ? "ఖాళీ కార్ట్" : "Empty Cart", t("cart_empty", language));
      return;
    }
    if (collectionType === 'clinic' && !selectedBranch) {
      Alert.alert(t("fasting_req", language) === "ఉపవాసం అవసరం" ? "శాఖ అవసరం" : "Branch Required", t("fasting_req", language) === "ఉపవాసం అవసరం" ? "దయచేసి కొనసాగడానికి ఒక శాఖను ఎంచుకోండి." : "Please select a branch center to proceed.");
      return;
    }

    if (!user || !user.user_id) {
      router.push({ pathname: '/(auth)/login', params: { returnTo: '/SlotSelection' } });
    } else {
      router.push('/SlotSelection');
    }
  };

  const calculateTotal = () => {
    let total = 0;
    cartItems.forEach(item => total += (item.testDiscountedPrice || 0));
    return total;
  };

  const calculateMRP = () => {
    let total = 0;
    cartItems.forEach(item => total += (item.testOriginalPrice || 0));
    return total;
  };

  const total = calculateTotal();
  const mrp = calculateMRP();
  const discount = mrp - total;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Ionicons name="chevron-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("your_cart", language)}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Summary Bar */}
        <View style={styles.summaryBar}>
          <Text style={styles.summaryText}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "రిపోర్ట్ డ్రా వివరాలు" : "Report Draw Details"}</Text>
          <Text style={styles.summaryItems}>{cartItems.length} {t("fasting_req", language) === "ఉపవాసం అవసరం" ? "పరీక్షలు ఎంచుకోబద్ధాయి" : "Diagnostics Selected"}</Text>
        </View>


        {/* Cart Items */}
        <View style={styles.itemsContainer}>
          {cartItems.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="cart-outline" size={60} color="#cbd5e1" style={{ marginBottom: 12 }} />
              <Text style={styles.emptyCartText}>{t("cart_empty", language)}</Text>
            </View>
          ) : (
            cartItems.map((item, index) => {
              const itemDiscount = (item.testOriginalPrice || 0) - (item.testDiscountedPrice || 0);
              const discountPercent = item.testOriginalPrice > 0 ? Math.round((itemDiscount / item.testOriginalPrice) * 100) : 0;
              
              return (
                <View key={item.testId || index} style={styles.itemCard}>
                  <View style={styles.itemIconContainer}>
                    <Ionicons name="flask-outline" size={24} color="#0ea5e9" />
                  </View>
                   <View style={styles.itemDetails}>
                    <View style={styles.itemNameRow}>
                      <Text style={styles.itemName} numberOfLines={2}>{tTest(item.testName, language)}</Text>
                      <TouchableOpacity onPress={() => removeFromCart(item.testId)} style={styles.deleteBtn}>
                        <Feather name="trash-2" size={16} color="#ef4444" />
                      </TouchableOpacity>
                    </View>
                    
                    <Text style={styles.itemLabName}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "సౌకర్యం" : "Facility"}: {selectedLab?.labName || "Partner Laboratory"}</Text>

                    <View style={styles.itemFooterRow}>
                      <View style={styles.priceContainer}>
                        <Text style={styles.itemPrice}>₹{item.testDiscountedPrice}</Text>
                        {itemDiscount > 0 && (
                          <Text style={styles.itemOriginalPrice}>₹{item.testOriginalPrice}</Text>
                        )}
                      </View>
                      {discountPercent > 0 && (
                        <View style={styles.discountBadge}>
                          <Text style={styles.discountBadgeText}>Save {discountPercent}%</Text>
                        </View>
                      )}
                    </View>
                  </View>
                </View>
              );
            })
          )}
        </View>

        {/* Upload Prescription */}
        {prescriptionUrl ? (
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: '#0ea5e9',
            borderRadius: 12,
            paddingVertical: 12,
            paddingHorizontal: 16,
            marginBottom: 20,
            marginHorizontal: 16,
          }}>
            <Ionicons name="document-text-outline" size={20} color="#fff" style={{ marginRight: 10 }} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#fff', fontSize: 13, fontWeight: 'bold' }}>
                {t("fasting_req", language) === "ఉపవాసం అవసరం" ? "ప్రిస్క్రిప్షన్ అప్‌లోడ్ చేయబడింది" : "Prescription Uploaded"}
              </Text>
              <Text style={{ color: '#e0f2fe', fontSize: 10 }} numberOfLines={1}>
                {prescriptionUrl}
              </Text>
            </View>
            <TouchableOpacity onPress={() => setPrescriptionUrl(null)}>
              <Ionicons name="close-circle" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity 
            style={[styles.uploadBtn, uploadingPrescription && { opacity: 0.6 }]} 
            onPress={handlePickPrescription}
            disabled={uploadingPrescription}
          >
            <View style={styles.uploadLeft}>
              {uploadingPrescription ? (
                <ActivityIndicator size="small" color="#fff" style={{ marginRight: 10 }} />
              ) : (
                <Ionicons name="document-text-outline" size={20} color="#fff" style={{ marginRight: 10 }} />
              )}
              <Text style={styles.uploadText}>
                {uploadingPrescription 
                  ? (t("fasting_req", language) === "ఉపవాసం అవసరం" ? "అప్‌లోడ్ అవుతోంది..." : "Uploading...")
                  : (t("fasting_req", language) === "ఉపవాసం అవసరం" ? "ప్రిస్క్రిప్షన్ అప్‌లోడ్ చేయండి (ఐచ్ఛికం)" : "Upload Prescription (Optional)")
                }
              </Text>
            </View>
            <Ionicons name="add-circle" size={20} color="#fff" />
          </TouchableOpacity>
        )}

        {/* Collection Type (Side-by-Side Cards) */}
        <View style={styles.collectionOptions}>
          <Text style={styles.sectionTitle}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "నమూనా సేకరణ మోడ్ ఎంచుకోండి" : "Select Sample Collection Mode"}</Text>
          <View style={styles.optionsRow}>
            <TouchableOpacity 
              style={[styles.optionCard, collectionType === 'home' && styles.optionCardSelected]}
              onPress={() => setCollectionType('home')}
            >
              <View style={[styles.optionIconWrapper, collectionType === 'home' && styles.optionIconWrapperSelected]}>
                <Ionicons name="home-outline" size={22} color={collectionType === 'home' ? '#fff' : '#64748b'} />
              </View>
              <Text style={[styles.optionTitle, collectionType === 'home' && styles.optionTitleSelected]}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "ఇంటి వద్దే సేకరణ" : "Home Visit"}</Text>
              <Text style={styles.optionDesc}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "మీ చిరునామా వద్ద నమూనాలు సేకరించబడును" : "Draw samples at your home address"}</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.optionCard, collectionType === 'clinic' && styles.optionCardSelected]}
              onPress={() => setCollectionType('clinic')}
            >
              <View style={[styles.optionIconWrapper, collectionType === 'clinic' && styles.optionIconWrapperSelected]}>
                <Ionicons name="business-outline" size={22} color={collectionType === 'clinic' ? '#fff' : '#64748b'} />
              </View>
              <Text style={[styles.optionTitle, collectionType === 'clinic' && styles.optionTitleSelected]}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "క్లినిక్ సెంటర్ వద్ద" : "At Clinic Center"}</Text>
              <Text style={styles.optionDesc}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "నేరుగా మా ల్యాబ్ కేంద్రానికి వెళ్ళండి" : "Visit our lab location directly"}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Conditional Address Selection Box */}
        {collectionType === 'clinic' && (
          <View style={styles.addressSelectBox}>
            <Text style={styles.addressSelectLabel}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "క్లినికల్ బ్రాంచ్ కేంద్రాన్ని ఎంచుకోండి" : "Select Clinical Branch Center"}</Text>
            <TouchableOpacity 
              style={styles.dropdownInput}
              onPress={() => setShowBranchDropdown(!showBranchDropdown)}
              activeOpacity={0.8}
            >
              <Text style={styles.dropdownText}>
                {selectedBranch ? (selectedBranch.addressLine1 || selectedBranch.city || "Choose Center Branch") : "Choose Center Branch"}
              </Text>
              <Ionicons name={showBranchDropdown ? "chevron-up" : "chevron-down"} size={18} color="#64748b" />
            </TouchableOpacity>

            {showBranchDropdown && (
              <View style={styles.dropdownList}>
                {labLocations.length === 0 ? (
                  <View style={{ padding: 16, alignItems: 'center' }}>
                    <Text style={{ color: '#94a3b8', fontSize: 13 }}>No branches registered for this laboratory</Text>
                  </View>
                ) : (
                  labLocations.map((branch, idx) => (
                    <TouchableOpacity
                      key={branch.id || branch.labLocationId || idx}
                      style={styles.dropdownListItem}
                      onPress={() => {
                        setSelectedBranch(branch);
                        setShowBranchDropdown(false);
                      }}
                    >
                      <Ionicons name="location-outline" size={16} color="#0ea5e9" style={{ marginRight: 8 }} />
                      <Text style={styles.dropdownListItemText}>
                        {branch.addressLine1 || branch.city || `Branch ${idx + 1}`}
                      </Text>
                    </TouchableOpacity>
                  ))
                )}
              </View>
            )}

            {selectedBranch && (
              <View style={styles.selectedAddressCard}>
                <View style={styles.addressCardHeader}>
                  <Ionicons name="business" size={18} color="#0ea5e9" style={{ marginRight: 8 }} />
                  <Text style={styles.addressName}>
                    {selectedBranch.city || selectedBranch.addressLine2 || "Branch Location"}
                  </Text>
                </View>
                <Text style={styles.addressDetails}>
                  {selectedBranch.addressLine1}
                  {selectedBranch.addressLine2 ? `, ${selectedBranch.addressLine2}` : ""}
                  {selectedBranch.city ? `, ${selectedBranch.city}` : ""}
                </Text>
                {selectedBranch.mobileNumber || selectedBranch.phone ? (
                  <View style={styles.phoneRow}>
                    <Ionicons name="call-outline" size={14} color="#64748b" style={{ marginRight: 6 }} />
                    <Text style={styles.addressPhone}>
                      {selectedBranch.mobileNumber || selectedBranch.phone}
                    </Text>
                  </View>
                ) : null}
              </View>
            )}
          </View>
        )}

        {/* Coupon */}
        <View style={styles.couponSection}>
          <Text style={styles.sectionTitle}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "కూపన్ వర్తింపజేయండి" : "Apply Voucher / Coupon"}</Text>
          <View style={styles.couponRow}>
            <TextInput 
              style={styles.couponInput} 
              placeholder={t("fasting_req", language) === "ఉపవాసం అవసరం" ? "కూపన్ కోడ్ నమోదు చేయండి" : "Enter Voucher Code (e.g. SAVE20)"}
              placeholderTextColor="#94a3b8"
              value={coupon}
              onChangeText={setCoupon}
              autoCapitalize="characters"
            />
            <TouchableOpacity style={styles.applyBtn}>
              <Text style={styles.applyBtnText}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "వర్తింపజేయి" : "Apply"}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Bill Details */}
        <View style={styles.billSection}>
          <Text style={styles.billTitle}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "检测结算" : "Payment Breakdown"}</Text>
          <View style={styles.billRow}>
            <Text style={styles.billLabel}>{t("original_price", language)}</Text>
            <Text style={styles.billValue}>₹{mrp}</Text>
          </View>
          {discount > 0 && (
            <View style={styles.billRow}>
              <Text style={styles.billLabel}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "రాయితీ ఆదా చేయబడింది" : "Discount Saved"}</Text>
              <Text style={[styles.billValue, { color: '#10b981' }]}>-₹{discount}</Text>
            </View>
          )}
          <View style={styles.billRow}>
            <Text style={styles.billLabel}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "నమూనా సేకరణ రుసుము" : "Collection / Visit Charges"}</Text>
            <Text style={[styles.billValue, { color: '#10b981', fontWeight: '700' }]}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "ఉచితం" : "FREE"}</Text>
          </View>
          <View style={styles.billDivider} />
          <View style={styles.billRowTotal}>
            <Text style={styles.billTotalLabel}>{t("total", language)}</Text>
            <Text style={styles.billTotalValue}>₹{total}</Text>
          </View>
        </View>
      </ScrollView>

      {/* Bottom Bar */}
      <View style={styles.bottomBar}>
        <View style={styles.bottomLeft}>
          <View style={styles.cartIconBadge}>
            <Ionicons name="cart" size={20} color="#0ea5e9" />
          </View>
          <View style={{ marginLeft: 10 }}>
            <Text style={styles.bottomItemCount}>{cartItems.length} {t("fasting_req", language) === "ఉపవాసం అవసరం" ? "పరీక్షలు ఎంచుకోబద్ధాయి" : "Diagnostics Selected"}</Text>
            <Text style={styles.bottomTotal}>₹{total}</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.proceedBtn} onPress={handleProceed}>
          <Text style={styles.proceedText}>{t("checkout", language) === "Proceed to Checkout" ? "Proceed" : t("checkout", language)}</Text>
          <Ionicons name="arrow-forward" size={18} color="#fff" style={{ marginLeft: 4 }} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    backgroundColor: '#0ea5e9',
    paddingTop: Platform.OS === 'ios' ? 60 : 30,
    paddingBottom: 15,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#0ea5e9',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  backButton: {
    marginRight: 12,
    padding: 4,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  scrollContent: {
    paddingBottom: 110,
  },
  summaryBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#e0f2fe',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#bae6fd',
  },
  summaryText: {
    color: '#0369a1',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  summaryItems: {
    color: '#0ea5e9',
    fontSize: 12,
    fontWeight: '700',
  },
  slotCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 16,
    margin: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 6,
    elevation: 1,
  },
  slotLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  slotIconWrapper: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#f0f9ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  slotInfo: {
    flex: 1,
  },
  slotTime: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
  },
  slotAddress: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  moreSlotsBtn: {
    backgroundColor: '#f0f9ff',
    borderWidth: 1,
    borderColor: '#bae6fd',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  moreSlotsText: {
    color: '#0ea5e9',
    fontSize: 11,
    fontWeight: '700',
  },
  itemsContainer: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
  },
  emptyCartText: {
    color: '#64748b',
    fontSize: 14,
    fontWeight: '500',
  },
  itemCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.02,
    shadowRadius: 3,
    elevation: 1,
  },
  itemIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#f0f9ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  itemDetails: {
    flex: 1,
  },
  itemNameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  itemName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
    flex: 1,
    marginRight: 8,
    lineHeight: 18,
  },
  deleteBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#fef2f2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemLabName: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
    fontWeight: '500',
  },
  itemFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemPrice: {
    fontSize: 16,
    fontWeight: '800',
    color: '#10b981',
    marginRight: 6,
  },
  itemOriginalPrice: {
    fontSize: 12,
    color: '#94a3b8',
    textDecorationLine: 'line-through',
  },
  discountBadge: {
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 0.5,
    borderColor: '#a7f3d0',
  },
  discountBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#065f46',
  },
  uploadBtn: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#059669', // green accent
    marginHorizontal: 16,
    padding: 14,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#059669',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  uploadLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  uploadText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
    marginLeft: 10,
  },
  collectionOptions: {
    marginHorizontal: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  optionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  optionCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    padding: 14,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.01,
    shadowRadius: 3,
    elevation: 1,
  },
  optionCardSelected: {
    borderColor: '#0ea5e9',
    backgroundColor: '#fff',
  },
  optionIconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  optionIconWrapperSelected: {
    backgroundColor: '#0ea5e9',
  },
  optionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 4,
  },
  optionTitleSelected: {
    color: '#0ea5e9',
  },
  optionDesc: {
    fontSize: 10,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 14,
  },
  addressSelectBox: {
    marginHorizontal: 16,
    marginBottom: 16,
  },
  addressSelectLabel: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '700',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  dropdownInput: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  dropdownText: {
    fontSize: 13,
    color: '#0f172a',
    fontWeight: '600',
  },
  dropdownList: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    backgroundColor: '#fff',
    marginTop: 6,
    paddingVertical: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  dropdownListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  dropdownListItemText: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '500',
  },
  selectedAddressCard: {
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#0ea5e9',
    borderStyle: 'dashed',
    borderRadius: 16,
    padding: 16,
    marginTop: 12,
  },
  addressCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  addressName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
  },
  addressDetails: {
    fontSize: 12,
    color: '#64748b',
    lineHeight: 18,
    marginBottom: 8,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addressPhone: {
    fontSize: 12,
    color: '#0f172a',
    fontWeight: '600',
  },
  couponSection: {
    padding: 16,
  },
  couponRow: {
    flexDirection: 'row',
    marginTop: 8,
  },
  couponInput: {
    flex: 1,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    marginRight: 12,
    fontSize: 13,
    fontWeight: '600',
    color: '#0f172a',
  },
  applyBtn: {
    backgroundColor: '#f0f9ff',
    borderWidth: 1,
    borderColor: '#bae6fd',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  applyBtnText: {
    color: '#0ea5e9',
    fontWeight: '700',
    fontSize: 13,
  },
  billSection: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    margin: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.01,
    shadowRadius: 3,
    elevation: 1,
  },
  billTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 16,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  billRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  billLabel: {
    color: '#64748b',
    fontSize: 13,
    fontWeight: '500',
  },
  billValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  billDivider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginVertical: 12,
  },
  billRowTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  billTotalLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0f172a',
  },
  billTotalValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0ea5e9',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#0ea5e9',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    paddingBottom: Platform.OS === 'ios' ? 28 : 12,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    shadowColor: '#0ea5e9',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 10,
  },
  bottomLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cartIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bottomItemCount: {
    color: '#e0f2fe',
    fontSize: 10,
    fontWeight: '600',
  },
  bottomTotal: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 1,
  },
  proceedBtn: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    alignItems: 'center',
  },
  proceedText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
});
