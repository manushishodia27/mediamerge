import { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import { api } from './api';

// Plays AES-128 encrypted HLS. The key is fetched with the 60-second stream token.
export default function VideoPlayer({ asset, stream, token, onClose }) {
  const video = useRef(null);
  const [status, setStatus] = useState('Loading...');

  useEffect(() => {
    const el = video.current;
    const url = `${stream.manifest}?token=${encodeURIComponent(stream.token)}`;
    let hls;
    if (Hls.isSupported()) {
      // Load the whole short clip at once, while the token is still valid.
      hls = new Hls({ maxBufferLength: 120 });
      hls.on(Hls.Events.ERROR, (e, data) => data.fatal && setStatus(`Playback error: ${data.details}`));
      hls.on(Hls.Events.MANIFEST_PARSED, () => el.play().catch(() => setStatus('Press play')));
      hls.loadSource(url);
      hls.attachMedia(el);
    } else {
      el.src = url; // Safari plays HLS natively
    }
    const beat = setInterval(() => {
      if (!el.paused && !el.ended) api('/stream/heartbeat', { token, body: { assetId: asset.asset_id } }).catch(() => {});
    }, 5000);
    return () => { clearInterval(beat); hls?.destroy(); };
  }, [asset, stream, token]);

  return (
    <section className="player">
      <header>
        <b>{asset.title}</b>
        <button onClick={onClose}>Close</button>
      </header>
      <video ref={video} controls muted playsInline onPlaying={() => setStatus('Playing encrypted stream')} />
      <small>{status}</small>
    </section>
  );
}
