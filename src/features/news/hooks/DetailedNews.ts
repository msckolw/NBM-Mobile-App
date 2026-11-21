import {useCallback, useEffect, useState} from 'react';
import {getArticle} from '../../../api/news';
import {devLog} from '../../../utils/devLog';

export const useDetailedNews = (id?: string) => {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchDetailedNews = useCallback(async (articleId: string) => {
    try {
      setLoading(true);
      setError(null);
      const res = await getArticle(articleId);
      if (res !== null) {
        setData(res);
      }
    } catch (err) {
      devLog('Error from Api:', err);
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }

    fetchDetailedNews(id);
  }, [id, fetchDetailedNews]);

  return {data, error, loading};
};
