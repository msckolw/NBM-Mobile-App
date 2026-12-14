import { useCallback, useEffect, useState } from "react";
import { View, FlatList, ActivityIndicator } from "react-native";
import { getNews } from "../../../api/news";
import NewsCard from "../components/NewsCard";
import { devLog } from "../../../utils/devLog";


export default function SwipeFeedScreen() {
  const [articles, setArticles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  devLog("ArticlesFromSwipe:", articles)

  const loadNews = useCallback(async () => {
    try {
      const response = await getNews(page);
      devLog("API_RESPONSE:", response);
      setArticles(response.articles || []);
      setTotalPages(response.totalPages);
    } catch (err) {
      devLog("ERROR:", err);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadNews();
  }, [loadNews]);

  const loadMore = () => {
    if (page < totalPages) {
      setPage((p) => p + 1);
    }
  };

  if (loading && page === 1) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  const renderItem = ({item}: {item: any}) => {
    return <NewsCard article={item} />;
  };

  return (
    <FlatList
      data={articles}
      pagingEnabled
      showsVerticalScrollIndicator={false}
      keyExtractor={(item) => item._id}
      renderItem = {renderItem}
      onEndReached={loadMore}
      onEndReachedThreshold={0.5}
    />
  );
}
