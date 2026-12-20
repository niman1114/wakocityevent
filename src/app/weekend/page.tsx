import type { Metadata } from 'next';
import { DateListPage } from '@/components/DateListPage';

const SITE_URL = 'https://wakocityevent.vercel.app';
const TITLE = '和光市のイベント 今週末｜マルシェ・お祭り・子育て・コンサート';
const DESCRIPTION =
    '今週末（土・日）に和光市で開催されるマルシェ・お祭り・コンサート・子育てイベントを日付順に一覧。サンアゼリア・和光樹林公園・図書館・駅前マルシェなどの公式情報を毎日自動で集めて更新しています。週末のおでかけ探しに。';

// 毎日中身が入れ替わるため動的レンダリング
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
    title: { absolute: TITLE },
    description: DESCRIPTION,
    alternates: { canonical: '/weekend' },
    openGraph: {
        title: TITLE,
        description: DESCRIPTION,
        url: `${SITE_URL}/weekend`,
        type: 'website',
    },
    twitter: {
        card: 'summary_large_image',
        title: TITLE,
        description: DESCRIPTION,
    },
};

export default function WeekendPage() {
    return <DateListPage kind="weekend" />;
}
