'use client';
import { useState } from 'react';

const MAX = 5000;

export default function Page() {
  const [loading, setLoading] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [fileName, setFileName] = useState('');

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFileName(f.name);
    setCode((await f.text()).slice(0, MAX));
    setVideoUrl(null);
  };

  const handleRender = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/render', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ code }),
      });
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
    <main className="p-8 max-w-2xl">
      <label className="block mb-2 font-semibold">File kode yang mau dirender</label>
      <input
        type="file"
        accept=".ts,.tsx,.js,.jsx,.json,.css,.html,.md,.txt"
        onChange={onFile}
        className="mb-4"
      />
      {fileName && (
        <p className="text-sm text-gray-600 mb-2">
          {fileName} · {code.length} karakter{code.length >= MAX ? ` (dipotong ke ${MAX})` : ''}
        </p>
      )}
      {code && (
        <pre className="bg-[#0d1117] text-[#c9d1d9] text-sm p-4 rounded overflow-auto max-h-80 whitespace-pre">
          {code}
        </pre>
      )}
      <div className="mt-4">
        <button
          onClick={handleRender}
          disabled={loading}
          className="bg-black text-white px-4 py-2 rounded disabled:opacity-50"
        >
          {loading ? 'Merender...' : code ? 'Render File Ini' : 'Render Contoh'}
        </button>
      </div>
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
