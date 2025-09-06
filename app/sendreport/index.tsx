import { AntDesign, MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ResizeMode, Video } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import * as Location from 'expo-location';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
    Alert,
    Dimensions,
    Image,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';

type MediaItem = {
  uri: string;
  type: 'photo' | 'video';
};

export default function SendReportScreen() {
  const params = useLocalSearchParams();
  const mediaKey = params.mediaKey as string || params.photosKey as string; // Support both old and new params
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [reportText, setReportText] = useState('');
  const [location, setLocation] = useState<{
    latitude: number;
    longitude: number;
    address?: string;
  } | null>(null);
  const [locationLoading, setLocationLoading] = useState(true);

  useEffect(() => {
    const loadMedia = async () => {
      try {
        if (mediaKey) {
          const mediaJson = await AsyncStorage.getItem(mediaKey);
          if (mediaJson) {
            let parsed: MediaItem[] | string[];
            try {
              parsed = JSON.parse(mediaJson);
            } catch (e) {
              console.error('Failed to parse media JSON', e);
              return;
            }

            // Handle backward compatibility with old photos format
            if (Array.isArray(parsed) && parsed.length > 0) {
              if (typeof parsed[0] === 'string') {
                // Old format: array of strings (photo URIs)
                parsed = (parsed as string[]).map(uri => ({ uri, type: 'photo' as const }));
              }
            }

            const validMediaItems: MediaItem[] = [];
            for (const item of parsed as MediaItem[]) {
              try {
                const fileInfo = await FileSystem.getInfoAsync(item.uri);
                if (fileInfo.exists) validMediaItems.push(item);
              } catch {}
            }
            setMediaItems(validMediaItems);
            await AsyncStorage.removeItem(mediaKey);
          }
        }
      } catch (e) {
        console.error('Failed to load media data', e);
      } finally {
        setLoading(false);
      }
    };
    loadMedia();
  }, [mediaKey]);

  useEffect(() => {
    const getCurrentLocation = async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission denied', 'Location permission is required to get your current location.');
          setLocationLoading(false);
          return;
        }

        const currentLocation = await Location.getCurrentPositionAsync({});
        const { latitude, longitude } = currentLocation.coords;

        // Reverse geocoding to get address
        const reverseGeocode = await Location.reverseGeocodeAsync({
          latitude,
          longitude,
        });

        let address = 'Location retrieved';
        if (reverseGeocode.length > 0) {
          const location = reverseGeocode[0];
          address = `${location.street || ''} ${location.name || ''}, ${location.city || ''}, ${location.region || ''}`.trim();
        }

        setLocation({
          latitude,
          longitude,
          address,
        });
      } catch (error) {
        console.error('Error getting location:', error);
        Alert.alert('Error', 'Failed to get current location.');
      } finally {
        setLocationLoading(false);
      }
    };

    getCurrentLocation();
  }, []);

  const deleteMedia = (indexToDelete: number) => {
    setMediaItems(currentItems =>
      currentItems.filter((_, index) => index !== indexToDelete)
    );
  };

  const handleSendReport = () => {
    if (!reportText.trim()) {
      Alert.alert('Missing Information', 'Please enter a report description.');
      return;
    }

    if (mediaItems.length === 0) {
      Alert.alert('Missing Media', 'Please add at least one photo or video to your report.');
      return;
    }

    // Here you would typically send the report to your backend
    const photoCount = mediaItems.filter(item => item.type === 'photo').length;
    const videoCount = mediaItems.filter(item => item.type === 'video').length;
    
    Alert.alert(
      'Report Submitted',
      `Your report has been submitted successfully!\n\nAttached: ${photoCount} photo(s) and ${videoCount} video(s)`,
      [
        {
          text: 'OK',
          onPress: () => {
            // Navigate back or clear form
            setReportText('');
          },
        },
      ]
    );
  };

  const renderMediaItem = (item: MediaItem, index: number) => {
    if (item.type === 'photo') {
      return (
        <View key={index} style={styles.mediaCard}>
          <Image source={{ uri: item.uri }} style={styles.mediaContent} />
          <View style={styles.mediaTypeIndicator}>
            <MaterialIcons name="photo-camera" size={16} color="white" />
          </View>
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => deleteMedia(index)}
            activeOpacity={0.8}
          >
            <AntDesign name="close" size={16} color="white" />
          </TouchableOpacity>
        </View>
      );
    } else {
      return (
        <View key={index} style={styles.mediaCard}>
          <Video
            source={{ uri: item.uri }}
            style={styles.mediaContent}
            useNativeControls
            resizeMode={ResizeMode.COVER}
            shouldPlay={false}
          />
          <View style={styles.mediaTypeIndicator}>
            <MaterialIcons name="videocam" size={16} color="white" />
          </View>
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => deleteMedia(index)}
            activeOpacity={0.8}
          >
            <AntDesign name="close" size={16} color="white" />
          </TouchableOpacity>
        </View>
      );
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading media...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Media Section */}
      <View style={styles.mediaSection}>
        {mediaItems.length === 0 ? (
          <Text style={styles.noMediaText}>No media to display.</Text>
        ) : (
          <ScrollView
            horizontal
            contentContainerStyle={styles.scrollViewHorizontal}
            showsHorizontalScrollIndicator={false}
          >
            {mediaItems.map((item, index) => renderMediaItem(item, index))}
          </ScrollView>
        )}
      </View>

      {/* Media Count Summary */}
      {mediaItems.length > 0 && (
        <View style={styles.mediaSummary}>
          <Text style={styles.mediaSummaryText}>
            {mediaItems.filter(item => item.type === 'photo').length} photo(s), {mediaItems.filter(item => item.type === 'video').length} video(s) attached
          </Text>
        </View>
      )}

      {/* Location Section */}
      <View style={styles.locationSection}>
        <View style={styles.locationCard}>
          <View style={styles.locationHeader}>
            <MaterialIcons name="location-on" size={24} color="#6750A4" />
            <Text style={styles.locationTitle}>Current Location</Text>
          </View>
          {locationLoading ? (
            <Text style={styles.locationText}>Getting location...</Text>
          ) : location ? (
            <>
              <Text style={styles.locationText}>
                {location.address || 'Location retrieved'}
              </Text>
              <Text style={styles.coordinatesText}>
                {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
              </Text>
            </>
          ) : (
            <Text style={styles.locationText}>Location not available</Text>
          )}
        </View>
      </View>

      {/* Input and Send Section */}
      <View style={styles.inputSection}>
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.textInput}
            placeholder="Describe the issue you're reporting..."
            placeholderTextColor="#6B7280"
            multiline
            numberOfLines={4}
            value={reportText}
            onChangeText={setReportText}
            textAlignVertical="top"
          />
        </View>
        
        <TouchableOpacity
          style={[
            styles.sendButton,
            (!reportText.trim() || mediaItems.length === 0) && styles.sendButtonDisabled
          ]}
          onPress={handleSendReport}
          activeOpacity={0.8}
          disabled={!reportText.trim() || mediaItems.length === 0}
        >
          <MaterialIcons 
            name="send" 
            size={24} 
            color={(!reportText.trim() || mediaItems.length === 0) ? '#9CA3AF' : 'white'} 
          />
          <Text style={[
            styles.sendButtonText,
            (!reportText.trim() || mediaItems.length === 0) && styles.sendButtonTextDisabled
          ]}>
            Send Report
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const { width } = Dimensions.get('window');
const CARD_WIDTH = width * 0.6; // 60% of screen width
const CARD_HEIGHT = width * 0.6; // square cards

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fefefe',
  },
  loadingText: {
    fontSize: 18,
    textAlign: 'center',
    color: '#666',
    marginTop: 50,
  },
  mediaSection: {
    flex: 1,
    paddingTop: 50,
  },
  scrollViewHorizontal: {
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  mediaCard: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    borderRadius: 20,
    marginRight: 16,
    overflow: 'hidden',
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
    position: 'relative',
  },
  mediaContent: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  mediaTypeIndicator: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 12,
    padding: 6,
  },
  deleteButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(255, 59, 48, 0.9)',
    borderRadius: 15,
    padding: 6,
  },
  noMediaText: {
    fontSize: 18,
    textAlign: 'center',
    color: '#aaa',
    marginTop: 50,
  },
  mediaSummary: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#F3F4F6',
  },
  mediaSummaryText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  locationSection: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  locationCard: {
    backgroundColor: '#F8F9FF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E8E5FF',
  },
  locationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  locationTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6750A4',
    marginLeft: 8,
  },
  locationText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  coordinatesText: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
    fontFamily: 'monospace',
  },
  inputSection: {
    paddingHorizontal: 16,
    paddingBottom: Platform.OS === 'ios' ? 34 : 16,
    paddingTop: 12,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  inputContainer: {
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  textInput: {
    fontSize: 16,
    color: '#111827',
    minHeight: 80,
    maxHeight: 120,
    lineHeight: 22,
  },
  sendButton: {
    backgroundColor: '#6750A4',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 28,
    shadowColor: '#6750A4',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  sendButtonDisabled: {
    backgroundColor: '#F3F4F6',
    shadowOpacity: 0,
    elevation: 0,
  },
  sendButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  sendButtonTextDisabled: {
    color: '#9CA3AF',
  },
});