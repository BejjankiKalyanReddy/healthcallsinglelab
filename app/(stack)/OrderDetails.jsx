import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  Linking,
  Alert,
  Modal,
  TextInput,
  BackHandler,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons, MaterialIcons, FontAwesome, MaterialCommunityIcons } from "@expo/vector-icons";
import { useLanguageStore } from "../../scripts/store";
import { t, tTest } from "../../scripts/localization";
import axios from "axios";
import Constants from "expo-constants";
import * as WebBrowser from "expo-web-browser";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import * as FileSystem from "expo-file-system";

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

export default function OrderDetails() {
  const { orderId, from } = useLocalSearchParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailsExpanded, setDetailsExpanded] = useState(true);
  const { language } = useLanguageStore();
  const [agentLocation, setAgentLocation] = useState(null);
  const [trackingProgress, setTrackingProgress] = useState(0);

  const [rescheduleVisible, setRescheduleVisible] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [rescheduleDates, setRescheduleDates] = useState([]);
  const [rescheduleSlotsByDate, setRescheduleSlotsByDate] = useState({});
  const [selectedResDate, setSelectedResDate] = useState(null);
  const [selectedResTime, setSelectedResTime] = useState(null);

  const handleBack = React.useCallback(() => {
    if (from === "mytests") {
      router.replace("/(tabs)/mytests");
    } else if (from === "home" || from === "index") {
      router.replace("/(tabs)");
    } else {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace("/(tabs)");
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

  const backendApi = Constants.expoConfig?.extra?.backendIp || "192.168.29.50:8080";
  const [labDetails, setLabDetails] = useState(null);
  const [downloadingInvoice, setDownloadingInvoice] = useState(false);

  useEffect(() => {
    const fetchLabDetails = async () => {
      if (!order?.labId) return;
      try {
        const response = await axios.get(`http://${backendApi}/api/lab/labbyid?id=${order.labId}`);
        setLabDetails(response.data);
      } catch (err) {
        console.log("Error fetching lab details for invoice:", err);
      }
    };
    fetchLabDetails();
  }, [order, backendApi]);

  const handleDownloadInvoice = async () => {
    if (!order) return;
    try {
      setDownloadingInvoice(true);
      const labName = labDetails?.labName || "Partner Laboratory";
      const labPhone = labDetails?.labContactNumber || "N/A";
      
      const itemsHtml = order.items?.map((item, idx) => `
        <tr>
          <td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">${idx + 1}</td>
          <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-weight: 600;">${item.testName}</td>
          <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; text-align: right;">₹${item.price}</td>
        </tr>
      `).join("") || "";

      let base64TemplateImage = "";
      if (labDetails?.invoiceTemplate && labDetails.invoiceTemplate.startsWith("http")) {
        try {
          const filename = labDetails.invoiceTemplate.split("/").pop() || "template.png";
          const localUri = `${FileSystem.cacheDirectory}${filename}`;
          const downloadResult = await FileSystem.downloadAsync(
            labDetails.invoiceTemplate,
            localUri
          );
          const base64Data = await FileSystem.readAsStringAsync(downloadResult.uri, {
            encoding: FileSystem.EncodingType.Base64,
          });
          const ext = filename.split(".").pop() || "png";
          const mimeType = ext === "jpg" || ext === "jpeg" ? "image/jpeg" : "image/png";
          base64TemplateImage = `data:${mimeType};base64,${base64Data}`;
        } catch (err) {
          console.log("Error converting template image to base64 via FileSystem:", err);
          base64TemplateImage = labDetails.invoiceTemplate;
        }
      }

      let html = "";
      if (labDetails?.invoiceTemplate && labDetails.invoiceTemplate.startsWith("http")) {
        html = `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <title>Invoice - #${order.orderId}</title>
            <style>
              @page {
                size: A4;
                margin: 0;
              }
              body {
                margin: 0;
                padding: 0;
                font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
                color: #1e293b;
                width: 210mm;
                height: 297mm;
                box-sizing: border-box;
                position: relative;
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
              }
              .content-wrapper {
                padding-top: 55mm; /* Space for lab header */
                padding-bottom: 45mm; /* Space for footer */
                padding-left: 20mm;
                padding-right: 20mm;
                display: flex;
                flex-direction: column;
                height: 100%;
                box-sizing: border-box;
              }
              .invoice-title {
                font-size: 20px;
                font-weight: bold;
                color: #0f172a;
                text-transform: uppercase;
                border-bottom: 2px solid #e2e8f0;
                padding-bottom: 6px;
                margin-bottom: 16px;
                text-align: center;
                letter-spacing: 1px;
              }
              .meta-grid {
                display: flex;
                justify-content: space-between;
                margin-bottom: 20px;
                gap: 15px;
              }
              .meta-col {
                flex: 1;
                background-color: rgba(248, 250, 252, 0.9);
                border: 1px solid #e2e8f0;
                border-radius: 6px;
                padding: 10px;
              }
              .meta-col h3 {
                margin: 0 0 6px 0;
                font-size: 10px;
                text-transform: uppercase;
                color: #64748b;
                letter-spacing: 0.5px;
              }
              .meta-col p {
                margin: 3px 0;
                font-size: 11px;
                color: #334155;
              }
              .items-table {
                width: 100%;
                border-collapse: collapse;
                margin-bottom: 20px;
              }
              .items-table th {
                background-color: rgba(241, 245, 249, 0.9);
                border-bottom: 2px solid #cbd5e1;
                padding: 8px 10px;
                text-align: left;
                font-size: 10px;
                text-transform: uppercase;
                color: #475569;
                font-weight: 600;
              }
              .items-table td {
                padding: 8px 10px;
                border-bottom: 1px solid #e2e8f0;
                font-size: 11px;
              }
              .totals-container {
                display: flex;
                justify-content: flex-end;
                margin-top: auto;
              }
              .totals-box {
                width: 250px;
                border-top: 2px solid #e2e8f0;
                padding-top: 10px;
              }
              .total-row {
                display: flex;
                justify-content: space-between;
                margin-bottom: 5px;
                font-size: 11px;
                color: #64748b;
              }
              .total-row.grand-total {
                font-size: 14px;
                color: #0f172a;
                font-weight: 700;
                border-top: 1px solid #e2e8f0;
                padding-top: 5px;
                margin-top: 5px;
              }
              .notice {
                margin-top: 20px;
                font-size: 9px;
                color: #94a3b8;
                text-align: center;
              }
            </style>
          </head>
          <body>
            <img src="${base64TemplateImage}" style="position: absolute; top: 0; left: 0; width: 210mm; height: 297mm; z-index: -1;" />
            <div class="content-wrapper">
              <div class="invoice-title">Diagnostic Test Invoice</div>
              
              <div class="meta-grid">
                <div class="meta-col">
                  <h3>Patient Details</h3>
                  <p><strong>Name:</strong> ${order.fullname}</p>
                  <p><strong>Mobile:</strong> ${order.mobile}</p>
                  <p><strong>Date Booked:</strong> ${formatBookingDate(order.createdAt)}</p>
                </div>
                <div class="meta-col">
                  <h3>Visit / Collection</h3>
                  <p><strong>Mode:</strong> ${order.collectionType === 'home' ? 'Home Sample Collection' : 'Clinic Walk-in Visit'}</p>
                  <p><strong>Slot:</strong> ${order.slotDate}, ${order.slotTime}</p>
                  <p><strong>Address:</strong> ${order.addressDetails || 'N/A'}</p>
                </div>
              </div>

              <table class="items-table">
                <thead>
                  <tr>
                    <th style="width: 10%;">#</th>
                    <th style="width: 75%;">Diagnostic Test / Package Name</th>
                    <th style="width: 15%; text-align: right;">Price</th>
                  </tr>
                </thead>
                <tbody>
                  ${itemsHtml}
                </tbody>
              </table>

              <div class="totals-container">
                <div class="totals-box">
                  <div class="total-row">
                    <span>Payment Mode:</span>
                    <span>${order.paymentMode}</span>
                  </div>
                  <div class="total-row">
                    <span>Payment Status:</span>
                    <span style="font-weight: bold; color: ${order.paymentStatus === 'PAID' ? '#16a34a' : '#ef4444'}">${order.paymentStatus}</span>
                  </div>
                  <div class="total-row grand-total">
                    <span>Amount Paid:</span>
                    <span>₹${order.totalAmount}</span>
                  </div>
                </div>
              </div>

              <div class="notice">
                <p>This is a computer-generated document. No signature required.</p>
                <p>For support, contact ${labName} at ${labPhone}.</p>
              </div>
            </div>
          </body>
          </html>
        `;
      } else if (labDetails?.invoiceTemplate) {
        html = labDetails.invoiceTemplate
          .replace(/\{\{orderId\}\}/g, String(order.orderId))
          .replace(/\{\{patientName\}\}/g, String(order.fullname))
          .replace(/\{\{patientMobile\}\}/g, String(order.mobile))
          .replace(/\{\{labName\}\}/g, String(labName))
          .replace(/\{\{labPhone\}\}/g, String(labPhone))
          .replace(/\{\{slotDate\}\}/g, String(order.slotDate))
          .replace(/\{\{slotTime\}\}/g, String(order.slotTime))
          .replace(/\{\{collectionType\}\}/g, String(order.collectionType === 'home' ? 'Home Sample Collection' : 'Clinic Walk-in Visit'))
          .replace(/\{\{addressDetails\}\}/g, String(order.addressDetails || 'N/A'))
          .replace(/\{\{paymentMode\}\}/g, String(order.paymentMode))
          .replace(/\{\{paymentStatus\}\}/g, String(order.paymentStatus))
          .replace(/\{\{totalAmount\}\}/g, String(order.totalAmount))
          .replace(/\{\{bookingDate\}\}/g, String(formatBookingDate(order.createdAt)))
          .replace(/\{\{itemsTable\}\}/g, itemsHtml);
      } else {
        html = `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <title>Invoice - #${order.orderId}</title>
            <style>
              body {
                font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
                color: #333;
                padding: 40px;
                line-height: 1.5;
              }
              .invoice-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                border-bottom: 3px solid #0ea5e9;
                padding-bottom: 20px;
                margin-bottom: 30px;
              }
              .logo-section h1 {
                margin: 0;
                font-size: 26px;
                color: #0ea5e9;
                font-weight: 700;
              }
              .logo-section p {
                margin: 4px 0 0 0;
                font-size: 13px;
                color: #64748b;
              }
              .invoice-details {
                text-align: right;
              }
              .invoice-details h2 {
                margin: 0;
                font-size: 22px;
                color: #1e293b;
              }
              .invoice-details p {
                margin: 4px 0 0 0;
                font-size: 13px;
                color: #64748b;
              }
              .info-grid {
                display: flex;
                justify-content: space-between;
                margin-bottom: 30px;
                gap: 20px;
              }
              .info-col {
                flex: 1;
                background-color: #f8fafc;
                border: 1px solid #e2e8f0;
                border-radius: 8px;
                padding: 15px;
              }
              .info-col h3 {
                margin: 0 0 10px 0;
                font-size: 12px;
                text-transform: uppercase;
                letter-spacing: 0.5px;
                color: #64748b;
              }
              .info-col p {
                margin: 4px 1px;
                font-size: 13px;
                color: #334155;
              }
              .items-table {
                width: 100%;
                border-collapse: collapse;
                margin-bottom: 30px;
              }
              .items-table th {
                background-color: #f1f5f9;
                border-bottom: 2px solid #cbd5e1;
                padding: 12px 10px;
                text-align: left;
                font-size: 12px;
                text-transform: uppercase;
                color: #475569;
                font-weight: 600;
              }
              .totals-section {
                display: flex;
                justify-content: flex-end;
              }
              .totals-box {
                width: 300px;
                border-top: 2px solid #e2e8f0;
                padding-top: 15px;
              }
              .total-row {
                display: flex;
                justify-content: space-between;
                margin-bottom: 8px;
                font-size: 13px;
                color: #64748b;
              }
              .total-row.grand-total {
                font-size: 18px;
                color: #0f172a;
                font-weight: 700;
                border-top: 1px solid #e2e8f0;
                padding-top: 8px;
                margin-top: 8px;
              }
              .footer {
                margin-top: 60px;
                text-align: center;
                border-top: 1px solid #e2e8f0;
                padding-top: 20px;
                font-size: 12px;
                color: #94a3b8;
              }
            </style>
          </head>
          <body>
            <div class="invoice-header">
              <div class="logo-section">
                <h1>${labName}</h1>
                <p>Partner Contact: ${labPhone}</p>
              </div>
              <div class="invoice-details">
                <h2>INVOICE</h2>
                <p>Invoice ID: HC-${order.orderId}</p>
                <p>Booked Date: ${formatBookingDate(order.createdAt)}</p>
              </div>
            </div>

            <div class="info-grid">
              <div class="info-col">
                <h3>Patient / Recipient</h3>
                <p><strong>Name:</strong> ${order.fullname}</p>
                <p><strong>Mobile:</strong> ${order.mobile}</p>
              </div>
              <div class="info-col">
                <h3>Collection Details</h3>
                <p><strong>Mode:</strong> ${order.collectionType === 'home' ? 'Home Sample Collection' : 'Clinic Walk-in Visit'}</p>
                <p><strong>Time Slot:</strong> ${order.slotDate}, ${order.slotTime}</p>
                <p><strong>Address:</strong> ${order.addressDetails}</p>
              </div>
            </div>

            <table class="items-table">
              <thead>
                <tr>
                  <th style="width: 10%;">#</th>
                  <th style="width: 70%;">Diagnostic Test / Package</th>
                  <th style="width: 20%; text-align: right;">Price</th>
                </tr>
              </thead>
              <tbody>
                ${itemsHtml}
              </tbody>
            </table>

            <div class="totals-section">
              <div class="totals-box">
                <div class="total-row">
                  <span>Payment Mode</span>
                  <span>${order.paymentMode}</span>
                </div>
                <div class="total-row">
                  <span>Payment Status</span>
                  <span style="font-weight: bold; color: ${order.paymentStatus === 'PAID' ? '#16a34a' : '#ef4444'}">${order.paymentStatus}</span>
                </div>
                <div class="total-row grand-total">
                  <span>Amount Paid</span>
                  <span>₹${order.totalAmount}</span>
                </div>
              </div>
            </div>

            <div class="footer">
              <p>This is a computer-generated document. No signature required.</p>
              <p>For questions or support regarding this invoice, contact ${labName} at ${labPhone}.</p>
            </div>
          </body>
          </html>
        `;
      }

      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri, { UTM_MEDIUM: "invoice" });
    } catch (err) {
      console.log("Error generating PDF:", err);
      Alert.alert("Invoice Error", "Could not generate invoice PDF file.");
    } finally {
      setDownloadingInvoice(false);
    }
  };

  const fetchOrderDetails = async () => {
    if (!orderId) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const response = await axios.get(`http://${backendApi}/api/orders/${orderId}`);
      setOrder(response.data);
    } catch (err) {
      console.log("Error fetching order details:", err);
      Alert.alert("Error", "Could not fetch booking details.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrderDetails();
  }, [orderId, backendApi]);

  useEffect(() => {
    let intervalId = null;
    const isEnRouteStatus = order?.orderStatus?.toLowerCase() === "en-route";
    if (isEnRouteStatus && order?.agentPhone) {
      const fetchAgentLocation = async () => {
        try {
          const res = await axios.get(`http://${backendApi}/api/agents/byphone/${order.agentPhone}`);
          if (res.status === 200 && res.data) {
            const lat = res.data.latitude;
            const lng = res.data.longitude;
            if (lat !== null && lng !== null) {
              setAgentLocation({ latitude: lat, longitude: lng });
              const startLat = 17.385044;
              const startLng = 78.486671;
              const endLat = 17.406233;
              const endLng = 78.448255;
              const totalDist = Math.sqrt(Math.pow(endLat - startLat, 2) + Math.pow(endLng - startLng, 2));
              const currentDist = Math.sqrt(Math.pow(lat - startLat, 2) + Math.pow(lng - startLng, 2));
              const computedRatio = totalDist > 0 ? Math.min(1.0, currentDist / totalDist) : 0;
              setTrackingProgress(computedRatio);
            }
          }
        } catch (e) {
          console.log("Error polling agent location:", e.message);
        }
      };

      fetchAgentLocation();
      intervalId = setInterval(fetchAgentLocation, 6000);
    }
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [order, backendApi]);

  const fetchAvailableSlots = async () => {
    if (!order?.labId) return;
    try {
      setLoadingSlots(true);
      const slotUrl = `http://${backendApi}/api/timeslots/customer/lab/${order.labId}/available`;
      const response = await axios.get(slotUrl);
      const slots = response.data || [];

      const getLocalDateString = () => {
        const d = new Date();
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
      };
      const todayStr = getLocalDateString();

      const activeSlots = slots.filter(slot => slot.slotDate >= todayStr);

      let finalSlots = activeSlots;
      if (!finalSlots || finalSlots.length === 0) {
        finalSlots = [];
        const today = new Date();
        const times = [
          { start: '09:00:00', end: '11:00:00' },
          { start: '11:00:00', end: '13:00:00' },
          { start: '14:00:00', end: '16:00:00' },
          { start: '16:00:00', end: '18:00:00' }
        ];

        for (let i = 0; i < 7; i++) {
          const date = new Date();
          date.setDate(today.getDate() + i);
          const yr = date.getFullYear();
          const mo = String(date.getMonth() + 1).padStart(2, '0');
          const dy = String(date.getDate()).padStart(2, '0');
          const dateStr = `${yr}-${mo}-${dy}`;

          times.forEach((t, idx) => {
            finalSlots.push({
              slotId: 2000 + i * 10 + idx,
              labId: order.labId,
              slotDate: dateStr,
              startTime: t.start,
              endTime: t.end,
              available: true
            });
          });
        }
      }

      const grouped = {};
      finalSlots.forEach(slot => {
        const dStr = slot.slotDate;
        if (!grouped[dStr]) grouped[dStr] = [];
        grouped[dStr].push(slot);
      });

      const sortedDates = Object.keys(grouped).sort();

      const formattedDates = sortedDates.map(dateStr => {
        const parsedDate = new Date(dateStr);
        const days = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
        const dayName = days[parsedDate.getDay()];

        const today = new Date();
        const tomorrow = new Date();
        tomorrow.setDate(today.getDate() + 1);

        const getLocalDateString = (d) => {
          const year = d.getFullYear();
          const month = String(d.getMonth() + 1).padStart(2, '0');
          const day = String(d.getDate()).padStart(2, '0');
          return `${year}-${month}-${day}`;
        };
        const todayStr = getLocalDateString(today);
        const tomorrowStr = getLocalDateString(tomorrow);

        let dateLabel = dateStr;
        if (dateStr === todayStr) {
          dateLabel = 'Today';
        } else if (dateStr === tomorrowStr) {
          dateLabel = 'Tomorrow';
        } else {
          const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
          dateLabel = `${parsedDate.getDate()} ${months[parsedDate.getMonth()]}`;
        }

        return {
          id: dateStr,
          day: dayName,
          date: dateLabel,
          rawDateStr: dateStr
        };
      });

      const formattedTimeSlots = {};
      const formatTime = (timeStr) => {
        if (!timeStr) return '';
        const [hoursStr, minutesStr] = timeStr.split(':');
        const hours = parseInt(hoursStr, 10);
        const minutes = parseInt(minutesStr, 10);
        const ampm = hours >= 12 ? 'PM' : 'AM';
        const formattedHours = hours % 12 || 12;
        const formattedMinutes = minutes > 0 ? `:${minutes.toString().padStart(2, '0')}` : '';
        return `${formattedHours}${formattedMinutes} ${ampm}`;
      };

      sortedDates.forEach(dStr => {
        const daySlots = grouped[dStr].sort((a, b) => a.startTime.localeCompare(b.startTime));
        formattedTimeSlots[dStr] = daySlots.map(slot => {
          const range = `${formatTime(slot.startTime)} - ${formatTime(slot.endTime)}`;
          return {
            id: String(slot.slotId),
            time: range,
            rawSlot: slot
          };
        });
      });

      setRescheduleDates(formattedDates);
      setRescheduleSlotsByDate(formattedTimeSlots);

      if (formattedDates.length > 0) {
        const initialDate = formattedDates[0];
        setSelectedResDate(initialDate);
        const initialTimes = formattedTimeSlots[initialDate.rawDateStr];
        if (initialTimes && initialTimes.length > 0) {
          setSelectedResTime(initialTimes[0]);
        }
      }
    } catch (e) {
      console.log("Error loading reschedule slots:", e);
      Alert.alert("Error", "Could not load available timeslots.");
    } finally {
      setLoadingSlots(false);
    }
  };

  useEffect(() => {
    if (rescheduleVisible) {
      fetchAvailableSlots();
    }
  }, [rescheduleVisible]);

  const handleConfirmReschedule = async () => {
    if (!selectedResDate || !selectedResTime) {
      Alert.alert("Selection Required", "Please select a date and timeslot.");
      return;
    }
    try {
      setLoading(true);
      const url = `http://${backendApi}/api/orders/reschedule?orderId=${orderId}&slotDate=${selectedResDate.rawDateStr}&slotTime=${selectedResTime.time}&slotId=${selectedResTime.rawSlot.slotId}`;
      const response = await axios.put(url);
      if (response.status === 200) {
        Alert.alert("Success", "Your appointment has been rescheduled successfully.");
        setRescheduleVisible(false);
        fetchOrderDetails();
      }
    } catch (err) {
      console.log("Error rescheduling booking:", err);
      Alert.alert("Error", "Failed to reschedule your booking. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleCancelBooking = () => {
    Alert.alert(
      "Cancel Booking?",
      "Are you sure you want to cancel this diagnostic test appointment?",
      [
        { text: "No", style: "cancel" },
        {
          text: "Yes, Cancel",
          style: "destructive",
          onPress: async () => {
            try {
              setLoading(true);
              const response = await axios.put(
                `http://${backendApi}/api/orders/update-status?orderId=${orderId}&status=CANCELLED`
              );
              if (response.status === 200) {
                Alert.alert("Success", "Your booking has been cancelled successfully.");
                fetchOrderDetails();
              }
            } catch (err) {
              console.log("Error cancelling booking:", err);
              Alert.alert("Error", "Failed to cancel your booking. Please try again.");
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };


  const handleDownloadReport = async () => {
    if (!orderId) return;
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

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0ea5e9" />
        <Text style={styles.loadingText}>Fetching order details...</Text>
      </View>
    );
  }

  if (!order) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={60} color="#ef4444" />
        <Text style={styles.errorTitle}>Order Not Found</Text>
        <Text style={styles.errorDesc}>The requested checkup booking could not be loaded.</Text>
        <TouchableOpacity style={styles.backButtonLarge} onPress={handleBack}>
          <Text style={styles.backButtonLargeText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Parse state steps
  const statusLower = order.orderStatus?.toLowerCase() || "";
  const isBooked = statusLower === "booked" || statusLower === "pending" || statusLower === "en-route" || statusLower === "arrived";
  const isArrived = statusLower === "arrived";
  const isCollected = statusLower === "sample collected" || statusLower === "collected";
  const isReady = statusLower === "reports ready" || statusLower === "completed";
  const isCancelled = statusLower === "cancelled";
  const isPreCollection = statusLower === "pending" || statusLower === "booked";

  const handleSupportCall = () => {
    const contact = labDetails?.labContactNumber || "+91 98765 43210";
    const cleanNum = contact.replace(/[^0-9]/g, "");
    Linking.openURL(`tel:${cleanNum}`).catch(() => Alert.alert("Error", "Call is not supported on this device."));
  };

  const handleSupportWhatsApp = () => {
    const contact = labDetails?.labContactNumber || "+91 98765 43210";
    const labNameStr = labDetails?.labName || "Associated Diagnostics Lab";
    const cleanNum = contact.replace(/[^0-9]/g, "");
    const formattedNum = cleanNum.startsWith("91") ? cleanNum : "91" + cleanNum;
    Linking.openURL(`https://wa.me/${formattedNum}?text=Hello%20${encodeURIComponent(labNameStr)},%20I%20need%20help%20with%20my%20booking%20(ID:%20${order?.orderId}).`).catch(() => {
      Alert.alert("Error", "WhatsApp is not installed.");
    });
  };

  // Determine active step index: 1-based index
  let activeStep = 1;
  if (isBooked) activeStep = 2; // Agent assigned & Confirmed
  if (isCollected) activeStep = 4; // Samples under lab analysis
  if (isReady) activeStep = 5; // Completed

  const timelineSteps = [
    {
      title: "Booking Confirmed",
      desc: "Your test request has been verified and registered.",
      icon: "check-circle",
      completed: true,
    },
    {
      title: "Technician Dispatched",
      desc: order.agentName ? `${order.agentName} is assigned to collect your samples.` : "A collection agent will be dispatched soon.",
      icon: "truck-delivery",
      completed: activeStep >= 2,
    },
    {
      title: "Samples Collected",
      desc: "Your biological samples have been successfully gathered.",
      icon: "clipboard-pulse",
      completed: activeStep >= 3 || isCollected || isReady,
    },
    {
      title: "Lab Processing",
      desc: "Your samples are undergoing clinical analysis at the lab.",
      icon: "microscope",
      completed: activeStep >= 4 || isCollected || isReady,
    },
    {
      title: "Reports Ready",
      desc: "Your diagnostic results have been completed and uploaded.",
      icon: "file-document-check",
      completed: activeStep >= 5 || isReady,
    },
  ];

  return (
    <View style={styles.container}>
      {/* Custom Premium Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleBack}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>{t("order_details", language) === "Appointment Details" ? "Tracking Details" : t("order_details", language)}</Text>
          <Text style={styles.headerSubtitle}>{t("order_id", language)}: #{order.orderId}</Text>
        </View>
        <TouchableOpacity style={styles.refreshButton} onPress={fetchOrderDetails}>
          <Ionicons name="refresh" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        {/* Quick Summary Banner */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <View>
              <Text style={styles.summaryLabel}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "షెడ్యూల్డ్ సమయ స్లాట్" : "Scheduled Time Slot"}</Text>
              <Text style={styles.summaryValue}>{order.slotDate}</Text>
              <Text style={styles.summarySubvalue}>{order.slotTime}</Text>
            </View>
            <View style={styles.statusBadgeContainer}>
              {isBooked && (
                <View style={[styles.badge, isArrived ? styles.badgeArrived : styles.badgeBooked]}>
                  <Text style={[styles.badgeText, isArrived ? styles.badgeTextArrived : styles.badgeTextBooked]}>
                    {isArrived ? (t("fasting_req", language) === "ఉపవాసం అవసరం" ? "చేరుకున్నారు" : "Arrived") : statusLower === "en-route" ? (t("fasting_req", language) === "ఉపవాసం అవసరం" ? "దారిలో ఉన్నారు" : "En Route") : t("booked", language)}
                  </Text>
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
              {isCancelled && (
                <View style={[styles.badge, styles.badgeCancelled]}>
                  <Text style={[styles.badgeText, styles.badgeTextCancelled]}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "రద్దు చేయబడింది" : "Cancelled"}</Text>
                </View>
              )}
            </View>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.bookingTimeRow}>
            <Ionicons name="time-outline" size={16} color="#64748b" style={{ marginRight: 6 }} />
            <Text style={styles.bookingTimeLabel}>{t("booked_on", language)}: </Text>
            <Text style={styles.bookingTimeValue}>{formatBookingDate(order.createdAt)}</Text>
          </View>
        </View>

        {/* Manage Actions Card */}
        {isPreCollection && (
          <View style={styles.actionsCard}>
            <Text style={styles.actionsCardTitle}>{t("manage_appointment", language)}</Text>
            <Text style={styles.actionsCardDesc}>
              {t("manage_desc", language)}
            </Text>
            <View style={styles.actionsButtonRow}>
              <TouchableOpacity style={styles.cancelBtn} onPress={handleCancelBooking}>
                <Ionicons name="close-circle-outline" size={18} color="#ef4444" style={{ marginRight: 6 }} />
                <Text style={styles.cancelBtnText}>{t("cancel_booking", language)}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.rescheduleBtn} onPress={() => setRescheduleVisible(true)}>
                <Ionicons name="calendar-outline" size={18} color="#fff" style={{ marginRight: 6 }} />
                <Text style={styles.rescheduleBtnText}>{t("reschedule_slot", language)}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Support Section */}
        <View style={styles.supportCard}>
          <Text style={styles.supportText}>Need help with booking?</Text>
          <View style={styles.supportButtons}>
            <TouchableOpacity style={styles.supportIconBtn} onPress={handleSupportCall}>
              <Ionicons name="call" size={16} color="#0ea5e9" />
            </TouchableOpacity>
            <TouchableOpacity style={[styles.supportIconBtn, { borderColor: '#22c55e' }]} onPress={handleSupportWhatsApp}>
              <FontAwesome name="whatsapp" size={18} color="#22c55e" />
            </TouchableOpacity>
          </View>
        </View>

        {isArrived && (
          <View style={styles.arrivedBannerCard}>
            <Ionicons name="location-sharp" size={24} color="#0f766e" style={{ marginRight: 12 }} />
            <View style={{ flex: 1 }}>
              <Text style={styles.arrivedBannerTitle}>{t("agent_arrived", language)}</Text>
              <Text style={styles.arrivedBannerText}>
                {t("agent_arrived_desc", language)}
              </Text>
            </View>
          </View>
        )}

        {/* Lab Assistant Profile Card */}
        <View style={styles.agentCard}>
          {order.agentName ? (
            <View style={styles.agentHeader}>
              <View style={styles.agentAvatarContainer}>
                <Text style={styles.agentAvatarText}>
                  {order.agentName.split(" ").map(n => n[0]).join("")}
                </Text>
              </View>
              <View style={styles.agentInfo}>
                <Text style={styles.agentRole}>Assigned Collection Agent</Text>
                <Text style={styles.agentNameText}>{order.agentName}</Text>
                <Text style={styles.agentStatusText}>
                  {isReady ? "Checkup Completed" : isCollected ? "Samples Delivered" : isArrived ? "Arrived at your location" : "En Route"}
                </Text>
              </View>
              {order.agentPhone && (
                <TouchableOpacity
                  style={styles.callButton}
                  onPress={() => Linking.openURL(`tel:${order.agentPhone}`)}
                >
                  <Ionicons name="call" size={20} color="#0ea5e9" />
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <View style={styles.agentHeader}>
              <View style={styles.agentAvatarContainer}>
                <Ionicons name="person-outline" size={24} color="#0ea5e9" />
              </View>
              <View style={styles.agentInfo}>
                <Text style={styles.agentRole}>Assigned Collection Agent</Text>
                <Text style={styles.agentNameText}>Assignment Pending</Text>
                <Text style={styles.agentStatusText}>An agent will be assigned shortly</Text>
              </View>
            </View>
          )}

          <View style={styles.agentFooter}>
            <View style={styles.securityPinBox}>
              <MaterialCommunityIcons name="shield-key" size={20} color="#0ea5e9" style={{ marginRight: 8 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.securityPinLabel}>Safety Verification PIN</Text>
                <Text style={styles.securityPinCode}>
                  {isCancelled
                    ? "N/A (Cancelled)"
                    : (order.otpCode === "VERIFIED" || order.otp_code === "VERIFIED")
                    ? "Verified (Security Passed)"
                    : (order.otpCode || order.otp_code || "N/A")}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Live Route Tracking Card */}
        {(statusLower === "en-route" || statusLower === "arrived") && (
          <View style={styles.mapCard}>
            <Text style={styles.mapCardTitle}>Phlebotomist Live Dispatch Tracking</Text>
            <View style={styles.mapCanvas}>
              {/* Grid Map Canvas Lines */}
              <View style={styles.mapGridLineH1} />
              <View style={styles.mapGridLineH2} />
              <View style={styles.mapGridLineV1} />
              <View style={styles.mapGridLineV2} />

              {/* Lab Pin */}
              <View style={[styles.mapMarker, { left: '15%', top: '20%' }]}>
                <Ionicons name="business" size={18} color="#0ea5e9" />
                <Text style={styles.markerText}>Lab</Text>
              </View>

              {/* Patient Home Pin */}
              <View style={[styles.mapMarker, { left: '70%', top: '65%' }]}>
                <Ionicons name="home" size={18} color="#ef4444" />
                <Text style={styles.markerText}>Home</Text>
              </View>

              {/* Agent Tracking Dot */}
              <View style={[styles.mapMarker, { 
                left: `${15 + (isArrived ? 1.0 : trackingProgress) * (70 - 15)}%`, 
                top: `${20 + (isArrived ? 1.0 : trackingProgress) * (65 - 20)}%` 
              }]}>
                <Ionicons name="navigate" size={18} color="#10b981" style={{ transform: [{ rotate: '45deg' }] }} />
                <Text style={styles.markerText}>{order.agentName || "Agent"}</Text>
              </View>

              {/* Navigation ETA Banner */}
              <View style={styles.etaBanner}>
                <Text style={styles.etaText}>
                  {isArrived || trackingProgress >= 1.0 
                    ? '📍 Agent has arrived at your location' 
                    : `📍 En-Route • ETA: ${Math.ceil(12 * (1 - trackingProgress))} Mins (${(4.2 * (1 - trackingProgress)).toFixed(1)} km)`}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Visual Progress Timeline */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "బుకింగ్ టైమ్‌లైన్" : "Booking Timeline"}</Text>
          <View style={styles.timelineContainer}>
            {timelineSteps.map((step, idx) => {
              const isLast = idx === timelineSteps.length - 1;
              const stepActive = step.completed;

              return (
                <View key={idx} style={styles.timelineRow}>
                  {/* Left Column: Icon and Line */}
                  <View style={styles.timelineLeftColumn}>
                    <View
                      style={[
                        styles.timelineNodeCircle,
                        stepActive ? styles.nodeActive : styles.nodeInactive,
                      ]}
                    >
                      <MaterialCommunityIcons
                        name={step.icon}
                        size={18}
                        color={stepActive ? "#fff" : "#94a3b8"}
                      />
                    </View>
                    {!isLast && (
                      <View
                        style={[
                          styles.timelineVerticalLine,
                          stepActive && timelineSteps[idx + 1].completed
                            ? styles.lineActive
                            : styles.lineInactive,
                        ]}
                      />
                    )}
                  </View>

                  {/* Right Column: Title and Details */}
                  <View style={styles.timelineRightColumn}>
                    <Text
                      style={[
                        styles.timelineStepTitle,
                        stepActive ? styles.textActive : styles.textInactive,
                      ]}
                    >
                      {step.title}
                    </Text>
                    <Text style={styles.timelineStepDesc}>{step.desc}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        {/* Accordion / Booking Breakdown Details */}
        <View style={styles.sectionCard}>
          <TouchableOpacity
            style={styles.accordionHeader}
            onPress={() => setDetailsExpanded(!detailsExpanded)}
            activeOpacity={0.7}
          >
            <Text style={styles.sectionTitle}>{t("test_details", language) === "పరీక్ష వివరాలు" ? "చెకప్ వివరాలు" : "Checkup Details"}</Text>
            <Ionicons
              name={detailsExpanded ? "chevron-up" : "chevron-down"}
              size={20}
              color="#475569"
            />
          </TouchableOpacity>

          {detailsExpanded && (
            <View style={styles.accordionContent}>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>{t("selected_patient", language) === "Selected Patient" ? "Patient Name" : t("selected_patient", language)}</Text>
                <Text style={styles.detailValue}>{order.fullname}</Text>
              </View>

              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>{t("mobile_number", language)}</Text>
                <Text style={styles.detailValue}>{order.mobile}</Text>
              </View>

              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "సేకరణ మోడ్" : "Collection Mode"}</Text>
                <Text style={styles.detailValue}>
                  {order.collectionType === "home" ? (t("fasting_req", language) === "ఉపవాసం అవసరం" ? "ఇంటి వద్దే సేకరణ" : "Home Pickup") : (t("fasting_req", language) === "ఉపవాసం అవసరం" ? "క్లినిక్ వద్ద సేకరణ" : "Clinic Collection")}
                </Text>
              </View>

              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>{t("address_name", language)}</Text>
                <Text style={styles.detailValue}>{order.addressDetails}</Text>
              </View>

              <View style={styles.divider} />

              <Text style={styles.testsBreakdownTitle}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "ఎంచుకున్న పరీక్షలు" : "Selected Diagnostics"}</Text>
              {order.items?.map((item, idx) => (
                <View key={item.itemId || idx} style={styles.testItemPriceRow}>
                  <Text style={styles.testBreakdownName}>{tTest(item.testName, language)}</Text>
                  <Text style={styles.testBreakdownPrice}>₹{item.price}</Text>
                </View>
              ))}

              <View style={styles.divider} />

              <View style={styles.priceSummaryRow}>
                <Text style={styles.totalPriceLabel}>{t("total", language) === "Total" ? "Total Paid" : t("total", language)}</Text>
                <Text style={styles.totalPriceValue}>₹{order.totalAmount}</Text>
              </View>
              <Text style={styles.paymentMethodText}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "చెల్లింపు పద్ధతి" : "Payment Method"}: {order.paymentMode} ({order.paymentStatus})</Text>

              <TouchableOpacity
                style={styles.downloadInvoiceBtn}
                onPress={handleDownloadInvoice}
                disabled={downloadingInvoice}
              >
                {downloadingInvoice ? (
                  <ActivityIndicator size="small" color="#0ea5e9" style={{ marginRight: 8 }} />
                ) : (
                  <Ionicons name="document-text" size={18} color="#0ea5e9" style={{ marginRight: 8 }} />
                )}
                <Text style={styles.downloadInvoiceBtnText}>
                  {downloadingInvoice ? (t("fasting_req", language) === "ఉపవాసం అవసరం" ? "పిడిఎఫ్ సృష్టిస్తోంది..." : "Generating PDF...") : t("download_bill", language)}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>


      {/* Floating Reports Ready Download Trigger */}
      {isReady && (
        <View style={styles.footerActionButtonContainer}>
          <TouchableOpacity style={styles.primaryActionButton} onPress={handleDownloadReport}>
            <FontAwesome name="file-pdf-o" size={18} color="#fff" style={{ marginRight: 10 }} />
            <Text style={styles.primaryActionButtonText}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "రోగనిర్ధారణ నివేదికను చూడండి" : "View Diagnostic Report"}</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Reschedule Bottom-Sheet Modal */}
      <Modal
        visible={rescheduleVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setRescheduleVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.rescheduleModalContent}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Reschedule Appointment</Text>
              <TouchableOpacity onPress={() => setRescheduleVisible(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            {loadingSlots ? (
              <View style={styles.modalLoadingContainer}>
                <ActivityIndicator size="large" color="#0ea5e9" />
                <Text style={styles.modalLoadingText}>Loading available slots...</Text>
              </View>
            ) : rescheduleDates.length === 0 ? (
              <View style={styles.modalErrorContainer}>
                <Ionicons name="calendar-outline" size={48} color="#ef4444" />
                <Text style={styles.modalErrorText}>No available slots found for this lab.</Text>
              </View>
            ) : (
              <View style={{ flex: 1 }}>
                <Text style={styles.modalSectionLabel}>Select Date</Text>
                
                {/* Horizontal Date Tabs */}
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.dateTabsContainer}
                  style={{ flexGrow: 0, marginBottom: 12 }}
                >
                  {rescheduleDates.map((d) => {
                    const isSelected = selectedResDate?.id === d.id;
                    return (
                      <TouchableOpacity
                        key={d.id}
                        style={[
                          styles.dateTab,
                          isSelected && styles.dateTabActive
                        ]}
                        onPress={() => {
                          setSelectedResDate(d);
                          const times = rescheduleSlotsByDate[d.rawDateStr] || [];
                          if (times.length > 0) {
                            setSelectedResTime(times[0]);
                          } else {
                            setSelectedResTime(null);
                          }
                        }}
                      >
                        <Text style={[styles.dateTabDay, isSelected && styles.dateTabDayActive]}>
                          {d.day}
                        </Text>
                        <Text style={[styles.dateTabDate, isSelected && styles.dateTabDateActive]}>
                          {d.date}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                <Text style={styles.modalSectionLabel}>Select Time Slot</Text>

                {/* Vertical Time Slots List */}
                <ScrollView style={styles.timeSlotsList} contentContainerStyle={{ paddingBottom: 16 }}>
                  {selectedResDate &&
                    (rescheduleSlotsByDate[selectedResDate.rawDateStr] || []).map((t) => {
                      const isSelected = selectedResTime?.id === t.id;
                      return (
                        <TouchableOpacity
                          key={t.id}
                          style={[
                            styles.timeSlotRow,
                            isSelected && styles.timeSlotRowActive
                          ]}
                          onPress={() => setSelectedResTime(t)}
                        >
                          <Ionicons
                            name={isSelected ? "radio-button-on" : "radio-button-off"}
                            size={20}
                            color={isSelected ? "#0ea5e9" : "#cbd5e1"}
                            style={{ marginRight: 12 }}
                          />
                          <Text style={[styles.timeSlotText, isSelected && styles.timeSlotTextActive]}>
                            {t.time}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  {selectedResDate && (!rescheduleSlotsByDate[selectedResDate.rawDateStr] || rescheduleSlotsByDate[selectedResDate.rawDateStr].length === 0) && (
                    <Text style={styles.noSlotsText}>No slots available for this date.</Text>
                  )}
                </ScrollView>

                {/* Confirm Buttons */}
                <TouchableOpacity
                  style={styles.modalPrimaryBtn}
                  onPress={handleConfirmReschedule}
                >
                  <Text style={styles.modalPrimaryBtnText}>Confirm Reschedule</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f8fafc",
  },
  loadingText: {
    marginTop: 12,
    color: "#64748b",
    fontSize: 15,
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 32,
    backgroundColor: "#f8fafc",
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#ef4444",
    marginTop: 16,
  },
  errorDesc: {
    fontSize: 14,
    color: "#64748b",
    textAlign: "center",
    marginTop: 8,
    marginBottom: 24,
  },
  backButtonLarge: {
    backgroundColor: "#0ea5e9",
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderRadius: 8,
  },
  backButtonLargeText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 15,
  },
  header: {
    backgroundColor: "#0ea5e9",
    paddingTop: Platform.OS === "ios" ? 50 : 20,
    paddingBottom: 15,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
  },
  backButton: {
    padding: 6,
    marginRight: 10,
  },
  headerTitleContainer: {
    flex: 1,
  },
  headerTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "600",
  },
  headerSubtitle: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 12,
  },
  refreshButton: {
    padding: 6,
  },
  scrollContainer: {
    padding: 16,
    paddingBottom: 100,
  },
  summaryCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginBottom: 16,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  summaryLabel: {
    color: "#64748b",
    fontSize: 12,
    fontWeight: "500",
    marginBottom: 4,
  },
  summaryValue: {
    color: "#1e293b",
    fontSize: 18,
    fontWeight: "700",
  },
  summarySubvalue: {
    color: "#475569",
    fontSize: 14,
    fontWeight: "500",
    marginTop: 2,
  },
  statusBadgeContainer: {
    alignSelf: "center",
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    alignItems: "center",
  },
  badgeBooked: {
    backgroundColor: "#f0f9ff",
    borderWidth: 1,
    borderColor: "#bae6fd",
  },
  badgeCollected: {
    backgroundColor: "#fff7ed",
    borderWidth: 1,
    borderColor: "#ffedd5",
  },
  badgeReady: {
    backgroundColor: "#f0fdf4",
    borderWidth: 1,
    borderColor: "#bbf7d0",
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "600",
  },
  badgeTextBooked: {
    color: "#0284c7",
  },
  badgeTextCollected: {
    color: "#ea580c",
  },
  badgeTextReady: {
    color: "#16a34a",
  },
  agentCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginBottom: 16,
  },
  agentHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  agentAvatarContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#e0f2fe",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  agentAvatarText: {
    fontSize: 16,
    color: "#0369a1",
    fontWeight: "700",
  },
  agentInfo: {
    flex: 1,
  },
  agentRole: {
    fontSize: 11,
    color: "#64748b",
    fontWeight: "600",
    textTransform: "uppercase",
  },
  agentNameText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1e293b",
    marginTop: 1,
  },
  agentStatusText: {
    fontSize: 12,
    color: "#0ea5e9",
    fontWeight: "500",
    marginTop: 1,
  },
  callButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#f0f9ff",
    justifyContent: "center",
    alignItems: "center",
  },
  agentFooter: {
    marginTop: 14,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    paddingTop: 12,
  },
  securityPinBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f0f9ff",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  securityPinLabel: {
    fontSize: 11,
    color: "#64748b",
    fontWeight: "500",
  },
  securityPinCode: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0369a1",
    marginTop: 1,
  },
  sectionCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1e293b",
  },
  timelineContainer: {
    marginTop: 20,
    paddingHorizontal: 4,
  },
  timelineRow: {
    flexDirection: "row",
    minHeight: 68,
  },
  timelineLeftColumn: {
    alignItems: "center",
    marginRight: 16,
    width: 24,
  },
  timelineNodeCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 2,
  },
  nodeActive: {
    backgroundColor: "#10b981",
    shadowColor: "#10b981",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 3,
  },
  nodeInactive: {
    backgroundColor: "#f1f5f9",
    borderWidth: 1,
    borderColor: "#cbd5e1",
  },
  timelineVerticalLine: {
    width: 2,
    position: "absolute",
    top: 28,
    bottom: -10,
    zIndex: 1,
  },
  lineActive: {
    backgroundColor: "#10b981",
  },
  lineInactive: {
    backgroundColor: "#e2e8f0",
  },
  timelineRightColumn: {
    flex: 1,
    paddingTop: 3,
    paddingBottom: 16,
  },
  timelineStepTitle: {
    fontSize: 14,
    fontWeight: "700",
  },
  textActive: {
    color: "#1e293b",
  },
  textInactive: {
    color: "#64748b",
  },
  timelineStepDesc: {
    fontSize: 12,
    color: "#64748b",
    marginTop: 3,
    lineHeight: 16,
  },
  accordionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  accordionContent: {
    marginTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    paddingTop: 16,
  },
  detailItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  detailLabel: {
    fontSize: 13,
    color: "#64748b",
    fontWeight: "500",
  },
  detailValue: {
    fontSize: 13,
    color: "#334155",
    fontWeight: "600",
    textAlign: "right",
    maxWidth: "60%",
  },
  divider: {
    height: 1,
    backgroundColor: "#f1f5f9",
    marginVertical: 14,
  },
  testsBreakdownTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#475569",
    marginBottom: 10,
  },
  testItemPriceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  testBreakdownName: {
    fontSize: 13,
    color: "#475569",
    flex: 1,
    marginRight: 10,
  },
  testBreakdownPrice: {
    fontSize: 13,
    color: "#1e293b",
    fontWeight: "600",
  },
  priceSummaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  totalPriceLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1e293b",
  },
  totalPriceValue: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0ea5e9",
  },
  paymentMethodText: {
    fontSize: 11,
    color: "#64748b",
    textAlign: "right",
    marginTop: 2,
  },
  downloadInvoiceBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f0f9ff",
    borderWidth: 1,
    borderColor: "#bae6fd",
    borderRadius: 8,
    paddingVertical: 10,
    marginTop: 14,
  },
  downloadInvoiceBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0ea5e9",
  },
  footerActionButtonContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#e2e8f0",
  },
  primaryActionButton: {
    backgroundColor: "#16a34a",
    borderRadius: 8,
    paddingVertical: 14,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#16a34a",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 4,
  },
  primaryActionButtonText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 15,
  },
  verifySimulateBtn: {
    backgroundColor: "#0ea5e9",
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  verifySimulateBtnText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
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
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1e293b",
  },
  modalDesc: {
    fontSize: 13,
    color: "#64748b",
    marginBottom: 16,
    lineHeight: 18,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#475569",
    marginBottom: 6,
    marginTop: 12,
  },
  textInput: {
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: "#1e293b",
  },
  modalPrimaryBtn: {
    backgroundColor: "#0ea5e9",
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 24,
  },
  modalPrimaryBtnLoading: {
    backgroundColor: "#7dd3fc",
  },
  modalPrimaryBtnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 15,
  },
  warnMessage: {
    color: "#ef4444",
    fontSize: 12,
    fontWeight: "600",
    marginTop: 8,
  },
  mapCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 16,
    marginBottom: 16,
  },
  mapCardTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1e293b",
    marginBottom: 14,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  mapCanvas: {
    height: 160,
    backgroundColor: "#e0f2fe",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#bae6fd",
    position: "relative",
    overflow: "hidden",
  },
  mapGridLineH1: {
    position: "absolute",
    top: "33%",
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: "rgba(14, 165, 233, 0.1)",
  },
  mapGridLineH2: {
    position: "absolute",
    top: "66%",
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: "rgba(14, 165, 233, 0.1)",
  },
  mapGridLineV1: {
    position: "absolute",
    left: "33%",
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: "rgba(14, 165, 233, 0.1)",
  },
  mapGridLineV2: {
    position: "absolute",
    left: "66%",
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: "rgba(14, 165, 233, 0.1)",
  },
  mapMarker: {
    position: "absolute",
    alignItems: "center",
  },
  markerText: {
    fontSize: 8,
    fontWeight: "700",
    color: "#475569",
    backgroundColor: "#fff",
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 3,
    borderWidth: 0.5,
    borderColor: "#cbd5e1",
    marginTop: 2,
  },
  etaBanner: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    paddingVertical: 6,
    alignItems: "center",
  },
  etaText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "600",
  },
  badgeArrived: {
    backgroundColor: "#ccfbf1",
    borderWidth: 1,
    borderColor: "#99f6e4",
  },
  badgeTextArrived: {
    color: "#0f766e",
  },
  arrivedBannerCard: {
    backgroundColor: "#ccfbf1",
    borderWidth: 1,
    borderColor: "#99f6e4",
    borderRadius: 12,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  arrivedBannerTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0f766e",
    marginBottom: 2,
  },
  arrivedBannerText: {
    fontSize: 12,
    color: "#115e59",
    lineHeight: 16,
    fontWeight: "500",
  },
  badgeCancelled: {
    backgroundColor: "#fef2f2",
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  badgeTextCancelled: {
    color: "#ef4444",
  },
  actionsCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginBottom: 12,
  },
  supportCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  supportText: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
  },
  supportButtons: {
    flexDirection: 'row',
  },
  supportIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#0ea5e9',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    marginLeft: 10,
  },
  actionsCardTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1e293b",
    marginBottom: 4,
  },
  actionsCardDesc: {
    fontSize: 12,
    color: "#64748b",
    marginBottom: 14,
    lineHeight: 16,
  },
  actionsButtonRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  cancelBtn: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: "#fca5a5",
    backgroundColor: "#fff",
    borderRadius: 8,
    paddingVertical: 10,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },
  cancelBtnText: {
    color: "#ef4444",
    fontWeight: "600",
    fontSize: 13,
  },
  rescheduleBtn: {
    flex: 1,
    backgroundColor: "#0ea5e9",
    borderRadius: 8,
    paddingVertical: 10,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 8,
  },
  rescheduleBtnText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 13,
  },
  rescheduleModalContent: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: Platform.OS === "ios" ? 40 : 24,
    height: 520,
  },
  modalLoadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 40,
  },
  modalLoadingText: {
    marginTop: 12,
    color: "#64748b",
    fontSize: 14,
  },
  modalErrorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 40,
  },
  modalErrorText: {
    marginTop: 12,
    color: "#64748b",
    fontSize: 14,
    textAlign: "center",
  },
  modalSectionLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#475569",
    marginTop: 12,
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  dateTabsContainer: {
    paddingVertical: 4,
  },
  dateTab: {
    width: 80,
    height: 65,
    borderRadius: 12,
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  dateTabActive: {
    backgroundColor: "#e0f2fe",
    borderColor: "#0ea5e9",
  },
  dateTabDay: {
    fontSize: 10,
    fontWeight: "600",
    color: "#64748b",
  },
  dateTabDayActive: {
    color: "#0284c7",
  },
  dateTabDate: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1e293b",
    marginTop: 2,
  },
  dateTabDateActive: {
    color: "#0369a1",
  },
  timeSlotsList: {
    flex: 1,
    marginTop: 4,
  },
  timeSlotRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    backgroundColor: "#f8fafc",
    marginBottom: 8,
  },
  timeSlotRowActive: {
    backgroundColor: "#f0f9ff",
    borderColor: "#0ea5e9",
  },
  timeSlotText: {
    fontSize: 14,
    color: "#334155",
    fontWeight: "500",
  },
  timeSlotTextActive: {
    color: "#0369a1",
    fontWeight: "700",
  },
  noSlotsText: {
    fontSize: 14,
    color: "#64748b",
    textAlign: "center",
    marginTop: 20,
  },
  summaryDivider: {
    height: 1,
    backgroundColor: "#f1f5f9",
    marginVertical: 12,
  },
  bookingTimeRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  bookingTimeLabel: {
    fontSize: 12,
    color: "#64748b",
    fontWeight: "500",
  },
  bookingTimeValue: {
    fontSize: 12,
    color: "#334155",
    fontWeight: "600",
  },
});
