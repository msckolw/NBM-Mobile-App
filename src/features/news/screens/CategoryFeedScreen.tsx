import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  FlatList,
  RefreshControl,
  Text,
} from 'react-native';
import { getNewsByCategoryPaged } from '../../../api/news';
import NewsCard from '../components/NewsCard';
import TopicTabs from '../components/TopicTabs';
import { SafeAreaView } from 'react-native-safe-area-context';
import SkeletonCard from '../components/SkeletonCard';
import { devLog } from "../../../utils/devLog";
import { useTheme } from '../../../context/ThemeContext';
import type {RootStackScreenProps} from '../../../types/navigation';


export default function CategoryFeedScreen({
  route,
  navigation,
}: RootStackScreenProps<'CategoryFeed'>) {
  const {topic, category} = route.params ?? {};
  const requestedCategory = topic ?? category ?? 'All';
  const {theme} = useTheme();
  const [articles, setArticles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState<string | null>(null);

  const normalizedCategory = String(requestedCategory || '').toLowerCase();

  const fetchCategoryNews = useCallback(
    async ({
      pageToLoad,
      replace,
    }: {
      pageToLoad: number;
      replace: boolean;
    }) => {
      try {
        setError(null);
        if (replace) {
          setLoading(true);
        }
        const res = await getNewsByCategoryPaged(
          normalizedCategory,
          pageToLoad,
        );
        const nextArticles = res?.articles || [];
        const nextTotalPages = res?.totalPages || 1;

        setTotalPages(nextTotalPages);
        setPage(res?.currentPage || pageToLoad);

        setArticles(prev =>
          replace ? nextArticles : [...prev, ...nextArticles],
        );
      } catch (e) {
        devLog('Fetch error:', e);
        setError('Failed to load articles');
        if (replace) {
          setArticles([]);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [normalizedCategory],
  );

  useEffect(() => {
    setArticles([]);
    setPage(1);
    setTotalPages(1);
    fetchCategoryNews({ pageToLoad: 1, replace: true });
  }, [fetchCategoryNews, requestedCategory]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchCategoryNews({ pageToLoad: 1, replace: true });
  };

  const loadMore = () => {
    if (loading) return;
    if (page >= totalPages) return;
    fetchCategoryNews({ pageToLoad: page + 1, replace: false });
  };

  return (
    <SafeAreaView
      edges={['top']}
      style={{
        flex: 1,
        backgroundColor: theme === 'light' ? '#fff' : '#000',
      }}
    >
      <TopicTabs
        selected={requestedCategory}
        onPress={nextTopic => {
          if (nextTopic === 'All') {
            navigation.goBack();
            return;
          }
          navigation.setParams({topic: nextTopic});
        }}
      />
      {loading && page === 1 ? (
        <FlatList
          data={[1, 2, 3, 4, 5]}
          keyExtractor={item => String(item)}
          renderItem={() => <SkeletonCard />}
          showsVerticalScrollIndicator={false}
        />
      ) : error && articles.length === 0 ? (
        <View style={{ padding: 16 }}>
          <Text style={{ color: theme === 'light' ? '#000' : '#fff' }}>
            {error}
          </Text>
        </View>
      ) : (
        <FlatList
          data={articles}
          keyExtractor={item => String(item?._id)}
          renderItem={({ item }) => (
            <NewsCard
              article={item}
              origin="ReadMore"
              theme={theme}
              title="Read More"
              secondaryTitle="News Sources"
              onPress={() =>
                navigation.navigate('ReadMore', {
                  id: item?._id,
                  origin: 'ReadMore',
                  // category: item.category,
                })
              }
              onSecondaryPress={() =>
                navigation.navigate('Sources', {id: item?._id})
              }
            />
          )}
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          ListEmptyComponent={
            <View style={{ padding: 30, alignItems: 'center' }}>
              <Text
                style={{
                  color: theme === 'light' ? '#000' : '#fff',
                  fontSize: 16,
                }}
              >
                No articles available.
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}
