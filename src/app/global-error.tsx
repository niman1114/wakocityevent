'use client';

import { useEffect } from 'react';

// ルートレイアウト自体で失敗した場合の最終防衛線。白画面のままにしない。
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
    useEffect(() => {
        console.error(error);
        try {
            const last = Number(sessionStorage.getItem('wako:errorReloadAt') || 0);
            if (Date.now() - last >= 30_000) {
                sessionStorage.setItem('wako:errorReloadAt', String(Date.now()));
                window.location.reload();
            }
        } catch {
            // 何もしない（下のボタンで手動再読み込みできる）
        }
    }, [error]);

    return (
        <html lang="ja">
            <body style={{ fontFamily: 'sans-serif', background: '#FFFBF4', color: '#111827' }}>
                <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
                    <div style={{ textAlign: 'center' }}>
                        <h1 style={{ fontSize: 20 }}>読み込みに失敗しました</h1>
                        <p style={{ fontSize: 14, color: '#6b7280' }}>通信環境を確認して、もう一度お試しください。</p>
                        <button
                            onClick={() => window.location.reload()}
                            style={{
                                padding: '10px 24px',
                                borderRadius: 9999,
                                border: 'none',
                                background: '#f97316',
                                color: '#fff',
                                fontSize: 14,
                                fontWeight: 500,
                            }}
                        >
                            再読み込みする
                        </button>
                    </div>
                </main>
            </body>
        </html>
    );
}
