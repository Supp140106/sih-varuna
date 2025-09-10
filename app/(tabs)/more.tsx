import { Asset } from "expo-asset";
import * as FileSystem from "expo-file-system";
import * as Location from "expo-location";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, View } from "react-native";
import {
  LeafletView,
  MapMarker,
  MapShape,
  MapShapeType,
} from "react-native-leaflet-view";

// 👉 Import the HTML asset
import leafletHtml from "../../assets/leaflet.html";

export default function App() {
  const [webViewContent, setWebViewContent] = useState<string | null>(null);
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(
    null
  );
  const [markers, setMarkers] = useState<MapMarker[]>([]);
  const [shapes, setShapes] = useState<MapShape[]>([]);

  // Load leaflet HTML file
  useEffect(() => {
    let isMounted = true;

    const loadHtml = async () => {
      try {
        const asset = Asset.fromModule(leafletHtml);
        await asset.downloadAsync();
        const htmlContent = await FileSystem.readAsStringAsync(asset.localUri!);

        if (isMounted) {
          setWebViewContent(htmlContent);
        }
      } catch (error) {
        Alert.alert("Error loading map", "Unable to load map assets.");
        console.error("Error loading HTML:", error);
      }
    };

    loadHtml();
    return () => {
      isMounted = false;
    };
  }, []);

  // Get user location once
  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          Alert.alert("Permission denied", "Location access is required.");
          return;
        }

        const current = await Location.getCurrentPositionAsync({});
        const coords = {
          lat: current.coords.latitude,
          lng: current.coords.longitude,
        };
        setLocation(coords);

        // Blue dot marker (Apple Maps–style)
        setMarkers([
          {
            id: "user-location",
            position: coords,
            icon: `
              <div style="
                width: 16px;
                height: 16px;
                background: #007AFF;
                border: 3px solid white;
                border-radius: 50%;
                box-shadow: 0 0 4px rgba(0,0,0,0.3);
              "></div>
            `,
            size: [24, 24],
          },
        ]);

        // Accuracy circle
        setShapes([
          {
            id: "user-radius",
            shapeType: MapShapeType.CIRCLE,
            center: coords,
            radius: 150, // meters
            color: "#007AFF",
            fillColor: "#007AFF",
            opacity: 0.15,
            weight: 1,
          },
        ]);
      } catch (err) {
        console.error("Error fetching location:", err);
      }
    })();
  }, []);

  if (!webViewContent || !location) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <LeafletView
      source={{ html: webViewContent }}
      mapCenterPosition={location}
      mapMarkers={markers}
      mapShapes={shapes}
      zoom={16} // closer zoom like Apple Maps
    />
  );
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
  },
});
