// wind.tsx (TypeScript version)
// Beautiful Reddit-style posts page with modern UI

import { LinearGradient } from 'expo-linear-gradient'; // You'll need to install expo-linear-gradient
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import ImageCollage from '../../components/ImageCollage'; // Added missing import

const API_URL = `${process.env.EXPO_PUBLIC_BACKEND_URL}/api/posts`;
const WINDOW_WIDTH = Dimensions.get('window').width;
const CARD_MARGIN = 16;
const IMAGE_MAX_HEIGHT = 280;

// Types
export type PostFile = {
  name: string;
  type: string;
  url: string;
};

export type Post = {
  _id: string;
  content: string;
  files: PostFile[];
  location: string;
  severityPrediction: string; // NEW
  user: string | null;
  createdAt: string;
  updatedAt: string;
  __v: number;
};

// Utility: safe parse of location coordinates
const parseLocation = (loc: string): string => {
  if (!loc) return '';
  const parts = loc.split(',').map((s: string) => s.trim());
  if (parts.length === 2 && parts[0] !== '' && !isNaN(Number(parts[0])) && !isNaN(Number(parts[1]))) {
    return `📍 ${Number(parts[0]).toFixed(4)}, ${Number(parts[1]).toFixed(4)}`;
  }
  return `📍 ${loc}`;
};

// PostCard component
interface PostCardProps {
  item: Post;
  onPressImage: (url: string) => void;
}

const PostCard: React.FC<PostCardProps> = React.memo(({ item, onPressImage }) => {
  const { content, files, location, createdAt, severityPrediction } = item;
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(Math.floor(Math.random() * 50)); // Mock data

  const hasImages = files && files.length > 0;

  const formatTime = (dateString: string) => {
    const now = new Date();
    const date = new Date(dateString);
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    if (diffInHours < 24 * 7) return `${Math.floor(diffInHours / 24)}d ago`;
    return date.toLocaleDateString();
  };

  const handleLike = () => {
    setLiked(!liked);
    setLikeCount(prev => liked ? prev - 1 : prev + 1);
  };

  return (
    <View style={styles.card}>
      {/* Subtle gradient background */}
      <LinearGradient
        colors={['#ffffff', '#fafbfc']}
        style={StyleSheet.absoluteFillObject}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />
      
      <View style={styles.cardContent}>
        <View style={styles.cardHeader}>
          <View style={styles.avatarContainer}>
            <LinearGradient
              colors={['#667eea', '#764ba2']}
              style={styles.avatar}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Text style={styles.avatarText}>A</Text>
            </LinearGradient>
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.username}>Anonymous</Text>
            <Text style={styles.time}>{formatTime(createdAt)}</Text>
          </View>
          <View style={styles.postOptions}>
            <View style={styles.optionDots}>
              <View style={styles.dot} />
              <View style={styles.dot} />
              <View style={styles.dot} />
            </View>
          </View>
        </View>

        <Text style={styles.contentText}>{content}</Text>

        {hasImages && (
          <View style={styles.imageContainer}>
            <ImageCollage files={files} onPressImage={onPressImage} />
          </View>
        )}

        {location && (
          <View style={styles.locationContainer}>
            <Text style={styles.locationText}>{parseLocation(location)}</Text>
          </View>
        )}

        {severityPrediction !== "non_disaster" && (
          <View style={styles.severityContainer}>
            <Text style={styles.severityText}>
              🚨 Severity: {severityPrediction.replace("_", " ")}
            </Text>
          </View>
        )}

        <View style={styles.cardFooter}>
          <TouchableOpacity 
            style={[styles.footerButton, liked && styles.likedButton]} 
            onPress={handleLike}
            activeOpacity={0.7}
          >
            <Text style={[styles.footerText, liked && styles.likedText]}>
              {liked ? '❤️' : '🤍'} {likeCount}
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.footerButton} activeOpacity={0.7}>
            <Text style={styles.footerText}>💬 {Math.floor(Math.random() * 20)}</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.footerButton} activeOpacity={0.7}>
            <Text style={styles.footerText}>🔗 Share</Text>
          </TouchableOpacity>
          
          <View style={styles.spacer} />
          
          <TouchableOpacity style={styles.bookmarkButton} activeOpacity={0.7}>
            <Text style={styles.footerText}>🔖</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
});

export default function Wind() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [visibleCount, setVisibleCount] = useState(6);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<FlatList<Post>>(null);

  const fetchPosts = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch(API_URL);
      if (!res.ok) throw new Error('Network response not ok');
      const json: Post[] = await res.json();

      // Sort: disasters first, then time
      json.sort((a: Post, b: Post) => {
        if (a.severityPrediction === "non_disaster" && b.severityPrediction !== "non_disaster") return 1;
        if (a.severityPrediction !== "non_disaster" && b.severityPrediction === "non_disaster") return -1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });

      setPosts(json);
    } catch (e: unknown) {
      if (e instanceof Error) {
        setError(e.message);
      } else {
        setError('Unknown error');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setVisibleCount(6);
    fetchPosts();
  }, [fetchPosts]);

  const onEndReached = useCallback(() => {
    setVisibleCount(prev => Math.min(posts.length, prev + 6));
  }, [posts.length]);

  const dataToRender = posts.slice(0, visibleCount);

  const renderItem = ({ item }: { item: Post }) => (
    <PostCard
      item={item}
      onPressImage={(url: string) => {
        console.log('open image', url);
      }}
    />
  );

  const estimatedItemHeight = 280;
  const getItemLayout = (
    _data: ArrayLike<Post> | null | undefined,
    index: number
  ) => ({
    length: estimatedItemHeight,
    offset: estimatedItemHeight * index,
    index,
  });

  if (loading) {
    return (
      <LinearGradient colors={['#667eea', '#764ba2']} style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#ffffff" />
          <Text style={styles.loadingText}>Loading posts...</Text>
        </View>
      </LinearGradient>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Oops! Something went wrong</Text>
        <Text style={styles.errorSubtext}>{error}</Text>
        <TouchableOpacity onPress={fetchPosts} style={styles.retryButton} activeOpacity={0.8}>
          <LinearGradient
            colors={['#667eea', '#764ba2']}
            style={styles.retryGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.retryText}>Try Again</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f8f9fa" />
      <FlatList<Post>
        ref={listRef}
        data={dataToRender}
        keyExtractor={(item) => item._id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContainer}
        initialNumToRender={4}
        maxToRenderPerBatch={6}
        windowSize={7}
        removeClippedSubviews={true}
        onEndReached={onEndReached}
        onEndReachedThreshold={0.6}
        getItemLayout={getItemLayout}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh}
            colors={['#667eea']}
            tintColor="#667eea"
          />
        }
        ListEmptyComponent={() => (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No posts found</Text>
            <Text style={styles.emptySubtext}>Pull to refresh or check back later</Text>
          </View>
        )}
        ListFooterComponent={() => (
          <View style={styles.footerContainer}>
            {visibleCount < posts.length ? (
              <ActivityIndicator color="#667eea" size="small" />
            ) : (
              <View style={styles.endContainer}>
                <View style={styles.endLine} />
                <Text style={styles.endText}>You're all caught up! 🎉</Text>
                <View style={styles.endLine} />
              </View>
            )}
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    marginTop: 25, 
    backgroundColor: '#f8f9fa',
  },
  listContainer: {
    paddingTop: 8,
    paddingBottom: 20,
  },
  loadingContainer: { 
    flex: 1, 
    alignItems: 'center', 
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#ffffff',
    fontWeight: '500',
  },
  errorContainer: { 
    flex: 1, 
    alignItems: 'center', 
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#f8f9fa',
  },
  errorText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 8,
    textAlign: 'center',
  },
  errorSubtext: {
    fontSize: 14,
    color: '#7f8c8d',
    marginBottom: 24,
    textAlign: 'center',
  },
  card: {
    marginHorizontal: CARD_MARGIN,
    marginVertical: 8,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 12,
    elevation: 4,
    overflow: 'hidden',
  },
  cardContent: {
    padding: 16,
  },
  cardHeader: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    marginBottom: 12,
  },
  avatarContainer: {
    marginRight: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  userInfo: {
    flex: 1,
  },
  username: { 
    fontWeight: '600', 
    fontSize: 16,
    color: '#2c3e50',
    marginBottom: 2,
  },
  time: { 
    fontSize: 13, 
    color: '#7f8c8d',
    fontWeight: '500',
  },
  postOptions: {
    padding: 4,
  },
  optionDots: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#bdc3c7',
    marginHorizontal: 1,
  },
  contentText: { 
    fontSize: 16, 
    lineHeight: 22,
    marginBottom: 12, 
    color: '#2c3e50',
    fontWeight: '400',
  },
  imageContainer: {
    marginBottom: 12,
    borderRadius: 12,
    overflow: 'hidden',
  },
  locationContainer: {
    backgroundColor: '#ecf0f1',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    alignSelf: 'flex-start',
    marginBottom: 12,
  },
  locationText: { 
    fontSize: 13, 
    color: '#5d6d7e',
    fontWeight: '500',
  },
  severityContainer: {
    backgroundColor: '#fdecea',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginBottom: 12,
  },
  severityText: {
    fontSize: 13,
    color: '#e74c3c',
    fontWeight: '600',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#ecf0f1',
  },
  footerButton: { 
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
  },
  likedButton: {
    backgroundColor: '#ffe8e8',
  },
  footerText: { 
    color: '#5d6d7e',
    fontSize: 14,
    fontWeight: '500',
  },
  likedText: {
    color: '#e74c3c',
  },
  spacer: {
    flex: 1,
  },
  bookmarkButton: {
    padding: 8,
  },
  retryButton: {
    borderRadius: 25,
    overflow: 'hidden',
  },
  retryGradient: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    alignItems: 'center',
  },
  retryText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#7f8c8d',
    textAlign: 'center',
  },
  footerContainer: {
    padding: 20,
    alignItems: 'center',
  },
  endContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 20,
  },
  endLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#ecf0f1',
    marginHorizontal: 16,
  },
  endText: { 
    textAlign: 'center', 
    color: '#7f8c8d',
    fontSize: 14,
    fontWeight: '500',
  },
});
