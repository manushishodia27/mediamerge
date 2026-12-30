import { useCallback, useEffect, useState } from 'react';
import { api } from './api';
import VideoPlayer from './VideoPlayer';
import Admin from './Admin';

const day = (d) => new Date(d).toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });

export default function App() {
  const [session, setSession] = useState(() => JSON.parse(sessionStorage.getItem('mm') || 'null'));
  const [assets, setAssets] = useState([]);
  const [playing, setPlaying] = useState(null);
  const [message, setMessage] = useState('');
  const token = session?.token;

  const logout = () => { sessionStorage.clear(); setSession(null); setPlaying(null); setMessage(''); };
  const load = useCallback(() => {
    if (token) api('/catalog', { token }).then(setAssets).catch(logout);
  }, [token]);
  useEffect(load, [load]);

  async function login(event) {
    event.preventDefault();
    try {
      const res = await api('/auth/login', { body: Object.fromEntries(new FormData(event.target)) });
      sessionStorage.setItem('mm', JSON.stringify(res));
      setSession(res);
      setMessage('');
    } catch (e) { setMessage(e.message); }
  }

  async function play(asset) {
    setPlaying(null);
    setMessage('');
    try {
      const stream = await api('/stream/authorize', { token, body: { assetId: asset.asset_id } });
      setPlaying({ asset, stream });
      window.scrollTo(0, 0);
    } catch (e) { setMessage(`Access denied for ${asset.title}: ${e.message}`); }
  }

  if (!session) {
    return (
      <main className="login">
        <h1>MediaMerge</h1>
        <p>Digital Asset Management &amp; DRM Portal</p>
        <form onSubmit={login}>
          <input name="email" type="email" placeholder="Email" required />
          <input name="password" type="password" placeholder="Password" required />
          <button>Log in</button>
        </form>
        <p className="error">{message}</p>
      </main>
    );
  }

  return (
    <>
      <nav>
        <b>MediaMerge | Digital Asset Management &amp; DRM Portal</b>
        <span>Logged in as: {session.user.email} ({session.user.country}) <button onClick={logout}>Log out</button></span>
      </nav>
      <main>
        {playing && <VideoPlayer {...playing} token={token} onClose={() => setPlaying(null)} />}
        {message && <p className="error" role="alert">{message}</p>}
        <h2>Featured Premium Media Catalog</h2>
        <table>
          <thead><tr><th>Asset Title</th><th>Category</th><th>Territories</th><th>Licence Window</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {assets.map((a) => (
              <tr key={a.asset_id}>
                <td>{a.title}</td>
                <td>{a.category}</td>
                <td>{a.allowed_territories.includes('*') ? 'Worldwide' : a.allowed_territories.join(', ')}</td>
                <td>{day(a.licence_start)} – {day(a.licence_end)}</td>
                <td className={a.status === 'Active License' ? 'ok' : 'error'}>{a.status}</td>
                <td><button onClick={() => play(a)}>Stream (Encrypted)</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {session.user.role === 'admin' && <Admin token={token} onUpload={load} />}
      </main>
    </>
  );
}
