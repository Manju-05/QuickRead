import { NewsDeck } from '@/components/NewsDeck';
import { MOCK_NEWS } from '@/data/mockNews';
import { FeedResponse } from '@/types/news';

export default function Home() {
  const initialFeed: FeedResponse = {
    items: MOCK_NEWS,
    source: 'curated',
    generatedAt: '2026-12-30T09:00:00.000Z',
    dailyCap: MOCK_NEWS.length,
    llmEnabled: false,
  };

  return <NewsDeck initialFeed={initialFeed} />;
}
