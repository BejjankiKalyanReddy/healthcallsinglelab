// app/(stack)/_layout.jsx
import { Stack } from "expo-router";
import React from "react";

export default function StackLayout() {
  return (
    <>
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}
