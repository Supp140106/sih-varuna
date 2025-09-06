import AsyncStorage from '@react-native-async-storage/async-storage';
import { CameraType, CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { Camera, ChevronsRight } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function CameraScreen() {
  const [facing, setFacing] = useState<CameraType>('back');
  const [permission, requestPermission] = useCameraPermissions();
  const [photos, setPhotos] = useState<string[]>([]);
  const cameraRef = useRef<CameraView>(null);

  async function onCapture() {
    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePictureAsync();
        if (photo?.uri) {
          setPhotos(currentPhotos => [...currentPhotos, photo.uri]);
        }
      } catch (error) {
        console.error('Failed to take a picture:', error);
      }
    }
  }

  async function onSendReport() {
    if (photos.length > 0) {
      try {
        // Store photos in AsyncStorage with a unique key
        const storageKey = `photos_${Date.now()}`;
        await AsyncStorage.setItem(storageKey, JSON.stringify(photos));

        console.log('Photos stored with key:', storageKey);
        console.log('Photos array:', photos);

        // Navigate with just the storage key
        router.replace({
          pathname: '/sendreport',
          params: { photosKey: storageKey },
        });
      } catch (error) {
        console.error('Failed to store photos:', error);
      }
    } else {
      console.warn('No photo captured yet!');
    }
  }

  if (!permission) return <View />;
  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.message}>
          We need your permission to show the camera.
        </Text>
        <TouchableOpacity onPress={requestPermission}>
          <Text style={styles.text}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView style={styles.camera} facing={facing} ref={cameraRef} />

      <View style={styles.captureButtonsContainer}>
        <TouchableOpacity
          style={styles.captureButton}
          onPress={onCapture}
          activeOpacity={0.7}
        >
          <Camera size={36} color="white" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.multiShotButton}
          onPress={onSendReport}
          activeOpacity={0.7}
        >
          <ChevronsRight size={36} color="white" />
        </TouchableOpacity>
      </View>

      <View style={styles.photoCountContainer}>
        <Text style={styles.photoCountText}>
          Photos Taken: {photos.length}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', backgroundColor: 'black' },
  message: { textAlign: 'center', paddingBottom: 10, color: 'white' },
  camera: { flex: 1 },
  text: { fontSize: 24, fontWeight: 'bold', color: 'white' },
  captureButtonsContainer: {
    position: 'absolute',
    bottom: 30,
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureButton: {
    borderWidth: 2,
    borderColor: 'white',
    borderRadius: 36,
    padding: 18,
    backgroundColor: 'rgba(0,0,0,0.4)',
    marginRight: 20,
  },
  multiShotButton: {
    borderWidth: 2,
    borderColor: 'white',
    borderRadius: 36,
    padding: 18,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  photoCountContainer: {
    position: 'absolute',
    bottom: 150,
    alignSelf: 'center',
  },
  photoCountText: { color: 'white', fontSize: 16 },
});
