import React, {useCallback, useEffect, useState} from 'react';
import {View, Text, StyleSheet, TouchableOpacity, Share} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {useSelector, useDispatch} from 'react-redux';

import {timeAgo} from '../../../utils/timeAgo';
import {type RootState, type AppDispatch, store} from '../../../store';
import AuthRequiredModal from '../../../features/auth/components/AuthRequiredModal';
import {log, setUserId} from '../../../services/monitoring/crashlytics';
import {logEvent} from '../../../services/monitoring/analytics';
import {devLog} from '../../../utils/devLog';
import {toggleBookmark} from '../../bookmarks/store/bookmarkSlice';
import FastImage from '@d11/react-native-fast-image';
import {showToast} from '../../../services/ui/toastService';
import {googleLoginService} from '../../../services/auth/googleLoginService';
import {
  getDetailImageUrl,
  getFeedImageUrl,
  type ArticleImageSource,
} from '../../../utils/imageUrl';


type ArticleLike = ArticleImageSource & {
  _id: string;
  title?: string;
  summary?: string;
  category?: string;
  createdAt?: string;
};

type BookmarkArticle = {
  _id: string;
  title: string;
  summary: string;
  imageUrl: string;
  category: string;
  createdAt: string;
};

type NewsCardProps = {
  article: any;
  theme?: any;
  onPress?: () => void;
  title?: string;
  secondaryTitle?: string;
  onSecondaryPress?: () => void;
  origin?: string;
};

const  NewsCard = ({
  article,
  theme = 'light',
  onPress,
  title,
  secondaryTitle,
  onSecondaryPress,
  origin,
}: NewsCardProps) =>{
  const dispatch = useDispatch<AppDispatch>();
  
  const isAuthenticated = useSelector(
    (state: RootState) => state.auth.isAuthenticated,
  );
  const [pendingBookmark, setPendingBookmark] =
  useState<BookmarkArticle | null>(null);

  const [showAuthModal, setShowAuthModal] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);
  const [imageFailed, setImageFailed] = useState(false);
  const [useOriginalImage, setUseOriginalImage] = useState(false);

  const isDark = theme === 'dark';
  
  const isReadMore = origin === 'ReadMore';
  const useThisArticle: ArticleLike | undefined = isReadMore
    ? article
    : article?.item ?? article;
  const feedImageUri = getFeedImageUrl(useThisArticle);
  const originalImageUri = getDetailImageUrl(useThisArticle);
  const imageUri = useOriginalImage ? originalImageUri : feedImageUri;

  useEffect(() => {
    setImageFailed(false);
    setUseOriginalImage(false);
    setImageLoading(Boolean(feedImageUri));
  }, [feedImageUri, originalImageUri]);

    const bookmarked = useSelector((state: RootState) =>
  state.bookmarks.items.some(item => item._id === useThisArticle?._id),
);
  // const bookmarked = !!useThisArticle?._id && isBookmarked(useThisArticle._id);



  const bookmarkArticle: BookmarkArticle | null = useThisArticle?._id
    ? {
        _id: useThisArticle._id,
        title: useThisArticle.title ?? '',
        summary: useThisArticle.summary ?? '',
        imageUrl: originalImageUri ?? imageUri ?? '',
        category: useThisArticle.category ?? '',
        createdAt: useThisArticle.createdAt ?? new Date().toISOString(),
      }
    : null;

  const handleShare = async () => {
    if (!bookmarkArticle) {
      return;
    }

    try {
      await Share.share({
        title: bookmarkArticle.title,
        message: `${bookmarkArticle.title}\n\n${bookmarkArticle.summary}\n\nRead more: https://www.thenobiasmedia.com/article/${bookmarkArticle._id}`,
      });
  
      logEvent('article_shared', {
        article_id: bookmarkArticle._id,
        article_title: bookmarkArticle.title,
      });
    } catch (err) {
      devLog('Share failed:', err);
    }
  };

  const handleBookmark = () => {
    if (!bookmarkArticle) {
      return;
    }

    if (!isAuthenticated) {
      setPendingBookmark(bookmarkArticle);
      setShowAuthModal(true);
      logEvent('bookmark_login_required', {
        article_id: bookmarkArticle._id,
      });
      return;
    }

    const wasBookmarked = bookmarked;

    // toggleBookmark(bookmarkArticle);
    dispatch(toggleBookmark(bookmarkArticle));
  
    logEvent(wasBookmarked ? 'bookmark_removed' : 'bookmark_added', {
      article_id: bookmarkArticle._id,
      category: bookmarkArticle.category,
      origin: origin ?? 'Unknown',
    });
    showToast({
      type: wasBookmarked ? 'info' : 'success',
      title: wasBookmarked
        ? 'Removed from bookmarks'
        : 'Saved to bookmarks',
    });
  };

  
const handleGoogleLogin = useCallback(async () => {
  setShowAuthModal(false);
  
  logEvent('login_started', {method: 'google'});
  log('Google login started');

  try {
    const result = await googleLoginService.signIn();

    if (result === 'cancelled') {
      return;
    }

    const authenticatedUser = store.getState().auth.user;

    if (authenticatedUser?.id != null) {
      setUserId(String(authenticatedUser.id));
    }

    logEvent('login_success', {method: 'google'});
    log('User session established');

    setShowAuthModal(false);

    if (pendingBookmark) {
      const alreadyBookmarked = store
        .getState()
        .bookmarks.items.some(
          item => item._id === pendingBookmark._id,
        );

      if (!alreadyBookmarked) {
        dispatch(toggleBookmark(pendingBookmark));

        logEvent('bookmark_added', {
          article_id: pendingBookmark._id,
          category: pendingBookmark.category,
          origin: origin ?? 'Unknown',
        });
      }

      setPendingBookmark(null);

      showToast({
        type: 'success',
        title: 'Login successful',
        message: 'Your article has been saved to bookmarks.',
      });
    } else {
      showToast({
        type: 'success',
        title: 'Login successful',
        message: 'You are now signed in.',
      });
    }
  } catch (error) {
    logEvent('login_failed', {method: 'google'});
    setShowAuthModal(false);

    showToast({
      type: 'error',
      title: 'Something went wrong',
      message: 'Please try again.',
    });

    devLog('Google login failed:', error);
  }
}, [dispatch, pendingBookmark, origin]);

  if (!useThisArticle?._id) {
    return null;
  }

  return (
    <View
      style={[
        styles.card,
        {backgroundColor: isDark ? '#1A1A1A' : '#fff', },
      ]}
    >
      {/* origin = "ReadMore" */}
      <View style={styles.imageContainer}>
        {imageUri && !imageFailed ? (
          <>
            {imageLoading && (
              <View
                style={[
                  styles.imagePlaceholder,
                  {
                    backgroundColor: isDark ? '#2A2A2A' : '#E9E9E9',
                  },
                ]}
              />
            )}

            <FastImage
              source={{
                uri: imageUri,
                priority: FastImage.priority.normal,
                cache: FastImage.cacheControl.web,
              }}
              style={styles.image}
              resizeMode={FastImage.resizeMode.cover}
              onLoadStart={() => setImageLoading(true)}
              onLoad={() => setImageLoading(false)}
              onError={() => {
                if (
                  !useOriginalImage &&
                  originalImageUri &&
                  originalImageUri !== feedImageUri
                ) {
                  setUseOriginalImage(true);
                  setImageLoading(true);
                  return;
                }

                setImageLoading(false);
                setImageFailed(true);
              }}
            />
          </>
        ) : (
          <View
            style={[
              styles.imageFallback,
              {
                backgroundColor: isDark ? '#2A2A2A' : '#E9E9E9',
              },
            ]}>
            <Icon
              name="image-outline"
              size={32}
              color={isDark ? '#666666' : '#999999'}
            />
          </View>
        )}
      </View>

      <Text
  style={[
    styles.category,
    {
      color: '#007AFF',
    },
  ]}
>
  {useThisArticle?.category?.toUpperCase()}
</Text>

<Text
  style={[
    styles.title,
    {
      color: isDark ? '#fff' : '#000',
    },
  ]}
>
  {useThisArticle?.title}
</Text>

<Text
  style={[
    styles.summary,
    {
      color: isDark ? '#ccc' : '#444',
    },
  ]}
>
  {useThisArticle?.summary}
</Text>

      {/* ACTION BUTTONS */}
      <View style={styles.actions}>
        <View>
          {!!useThisArticle?.createdAt && (
         <Text
  style={[
    styles.date,
    {
      color: isDark ? '#999' : '#666',
    },
  ]}
>
  {new Date(useThisArticle.createdAt).toDateString()}
</Text>
          )}
          {!!useThisArticle?.createdAt && (
            <Text
            style={[
              styles.date,
              {
                color: isDark ? '#999' : '#666',
              },
            ]}
          >
            {timeAgo(useThisArticle.createdAt)}
          </Text>
          )}
        </View>

        <View style={styles.actions}>
          <TouchableOpacity onPress={handleShare}>
            <Icon name="share-social-outline" size={24} color={isDark ? '#ccc' : '#555'} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleBookmark}
            // onPress={ signInWithGoogle}
          >
            <Icon
              name={bookmarked ? 'bookmark' : 'bookmark-outline'}
              // name={isBookmarked ? "bookmark" : "bookmark-outline"}
              size={26}
              color={isDark ? '#ccc' : '#555'}
            />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.ctaWrap}>
        {!!title && !!onPress && (
          <TouchableOpacity style={styles.ctaPrimary} onPress={onPress}>
            <Text style={styles.ctaText}>{title}</Text>
          </TouchableOpacity>
        )}
        {!!secondaryTitle && !!onSecondaryPress && (
          <TouchableOpacity
            style={styles.ctaSecondary}
            onPress={onSecondaryPress}
          >
            <Text style={styles.ctaText}>{secondaryTitle}</Text>
          </TouchableOpacity>
        )}
      </View>

      <AuthRequiredModal
        visible={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onGoogleLogin={handleGoogleLogin}
      />
    </View>
  );
}



export default React.memo(NewsCard)

const styles = StyleSheet.create({
  card: {
    marginBottom: 18,
    padding: 16,
    borderRadius: 16,
    elevation: 3,
  },
  image: {
    height: 220,
    width: '100%',
    borderRadius: 14,
    marginBottom: 12,
  },
  category: {
    color: '#007AFF',
    fontSize: 12,
    fontWeight: '600',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 6,
    color: '#000',
  },
  summary: {
    fontSize: 15,
    color: '#444',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 10,
    gap: 18,
  },
  date: {
    // marginTop: 10,
    fontSize: 12,
    color: '#666',
  },
  ctaWrap: {
    // marginTop: 14,
    // gap: 12,
  },
  ctaPrimary: {
    backgroundColor: '#1D3C75',
    paddingVertical: 14,
    borderRadius: 999,
    alignItems: 'center',
    // padding:5,
    marginBottom: 4,
  },
  ctaSecondary: {
    backgroundColor: '#1D3C75',
    paddingVertical: 14,
    borderRadius: 999,
    alignItems: 'center',
  },
  ctaText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  imageContainer: {
    width: '100%',
    height: 220,
    borderRadius: 14,
    overflow: 'hidden',
    marginBottom: 12,
  },
  
  imagePlaceholder: {
    ...StyleSheet.absoluteFill,
  },
  imageFallback: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
