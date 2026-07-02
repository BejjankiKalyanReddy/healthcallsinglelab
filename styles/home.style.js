import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f9f9f9",
    paddingTop: 0,
    paddingHorizontal: 0,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#53b4f1",
    padding: 10,
    borderRadius: 0,
    // marginBottom: 5,
  },
  locationContainer: {
    flex: 1,
    marginHorizontal: 10,
  },
  locationText: {
    fontSize: 12,
    color: "#fff",
  },
  addressText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#fff",
  },
  subcontainer: {
    marginHorizontal: 20,
  },
  locationSelectContainer: {
    position: "absolute",
    top: 60, // adjust depending on topBar height
    left: 10,
    right: 10,
    backgroundColor: "#fff",
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 15,
    zIndex: 1000,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  locationItem: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
    borderBottomColor: "#ddd",
    paddingHorizontal: "auto",
  },
  locationItemText: {
    color: "#fff",
    flex: 1,
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
  },

  dropdown: {
    position: "absolute",
    top: 60, // adjust depending on top bar height
    left: 10,
    right: 10,
    backgroundColor: "#53b4f1",
    borderRadius: 10,
    paddingHorizontal: 15,
    overflow: "hidden",
    zIndex: 1001,
  },
  addLocationButton: {
    paddingVertical: 5,
    color: "black",
    paddingHorizontal: 15,
    backgroundColor: "#fff",
    borderRadius: 8,
    marginTop: 10,
    alignItems: "center",
  },

  banner: {
    flexDirection: "row",
    backgroundColor: "#ffe0b3",
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
    marginBottom: 20,
  },
  bannerTitle: {
    fontSize: 16,
    fontWeight: "500",
    color: "#555",
  },
  bannerSubtitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#000",
  },
  bannerText: {
    fontSize: 12,
    marginTop: 4,
    color: "#333",
  },
  bookNowButton: {
    backgroundColor: "#ff4d4d",
    borderRadius: 8,
    marginTop: 10,
    width: "60%",
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  bookNowText: {
    color: "#fff",
    fontWeight: "600",
    textAlign: "center",
  },
  bannerImage: {
    width: 100,
    height: 100,
    alignSelf: "center",
    resizeMode: "contain",
  },
  categoryContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
  },
  seeAll: {
    fontSize: 14,
    color: "#53b4f1",
  },
  categories: {
    flexDirection: "row",
    marginBottom: 20,
  },
  categoryItem: {
    alignItems: "center",
    marginRight: 20,
  },
  categoryIcon: {
    width: 50,
    height: 50,
    marginBottom: 5,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: "600",
  },
  cardsSection: {
    gap: 15,
    paddingBottom: 40,
  },
  card: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 15,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  cardImage: {
    width: 100,
    height: 100,
    marginRight: 15,
    marginLeft: 40,
    resizeMode: "contain",
  },
  cardTextBox: {
    flex: 1,
    alignItems: "center",
  },
  discountText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#53b4f1",
  },
  testTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000",
    marginVertical: 5,
  },
  cardButton: {
    backgroundColor: "#53b4f1",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  cardButtonText: {
    color: "#fff",
    fontWeight: "600",
  },
});
