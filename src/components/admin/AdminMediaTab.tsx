import { useEffect, useState, type ChangeEvent } from 'react';
import { Check, Copy, Trash2, Upload } from 'lucide-react';
import type { MediaAsset } from '../../types';
import { api } from '../../lib/api';
import { ResilientImage } from '../ResilientImage';

export function AdminMediaTab({ canEdit }: { canEdit: boolean }) {
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadMedia = async () => {
    setLoading(true);
    try {
      const res = await api.getMedia();
      setMedia(res.media);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'মিডিয়া লোড করা যায়নি');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadMedia();
  }, []);

  const handleUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !canEdit) return;
    setUploading(true);
    setError(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('ফাইল পড়া যায়নি'));
        reader.readAsDataURL(file);
      });
      await api.uploadMedia({
        filename: file.name,
        dataUrl,
        mimeType: file.type,
      });
      await loadMedia();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'আপলোড ব্যর্থ হয়েছে');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (m: MediaAsset) => {
    if (!canEdit) return;
    if (!window.confirm(`"${m.filename}" মুছে ফেলতে চান?`)) return;
    try {
      await api.deleteMedia(m.id);
      await loadMedia();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'মুছে ফেলা যায়নি');
    }
  };

  const copyUrl = async (m: MediaAsset) => {
    await navigator.clipboard.writeText(m.url);
    setCopiedId(m.id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#56351E]">মিডিয়া লাইব্রেরি</h2>
          <p className="text-sm text-[#7A5840]">পণ্য ও ব্যানারের ছবি আপলোড এবং পরিচালনা করুন</p>
        </div>
        {canEdit && (
          <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#244D35] hover:bg-[#1B3B28] text-xs font-semibold text-[#FFF8ED] cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>{uploading ? 'আপলোড হচ্ছে...' : 'ছবি আপলোড করুন'}</span>
            <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
          </label>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-2.5">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-sm text-[#7A5840] py-8">মিডিয়া লোড হচ্ছে...</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {media.map((m) => (
            <div key={m.id} className="bg-white border border-[#E8D9C5] rounded-xl overflow-hidden flex flex-col">
              <div className="aspect-[4/3] bg-[#FAF0DF]">
                <ResilientImage src={m.url} alt={m.filename} className="w-full h-full object-cover" />
              </div>
              <div className="p-3.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#56351E] truncate">{m.filename}</p>
                  <p className="text-[11px] font-mono text-[#7A5840] truncate">{m.url}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => copyUrl(m)}
                    title="URL কপি করুন"
                    className="p-1.5 rounded-md border border-[#E8D9C5] text-[#56351E] hover:bg-[#FAF0DF] cursor-pointer"
                  >
                    {copiedId === m.id ? <Check className="w-3.5 h-3.5 text-[#244D35]" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                  {canEdit && m.source !== 'seeded' && (
                    <button
                      type="button"
                      onClick={() => handleDelete(m)}
                      title="মুছে ফেলুন"
                      className="p-1.5 rounded-md border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
