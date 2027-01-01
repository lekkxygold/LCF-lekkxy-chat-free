
import React, { useState } from 'react';
import { supabase } from './supabaseClient';

const CLOUD_NAME = 'xis4bzwm';
const UPLOAD_PRESET = 'lcf_hub_unsigned';

const REEL_IDS = [
  '0a0c2ad4-dcc0-4663-849b-15db56d5cf4a',
  'd97debd2-eb12-4416-939e-db6c6a090f0f',
  '99605871-48a0-4564-b8a1-b3aeb25b892d',
  'cdf1e439-80fc-4d5b-9c2e-4e19c08bff30'
];

function base64ToBlob(dataUrl) {
  const base64 = dataUrl.split(',')[1];

  if (!base64) {
    throw new Error('Invalid Base64 video data.');
  }

  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  return new Blob([bytes], { type: 'video/mp4' });
}

export default function ReelMigrationTool() {
  const [busy, setBusy] = useState(false);
  const [logs, setLogs] = useState([]);
  const [completed, setCompleted] = useState(0);

  const log = (message) => {
    setLogs(previous => [...previous, message]);
  };

  const startMigration = async () => {
    if (busy) return;

    if (!window.confirm(
      'Start migrating the four Base64 Reels to Cloudinary?'
    )) return;

    setBusy(true);
    setLogs([]);
    setCompleted(0);

    try {
      const { data: reels, error } = await supabase
        .from('reels')
        .select('id, url')
        .in('id', REEL_IDS);

      if (error) throw error;

      if (!reels || reels.length !== REEL_IDS.length) {
        throw new Error(
          `Expected 4 Reels, but found ${reels?.length || 0}.`
        );
      }

      for (const reel of reels) {
        log(`Starting Reel: ${reel.id}`);

        if (!reel.url?.startsWith('data:video/mp4;base64,')) {
          log(`SKIPPED: Reel ${reel.id} is not Base64 video data.`);
          continue;
        }

        const videoBlob = base64ToBlob(reel.url);

        log(
          `Preparing video: ${(videoBlob.size / 1024 / 1024).toFixed(2)} MB`
        );

        const formData = new FormData();

        formData.append('file', videoBlob, `${reel.id}.mp4`);
        formData.append('upload_preset', UPLOAD_PRESET);
        formData.append('folder', 'lcf-reels');
        formData.append('public_id', `reel_${reel.id}`);

        const response = await fetch(
          `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/video/upload`,
          {
            method: 'POST',
            body: formData
          }
        );

        const uploaded = await response.json();

        if (!response.ok || !uploaded.secure_url) {
          throw new Error(
            `Cloudinary upload failed for ${reel.id}: ${
              uploaded.error?.message || response.statusText
            }`
          );
        }

        if (
          uploaded.resource_type !== 'video' ||
          !uploaded.secure_url.startsWith('https://res.cloudinary.com/')
        ) {
          throw new Error(`Cloudinary verification failed for ${reel.id}.`);
        }

        log(`Cloudinary upload verified: ${reel.id}`);

        const { data: updated, error: updateError } = await supabase
          .from('reels')
          .update({ url: uploaded.secure_url })
          .eq('id', reel.id)
          .select('id, url')
          .single();

        if (updateError) throw updateError;

        if (updated.url !== uploaded.secure_url) {
          throw new Error(`Database URL verification failed for ${reel.id}.`);
        }

        setCompleted(previous => previous + 1);
        log(`SUCCESS: Reel ${reel.id} migrated.`);
      }

      log('Migration process finished.');
    } catch (error) {
      log(`ERROR: ${error.message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6 rounded-xl bg-slate-900 text-white">
      <h2 className="text-xl font-bold mb-2">
        LCF Hub Reel Migration
      </h2>

      <p className="text-sm text-slate-300 mb-4">
        Transfer existing Base64 videos from Supabase to Cloudinary.
      </p>

      <div className="mb-4">
        Migration progress: {completed} / 4
      </div>

      <button
        onClick={startMigration}
        disabled={busy}
        className="px-5 py-3 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
      >
        {busy ? 'Migrating...' : 'Start Reel Migration'}
      </button>

      <div className="mt-5 space-y-2 text-sm break-all">
        {logs.map((entry, index) => (
          <p key={index}>{entry}</p>
        ))}
      </div>
    </div>
  );
}
