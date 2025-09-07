// ImageCollage.tsx
import React from 'react';
import { FlatList, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { PostFile } from '../app/(tabs)/report'; // Assuming wind.tsx is in the same directory

interface ImageCollageProps {
  files: PostFile[];
  onPressImage: (url: string) => void;
}

const ImageCollage: React.FC<ImageCollageProps> = ({ files, onPressImage }) => {
  const numColumns = 2; // You can adjust this for more columns

  const renderImage = ({ item }: { item: PostFile }) => {
    return (
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => onPressImage(item.url)}
        style={styles.imageWrapper}>
        <Image
          source={{ uri: item.url }}
          style={styles.collageImage}
          resizeMode="cover"
        />
      </TouchableOpacity>
    );
  };

  return (
    <FlatList
      data={files}
      keyExtractor={(item) => item.url} // Use a unique key
      renderItem={renderImage}
      numColumns={numColumns}
      scrollEnabled={false} // Disable scrolling inside the card
      columnWrapperStyle={styles.row}
    />
  );
};

const styles = StyleSheet.create({
  imageWrapper: {
    flex: 1,
    margin: 2,
    aspectRatio: 1, // Keep images as squares
  },
  collageImage: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  row: {
    flex: 1,
    justifyContent: 'space-between',
  },
});

export default ImageCollage;