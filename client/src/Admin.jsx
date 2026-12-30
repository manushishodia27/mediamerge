import { useEffect, useState } from 'react';
import { api } from './api';

const money = (n) => `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

export default function Admin({ token, onUpload }) {
  const [ledgers, setLedgers] = useState([]);
  const [message, setMessage] = useState('');
  const load = () => api('/royalty', { token }).then(setLedgers).catch((e) => setMessage(e.message));
  useEffect(() => { load(); }, []);

  async function submit(event, work, done) {
    event.preventDefault();
    const form = event.target;
    setMessage('Working...');
    try {
      await work(new FormData(form));
      setMessage(done);
    } catch (e) {
      setMessage(e.message);
    }
  }

  return (
    <>
      <h2>Creator royalty ledger</h2>
      <form onSubmit={(e) => submit(e, async (f) => {
        await api('/royalty/settle', { token, body: Object.fromEntries(f) });
        await load();
      }, 'Settlement complete')}>
        <input name="period" type="month" defaultValue="2026-11" required />
        <input name="pool" type="number" min="1" step="0.01" defaultValue="50000" required />
        <button>Run settlement</button>
      </form>
      {ledgers.map((l) => (
        <table key={l.period}>
          <caption>{l.period}: pool {money(l.pool)}, {l.total_hours.toLocaleString('en-US')} stream hours</caption>
          <thead><tr><th>Asset ID</th><th>Creator</th><th>Stream hours</th><th>Share</th><th>Net royalty</th></tr></thead>
          <tbody>
            {l.lines.map((x) => (
              <tr key={x.asset_id}>
                <td>{x.asset_id}</td><td>{x.creator}</td><td>{x.hours.toLocaleString('en-US')}</td>
                <td>{x.share_pct}%</td><td>{money(x.royalty)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ))}
      <h2>Add asset</h2>
      <form onSubmit={(e) => submit(e, async (form) => {
        await api('/catalog', { token, form });
        onUpload();
      }, 'Asset added')}>
        <input name="asset_id" placeholder="ID, e.g. FILM-500" required />
        <input name="title" placeholder="Title" required />
        <input name="category" placeholder="Category" required />
        <input name="creator" placeholder="Creator" required />
        <input name="territories" placeholder="IN,US or *" required />
        <label>From <input name="licence_start" type="date" required /></label>
        <label>To <input name="licence_end" type="date" required /></label>
        <input name="file" type="file" accept="video/*,audio/*" required />
        <button>Upload and encrypt</button>
      </form>
      <p role="status">{message}</p>
    </>
  );
}
