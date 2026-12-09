import { Browser } from '@capacitor/browser';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { FileOpener } from '@capacitor-community/file-opener';

export type UpdateInfo = { version: string; notes: string; url: string };

const REPO = 'PrashPrash-do/fitlife';
const parts = (v: string) => v.split('.').map(Number);
const newer = (a: string, b: string) => {
  const x = parts(a), y = parts(b);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
};

// Finds the newest published version (tags like v3.2.0); returns it only if it is newer than this app.
export async function checkForUpdate(current: string): Promise<UpdateInfo | null> {
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}/releases?per_page=15`, { headers: { Accept: 'application/vnd.github+json' } });
    if (!r.ok) return null;
    let best: UpdateInfo | null = null;
    for (const rel of await r.json()) {
      const m = /^v(\d+\.\d+\.\d+)$/.exec(rel.tag_name || '');
      const apk = (rel.assets || []).find((a: any) => /\.apk$/i.test(a.name));
      if (rel.draft || rel.prerelease || !m || !apk) continue;
      if (!best || newer(m[1], best.version)) best = { version: m[1], notes: String(rel.body || '').split('\n')[0].slice(0, 140), url: apk.browser_download_url };
    }
    return best && newer(best.version, current) ? best : null;
  } catch {
    return null;
  }
}

// Downloads the new APK and opens Android's installer. Installing over the old app replaces it (same signing key).
// If anything fails, the download link opens in the browser instead.
export async function installUpdate(info: UpdateInfo, onProgress: (pct: number) => void): Promise<'installer' | 'browser'> {
  let listener: { remove: () => Promise<void> } | undefined;
  try {
    listener = await Filesystem.addListener('progress', (e) => {
      if (e.contentLength > 0) onProgress(Math.min(100, Math.round((e.bytes / e.contentLength) * 100)));
    });
    const res = await Filesystem.downloadFile({ url: info.url, path: 'ProFit-AI-update.apk', directory: Directory.Cache, progress: true });
    if (!res.path) throw new Error('download failed');
    await FileOpener.open({ filePath: res.path, contentType: 'application/vnd.android.package-archive', openWithDefault: true });
    return 'installer';
  } catch {
    await Browser.open({ url: info.url });
    return 'browser';
  } finally {
    await listener?.remove();
  }
}
