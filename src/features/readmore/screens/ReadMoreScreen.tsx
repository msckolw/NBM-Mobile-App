import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  ActivityIndicator,
  TouchableOpacity,
  Share,
} from 'react-native';
import { useDetailedNews } from '../../news/hooks/DetailedNews';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import { logEvent } from '../../../services/monitoring/analytics';
import { timeAgo } from '../../../utils/timeAgo';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState, store } from '../../../store/index';
import AuthRequiredModal from '../../../features/auth/components/AuthRequiredModal';
import { devLog } from "../../../utils/devLog";
import { useTheme } from '../../../context/ThemeContext';
import {toggleBookmark} from '../../../features/bookmarks/store/bookmarkSlice';
import { showToast } from '../../../services/ui/toastService';
import { googleLoginService } from '../../../services/auth/googleLoginService';
import { styles } from '../../../features/news/screens/Home';
import {getDetailImageUrl, getFullImageUrl} from '../../../utils/imageUrl';


const toBookmarkArticle = (article: any) => ({
  _id: article._id,
  title: article.title ?? '',
  summary: article.summary ?? '',
  imageUrl: getFullImageUrl(article) ?? getDetailImageUrl(article) ?? '',
  category: article.category ?? '',
  createdAt: article.createdAt ?? new Date().toISOString(),
});

const ReadMore = (props: any) => {
  const trackedRead = useRef(false);
  // const { id } = props?.route?.params || {};
  const {id, category: initialCategory} = props?.route?.params || {};
  const { data, loading, error } = useDetailedNews(id);
  const {theme} = useTheme();
  const navigation = useNavigation();
  const dispatch = useDispatch<AppDispatch>();

  const isAuthenticated = useSelector(
    (state: RootState) => state.auth.isAuthenticated,
  );

const [showAuthModal, setShowAuthModal] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const [useOriginalImage, setUseOriginalImage] = useState(false);

  const article = useMemo(() => {
    if (Array.isArray(data)) {
      return data[0];
    }
    return data;
  }, [data]);

  const detailImageUri = useMemo(
    () => getDetailImageUrl(article),
    [article],
  );
  const fullImageUri = useMemo(() => getFullImageUrl(article), [article]);
  const imageUri = useOriginalImage ? fullImageUri : detailImageUri;

  useEffect(() => {
    setImageFailed(false);
    setUseOriginalImage(false);
  }, [detailImageUri, fullImageUri]);

    useEffect(() => {
    if (!article?._id) {
      return;
    }
  
    logEvent('article_viewed', {
      article_id: article._id,
      category: article.category ?? 'unknown',
      origin: 'ReadMore',
    });
  }, [article?._id, article?.category]);




 useEffect(() => {
  navigation.setOptions({
    title: String(
      article?.category || initialCategory || 'News',
    ).toUpperCase(),
  });
}, [navigation, article?.category, initialCategory]);

  // useEffect(() => {
  //   trackedRead.current = false;
  // }, [id]);

  // const bookmarked = !!(article && article._id) && isBookmarked(article._id);
  const bookmarked = useSelector((state: RootState) =>
  state.bookmarks.items.some(item => item._id === article?._id),
);



  const handleArticleScroll = (event: any) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;

    const scrollableHeight = contentSize.height - layoutMeasurement.height;

    if (scrollableHeight <= 0) {
      return;
    }

    const scrollPercentage = (contentOffset.y / scrollableHeight) * 100;

    if (  article?._id &&
      scrollPercentage >= 80 &&
      !trackedRead.current) {
      trackedRead.current = true;

      logEvent('article_read', {
        article_id: article?._id,
        category: article?.category ?? 'unknown',
      });
    }
  };

  const handleShare = async () => {
    if (!article) {
      return;
    }
  
    try {
      await Share.share({
        title: article.title,
        message: `${article.title}\n\n${
          article.summary || ''
        }\n\nRead more: https://www.thenobiasmedia.com/article/${article._id}`,
      });
  
      logEvent('article_shared', {
        article_id: article._id,
        category: article.category ?? 'unknown',
        origin: 'ReadMore',
      });
    } catch (err) {
      devLog('Share failed:', err);
    }
  };


  const handleBookmark = () => {
    if (!article?._id) {
      return;
    }
  
    if (!isAuthenticated) {
      setShowAuthModal(true);
      return;
    }
  
    if (bookmarked) {
      dispatch(toggleBookmark(toBookmarkArticle(article)));
    } else {
      dispatch(toggleBookmark(toBookmarkArticle(article)));
    }
  
    logEvent(bookmarked ? 'article_unbookmarked' : 'article_bookmarked', {
      article_id: article._id,
      category: article.category ?? 'unknown',
      origin: 'ReadMore',
    });
  };



  const handleGoogleLogin = useCallback(async () => {
    setShowAuthModal(false);
  
    try {
      const result = await googleLoginService.signIn();
  
      if (result === 'cancelled') {
        return;
      }
  
      const currentArticle = article;
  
      if (!currentArticle?._id) {
        return;
      }
  
      const alreadyBookmarked = store
        .getState()
        .bookmarks.items.some(
          item => item._id === currentArticle._id,
        );
  
      if (!alreadyBookmarked) {
        dispatch(toggleBookmark(toBookmarkArticle(currentArticle)));
  
        logEvent('article_bookmarked', {
          article_id: currentArticle._id,
          category: currentArticle.category ?? 'unknown',
          origin: 'ReadMore',
        });
      }
  
      showToast({
        type: 'success',
        title: 'Login successful',
        message: 'Your article has been saved to bookmarks.',
      });
    } catch (loginError) {
      devLog('Google login failed:', loginError);
  
      showToast({
        type: 'error',
        title: 'Login failed',
        message: 'Unable to login with Google. Please try again.',
      });
    }
  }, [article, dispatch]);
  

  if (!id) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          padding: 16,
          backgroundColor: theme === 'light' ? '#fff' : '#000',
        }}
      >
        <Text style={{ color: theme === 'light' ? '#000' : '#fff' }}>
          Missing article id.
        </Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: theme === 'light' ? '#fff' : '#000',
        }}
      >
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (error) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          padding: 16,
          backgroundColor: theme === 'light' ? '#fff' : '#000',
        }}
      >
        <Text style={{ color: theme === 'light' ? '#000' : '#fff' }}>
          Failed to load article.
        </Text>
      </View>
    );
  }

  if (!article) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          padding: 16,
          backgroundColor: theme === 'light' ? '#fff' : '#000',
        }}
      >
        <Text style={{ color: theme === 'light' ? '#000' : '#fff' }}>
          Article not found.
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaView
    edges={['left', 'right', 'bottom']}
    style={{
      flex: 1,
      backgroundColor: theme === 'light' ? '#fff' : '#000',
    }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 24 }}
        onScroll={handleArticleScroll}
        scrollEventThrottle={200}
      >

        <View style={styles.imageContainer}>
          {imageUri && !imageFailed ? (
            <Image
              source={{uri: imageUri}}
              style={styles.image}
              resizeMode="cover"
              onError={() => {
                if (!useOriginalImage && fullImageUri && fullImageUri !== imageUri) {
                  setUseOriginalImage(true);
                  return;
                }
                setImageFailed(true);
              }}
            />
          ) : (
            <View style={styles.imageFallback}>
              <Icon name="image-outline" size={32} color="#999999" />
            </View>
          )}
        </View>

        <View style={{ paddingHorizontal: 16, paddingTop: 14 }}>
          <Text style={{ color: '#007AFF', fontSize: 12, fontWeight: '600' }}>
            {String(article?.category || '').toUpperCase()}
          </Text>
          <Text
            style={{
              color: theme === 'light' ? '#000' : '#fff',
              fontSize: 22,
              fontWeight: '700',
              marginTop: 8,
            }}
          >
            {article.title}
          </Text>
          {/* {!!article.createdAt && (
            <Text
              style={{
                color: theme === 'light' ? '#666' : '#aaa',
                fontSize: 12,
                marginTop: 6,
              }}
            >
              {new Date(article.createdAt).toDateString()}
            </Text>
          )} */}


          {!!article.content && (
            <Text
              style={{
                color: theme === 'light' ? '#000' : '#fff',
                fontSize: 16,
                marginTop: 14,
                lineHeight: 24,
              }}
            >
              {article.content}
            </Text>
            
          )}

<View
  style={{
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    paddingVertical: 8,
  }}
>
  {/* DATE — LEFT */}
  <View>
    {!!article.createdAt && (
      <Text
        style={{
          color: theme === 'light' ? '#666' : '#aaa',
          fontSize: 12,
        }}
      >
        {timeAgo(article.createdAt)}
      </Text>
    )}
  </View>

  {/* ACTIONS — RIGHT */}
  <View
    style={{
      flexDirection: 'row',
      alignItems: 'center',
      gap: 20,
    }}
  >
    {/* SHARE */}
    <TouchableOpacity
      onPress={handleShare}
      hitSlop={8}
    >
      <Icon
        name="share-social-outline"
        size={23}
        color={theme === 'light' ? '#555' : '#ccc'}
      />
    </TouchableOpacity>

    {/* BOOKMARK */}
    <TouchableOpacity
      onPress={handleBookmark}
      hitSlop={8}
    >
      <Icon
        name={bookmarked ? 'bookmark' : 'bookmark-outline'}
        size={24}
        color={theme === 'light' ? '#555' : '#ccc'}
      />
    </TouchableOpacity>
  </View>
</View>

<TouchableOpacity
  onPress={() =>
    (navigation as any).navigate('Sources', { id: article._id })
  }
  style={{
    backgroundColor: '#1D3C75',
    paddingVertical: 14,
    borderRadius: 999,
    alignItems: 'center',
    marginTop: 12,
  }}
>
  <Text
    style={{
      color: '#fff',
      fontSize: 16,
      fontWeight: '700',
    }}
  >
    News Sources
  </Text>
</TouchableOpacity>
        </View>
      </ScrollView>
      <AuthRequiredModal
  visible={showAuthModal}
  onClose={() => setShowAuthModal(false)}
  onGoogleLogin={handleGoogleLogin}
/>
    </SafeAreaView>
  );
};

export default ReadMore;


