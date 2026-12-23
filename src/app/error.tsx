'use client';

import { useEffect, useState } from 'react';

// 毎日再デプロイされるため、ホーム画面アプリで古い画面を開いたまま操作すると
// 古いJSチャンク/RSC取得に失敗して白画面になることがある。
// その場合は一度だけ自動で再読み込みして最新版を取り直す（ループ防止つき）。
const RELOAD_KEY = 'wako:errorReloadAt';
const RELOAD_COOLDOWN_MS = 30_000;

export default function ErrorPage({ error }: { error: Error & { digest?: string } }) {
    const [reloading, setReloading] = useState(true);

    useEffect(() => {
        console.error(error);
        let shouldReload = true;
        try {
            const last = Number(sessionStorage.getItem(RELOAD_KEY) || 0);
            if (Date.now() - last < RELOAD_COOLDOWN_MS) {
                shouldReload = false;
            } else {
                sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
            }
        } catch {
            // sessionStorageが使えない環境では一度だけ再読み込みを試みる
        }
        if (shouldReload) {
            window.location.reload();
        } else {
            setReloading(false);
        }
    }, [error]);

    return (
        <main className="min-h-screen bg-[#FFFBF4] text-gray-900 font-sans flex items-center justify-center px-6">
            <div className="text-center max-w-sm">
                <div className="text-5xl mb-4" aria-hidden="true">☀️</div>
                <h1 className="text-xl font-bold mb-2">読み込みに失敗しました</h1>
                <p className="text-sm text-gray-500 mb-6">
                    {reloading
                        ? '最新の内容を取り直しています…'
                        : '通信環境を確認して、もう一度お試しください。'}
                </p>
                {!reloading && (
                    <button
                        onClick={() => window.location.reload()}
                        className="px-6 py-2.5 rounded-full bg-orange-500 text-white text-sm font-medium shadow-sm shadow-orange-200"
                    >
                        再読み込みする
                    </button>
                )}
            </div>
        </main>
    );
}
