'use client';
import { useState } from 'react';

export default function Page() {
  const [loading, setLoading] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleRender = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/render', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Render failed');
      setVideoUrl(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal render');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="p-8">
      <button
        onClick={handleRender}
        disabled={loading}
        className="bg-black text-white px-4 py-2 rounded disabled:opacity-50"
      >
        {loading ? 'Merender...' : 'Render Video'}
      </button>
      {error && <p className="text-red-500 mt-2">{error}</p>}
      {videoUrl && (
        <div className="mt-6">
          <video src={videoUrl} controls className="w-full max-w-2xl" />
          <a
            href={videoUrl}
            download="code-typing.mp4"
            className="mt-2 inline-block bg-blue-600 text-white px-4 py-2 rounded"
          >
            Download Video
          </a>
        </div>
      )}
    </main>
  );
}
