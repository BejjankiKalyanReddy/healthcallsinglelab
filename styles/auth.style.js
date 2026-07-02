import { StyleSheet, Dimensions } from "react-native";
const { width } = Dimensions.get("window");
import { Colors } from "../constants/Colors";

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#011111",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    paddingBottom: 100,
  },
  illustrationImage: {
    width: 250,
    height: 250,
  },
  icon: {
    marginBottom: 10,
  },
  text: {
    fontSize: 42,
    color: "white",
    textAlign: "center",
    fontWeight: "bold",
  },
  subtext: {
    fontSize: 12,
    textAlign: "center",
    color: "#fff000",
    marginBottom: 30,
  },
  buttonindex: {
    width: width * 0.9,
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 12,
    marginTop: 10,
  },
  frostCard: {
    width: width * 0.9,
    padding: 20,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    overflow: "hidden",
    borderColor: "rgba(255,255,255,0.2)",
    borderWidth: 1,
  },
  pageTitle: {
    fontSize: 24,
    color: "white",
    marginBottom: 20,
    textAlign: "center",
    fontWeight: "600",
  },
  warnMessage: {
    color: Colors.warningColor,
    marginBottom: 10,
  },
  textInput: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    color: "white",
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  signupbutton: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 12,
    marginTop: 10,
  },
  buttontext: {
    color: "#000",
    textAlign: "center",
    fontWeight: "bold",
    fontSize: 16,
  },
  linkText: {
    color: "#00BFFF",
    fontWeight: "500",
    marginTop: 5,
    textAlign: "center",
  },
  termstext: {
    color: "grey",
    fontSize: 10,
    textAlign: "center",
    marginTop: 10,
  },
  locicon: {
    color: "white",
    marginTop: 40,
  },
  buttonlocation: {
    backgroundColor: "#00BFFF",
    borderRadius: 10,
    padding: 12,
    width: 0.9 * width,
    marginTop: 50,
    display: "flex",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  hoverScreenOtp: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },

  pickerTrigger: {
    justifyContent: "center",
    paddingHorizontal: 10,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },

  pickerContainer: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 10,
    position: "absolute",
    bottom: 0,
    width: "100%",
  },

  picker: {
    width: "100%",
    height: 200,
  },

  closeButton: {
    position: "absolute",
    top: 10,
    color: "white",
    right: 10,
  },
});
