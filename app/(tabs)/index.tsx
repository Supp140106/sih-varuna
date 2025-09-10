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

import leafletHtml from "../../assets/leaflet.html";

interface DisasterPost {
  _id: string;
  content: string;
  location: string;
  disasterName: string;
}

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
        if (isMounted) setWebViewContent(htmlContent);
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

        // User location marker (blue dot)
        const userMarker: MapMarker = {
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
        };

        // Accuracy circle
        const accuracyCircle: MapShape = {
          id: "user-radius",
          shapeType: MapShapeType.CIRCLE,
          center: coords,
          radius: 150,
          color: "#007AFF",
          fillColor: "#007AFF",
          opacity: 0.15,
          weight: 1,
        };

        setMarkers([userMarker]);
        setShapes([accuracyCircle]);
      } catch (err) {
        console.error("Error fetching location:", err);
      }
    })();
  }, []);

  // Fetch disaster posts
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(
          "https://incios-ocean-disaster-management.onrender.com/api/posts"
        );
        const data: DisasterPost[] = await res.json();

        const disasterMarkers: MapMarker[] = data
          .map((post) => {
            try {
              // Extract last two numeric values from location string
              const nums = post.location.match(/-?\d+(\.\d+)?/g);
              if (!nums || nums.length < 2) return null;

              const lat = parseFloat(nums[nums.length - 2]);
              const lng = parseFloat(nums[nums.length - 1]);
              if (isNaN(lat) || isNaN(lng)) return null;

              return {
                id: post._id,
                position: { lat, lng },
                icon: `
                  <div style="
                    width: 18px;
                    height: 18px;
                    background: red;
                    border-radius: 50%;
                    border: 2px solid white;
                  "></div>
                `,
                size: [28, 28],
                title: `${post.disasterName || "Unknown"} - ${post.content}`,
              } as MapMarker;
            } catch {
              return null;
            }
          })
          .filter((m): m is MapMarker => m !== null);

        // Merge user marker + disaster markers
        setMarkers((prev) => [...prev, ...disasterMarkers]);
      } catch (err) {
        console.error("Error fetching disaster posts:", err);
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
      mapCenterPosition={location} // center on your location
      mapMarkers={markers}         // includes blue + red markers
      mapShapes={shapes}           // accuracy circle
      zoom={17}                     // closer zoom to see your location + nearby disasters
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
