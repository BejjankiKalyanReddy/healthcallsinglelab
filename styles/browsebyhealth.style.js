import { StyleSheet } from "react-native";
import { Colors } from "../constants/Colors";

export const styles = StyleSheet.create({
  container: {
    backgroundColor: "#fff",
    paddingHorizontal: 16,
  },
  headerText: {
    fontSize: 20,
    paddingTop: 10,
    fontWeight: "600",
    textAlign: "center",
    color: Colors.primaryText,
    justifyContent: "center",
    height: 50,
    paddingVertical: "auto",
    backgroundColor: Colors.primary,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    marginBottom: 16,
    backgroundColor: "#ffffff",
    borderRadius: 16,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  icon: {
    width: 80,
    height: 80,
    marginHorizontal: 20,
  },
  content: {
    flex: 1,
  },
  discount: {
    color: "#16a34a",
    fontSize: 12,
    fontWeight: "500",
    marginBottom: 4,
  },
  title: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
    color: "#111827",
  },
  description: {
    fontSize: 12,
    color: "#6b7280",
  },
});
