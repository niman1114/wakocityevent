import { ImageResponse } from 'next/og';

export const alt = '和光市のイベント情報 | Wako Events';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const BADGE = '埼玉県和光市';
const TITLE1 = '和光市の';
const TITLE2 = 'イベント情報';
const SUB = 'マルシェ・コンサート・子育て・お祭りを毎日更新！';
const DOMAIN = 'wakocityevent.vercel.app';

// 日本語を描画するため、必要な文字だけGoogle Fontsから取得（サブセット）
async function loadGoogleFont(font: string, weight: number, text: string) {
    const url = `https://fonts.googleapis.com/css2?family=${font}:wght@${weight}&text=${encodeURIComponent(text)}`;
    const css = await (await fetch(url)).text();
    const resource = css.match(/src: url\((.+?)\) format\(/);
    if (resource) {
        const res = await fetch(resource[1]);
        if (res.status === 200) return await res.arrayBuffer();
    }
    throw new Error('failed to load font');
}

export default async function OgImage() {
    const allText = BADGE + TITLE1 + TITLE2 + SUB + DOMAIN;
    const [regular, bold] = await Promise.all([
        loadGoogleFont('Noto+Sans+JP', 500, allText),
        loadGoogleFont('Noto+Sans+JP', 800, allText),
    ]);

    return new ImageResponse(
        (
            <div
                style={{
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    justifyContent: 'center',
                    background: 'linear-gradient(120deg, #f59e0b 0%, #f97316 55%, #e11d48 100%)',
                    padding: '72px 80px',
                    color: 'white',
                    fontFamily: 'Noto Sans JP',
                    position: 'relative',
                    overflow: 'hidden',
                }}
            >
                {/* 装飾の円（右上と左下に大きな淡い円） */}
                <div
                    style={{
                        position: 'absolute',
                        width: 560,
                        height: 560,
                        borderRadius: '50%',
                        background: 'rgba(255,255,255,0.14)',
                        top: -220,
                        right: -140,
                    }}
                />
                <div
                    style={{
                        position: 'absolute',
                        width: 380,
                        height: 380,
                        borderRadius: '50%',
                        background: 'rgba(255,255,255,0.10)',
                        bottom: -200,
                        left: -100,
                    }}
                />
                <div
                    style={{
                        display: 'flex',
                        background: 'white',
                        color: '#ea580c',
                        fontSize: 34,
                        fontWeight: 800,
                        padding: '10px 28px',
                        borderRadius: 999,
                        marginBottom: 28,
                    }}
                >
                    {BADGE}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', fontWeight: 800, lineHeight: 1.08 }}>
                    <div style={{ fontSize: 118 }}>{TITLE1}</div>
                    <div style={{ fontSize: 148 }}>{TITLE2}</div>
                </div>
                <div style={{ fontSize: 38, fontWeight: 500, marginTop: 30, opacity: 0.97 }}>{SUB}</div>
                <div
                    style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        width: '100%',
                        marginTop: 'auto',
                        fontSize: 28,
                        fontWeight: 500,
                        opacity: 0.9,
                    }}
                >
                    <div>{DOMAIN}</div>
                    <div>毎日更新</div>
                </div>
            </div>
        ),
        {
            ...size,
            fonts: [
                { name: 'Noto Sans JP', data: regular, weight: 500, style: 'normal' },
                { name: 'Noto Sans JP', data: bold, weight: 800, style: 'normal' },
            ],
        }
    );
}
