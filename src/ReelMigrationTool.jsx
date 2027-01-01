import React, { useState } from 'react';
import { supabase } from './supabaseClient';

const CLOUD_NAME = 'xis4bzwm';
const UPLOAD_PRESET = 'lcf_hub_unsigned';

const TARGET_REELS = [
  '0a0c2ad4-dcc0-4663-849b-15db56d5cf4a',
  'd97debd2-eb12-4416-939e-db6c6a090f0f',
  '99605871-48a0-4564-b8a1-b3aeb25b892d',
  'cdf1e439-80fc-4d5b-9c2e-4e19c08bff30',
];

function dataUrlToBlob(dataUrl) {
  const prefix = 'data:video/mp4;base64,';
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith(prefix)) {
    throw new Error('The saved source is not a Base64 MP4 video.');
  }
  const encoded = dataUrl.slice(prefix.length);
  const binary = window.atob(encoded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: 'video/mp4' });
}

export default function ReelMigrationTool({ onExit }) {
  const [running, setRunning] = useState(false);
  const [logs, setLogs] = useState([]);
  const [doneIds, setDoneIds] = useState([]);
  const [failed, setFailed] = useState(false);

  const addLog = (message) => setLogs((current) => [...current, message]);

  const migrate = async () => {
    if (running) return;
    const confirmed = window.confirm(
      'Upload the four backed-up MP4 videos to Cloudinary and update only their matching Reel URLs in Supabase?'
    );
    if (!confirmed) return;

    setRunning(true);
    setFailed(false);
    setLogs([]);
    setDoneIds([]);

    try {
      for (const reelId of TARGET_REELS) {
        addLog(`Checking backup for ${reelId}…`);

        const { data: current, error: currentError } = await supabase
          .from('reels')
          .select('id, url')
          .eq('id', reelId)
          .maybeSingle();

        if (currentError) throw new Error(`Reel read failed for ${reelId}: ${currentError.message}`);
        if (!current) throw new Error(`Reel ${reelId} no longer exists.`);

        if (current.url?.startsWith('https://res.cloudinary.com/')) {
          addLog(`Already migrated; skipping ${reelId}.`);
          setDoneIds((ids) => [...ids, reelId]);
          continue;
        }

        if (!current.url?.startsWith('data:video/mp4;base64,')) {
          throw new Error(`Current Reel ${reelId} is neither a Base64 MP4 nor a Cloudinary URL. Stopped safely.`);
        }

        const blob = dataUrlToBlob(current.url);
        addLog(`Uploading ${(blob.size / 1024 / 1024).toFixed(2)} MB for ${reelId}…`);

        const formData = new FormData();
        formData.append('file', blob, `lcf-reel-${reelId}.mp4`);
        formData.append('upload_preset', UPLOAD_PRESET);

        const response = await fetch(
          `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/video/upload`,
          { method: 'POST', body: formData }
        );
        const uploadResult = await response.json().catch(() => ({}));

        if (!response.ok || uploadResult.resource_type !== 'video' || !uploadResult.secure_url) {
          const reason = uploadResult?.error?.message || `HTTP ${response.status}`;
          throw new Error(`Cloudinary upload failed for ${reelId}: ${reason}`);
        }

        const cloudinaryUrl = uploadResult.secure_url;
        if (!cloudinaryUrl.startsWith('https://res.cloudinary.com/xis4bzwm/video/upload/')) {
          throw new Error(`Unexpected Cloudinary URL for ${reelId}; database was not changed.`);
        }

        addLog(`Upload verified. Updating Supabase URL for ${reelId}…`);

        const { data: updated, error: updateError } = await supabase
          .from('reels')
          .update({ url: cloudinaryUrl })
          .eq('id', reelId)
          .select('id, url')
          .single();

        if (updateError) {
          addLog(`Cloudinary URL for recovery: ${cloudinaryUrl}`);
          throw new Error(`Cloudinary upload succeeded, but Supabase update failed for ${reelId}: ${updateError.message}`);
        }
        if (updated?.url !== cloudinaryUrl) {
          addLog(`Cloudinary URL for recovery: ${cloudinaryUrl}`);
          throw new Error(`Could not verify the saved URL for ${reelId}.`);
        }

        setDoneIds((ids) => [...ids, reelId]);
        addLog(`SUCCESS: ${reelId} now points to Cloudinary.`);
      }
      addLog('Migration run finished. Verify playback in LCF Hub before removing the backup.');
    } catch (error) {
      setFailed(true);
      addLog(`STOPPED: ${error.message}`);
    } finally {
      setRunning(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 p-4 text-white sm:p-8">
      <section className="mx-auto max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-[0.2em] text-amber-400">LCF HUB • Admin utility</div>
            <h1 className="mt-2 text-2xl font-bold">Reel video migration</h1>
            <p className="mt-2 text-sm text-slate-300">Move the four Base64 MP4 files to Cloudinary. A separate SQL backup has already been created. Existing Reel IDs and other metadata remain unchanged.</p>
          </div>
          <button type="button" onClick={onExit} disabled={running} className="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 disabled:opacity-50">Exit</button>
        </div>

        <div className="mt-5 rounded-xl border border-slate-700 bg-slate-950 p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-300">Verified database updates</span>
            <strong className="text-amber-300">{doneIds.length} / {TARGET_REELS.length}</strong>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-800">
            <div className="h-full rounded-full bg-amber-400 transition-all" style={{ width: `${(doneIds.length / TARGET_REELS.length) * 100}%` }} />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" onClick={migrate} disabled={running || doneIds.length === TARGET_REELS.length} className="rounded-xl bg-amber-400 px-5 py-3 font-bold text-slate-950 disabled:cursor-not-allowed disabled:opacity-50">
            {running ? 'Migration running…' : doneIds.length === TARGET_REELS.length ? 'All four migrated' : 'Start migration'}
          </button>
          <button type="button" onClick={() => { setLogs([]); setFailed(false); }} disabled={running} className="rounded-xl border border-slate-700 px-4 py-3 text-sm text-slate-200 disabled:opacity-50">Clear log</button>
        </div>

        <div className="mt-5 rounded-xl border border-slate-800 bg-black/30 p-4">
          <h2 className="text-sm font-semibold text-slate-200">Migration log</h2>
          <div className="mt-3 max-h-80 space-y-2 overflow-y-auto break-all text-xs text-slate-300" aria-live="polite">
            {logs.length ? logs.map((entry, index) => <p key={`${index}-${entry}`} className={entry.startsWith('STOPPED:') ? 'text-rose-300' : entry.startsWith('SUCCESS:') ? 'text-emerald-300' : ''}>{entry}</p>) : <p className="text-slate-500">No migration started yet.</p>}
          </div>
        </div>

        {failed && <p className="mt-4 text-sm text-rose-300">Migration stopped safely after an error. Check the log before retrying. Do not delete the backup.</p>}
        <p className="mt-4 text-xs leading-relaxed text-slate-500">Keep the backup table until all four videos play correctly in the live app. Uploads use your unsigned Cloudinary preset; do not share any Cloudinary API secret in this page.</p>
      </section>
    </main>
  );
}
