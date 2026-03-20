import { useState } from 'react';
import { useStellar } from '../context/StellarContext';

function truncate(str) {
  if (!str || str.length < 16) return str;
  return `${str.slice(0, 8)}…${str.slice(-8)}`;
}

export default function BalanceChecker() {
  const { fetchBalance } = useStellar();
  const [address, setAddress]   = useState('');
  const [loading, setLoading]   = useState(false);
  const [accounts, setAccounts] = useState([]);

  const handleCheck = async (e) => {
    e.preventDefault();
    const addr = address.trim();
    if (!addr) return;
    if (accounts.some((a) => a.address === addr)) return;

    setLoading(true);
    try {
      const bal = await fetchBalance(addr);
      setAccounts((prev) => [{ address: addr, balance: bal, time: new Date() }, ...prev]);
    } catch (err) {
      setAccounts((prev) => [{ address: addr, error: err.message, time: new Date() }, ...prev]);
    } finally {
      setLoading(false);
      setAddress('');
    }
  };

  const removeAccount = (addr) =>
    setAccounts((prev) => prev.filter((a) => a.address !== addr));

  function timeAgo(date) {
    const secs = Math.floor((new Date() - date) / 1000);
    if (secs < 60) return 'just now';
    if (secs < 3600) return `${Math.floor(secs / 60)} min ago`;
    return `${Math.floor(secs / 3600)} hr ago`;
  }

  return (
    <div className="card-alt">
      <div className="card-header">
        <h3 className="card-title" style={{ fontSize: '1.1rem' }}>
          <span className="material-symbols-outlined" style={{ verticalAlign: 'middle', marginRight: 6, fontSize: 20 }}>search</span>
          Balance Checker
        </h3>
      </div>

      <form className="fetch-row" onSubmit={handleCheck}>
        <div className="input-group">
          <label className="field-label" htmlFor="balance-addr">Stellar Address</label>
          <input
            id="balance-addr"
            className="input-field"
            type="text"
            placeholder="Input any Stellar address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            disabled={loading}
          />
        </div>
        <button
          type="submit"
          className="btn-fetch"
          disabled={loading || !address.trim()}
          style={{ marginTop: 22 }}
        >
          {loading ? <span className="spinner-dark" /> : 'Fetch'}
        </button>
      </form>

      {accounts.length > 0 && (
        <div className="balance-list">
          <p className="balance-list-header">Recent Checks</p>
          {accounts.map((acc) => (
            <div className="balance-item" key={acc.address}>
              <div>
                <div className="balance-item-addr" title={acc.address}>{truncate(acc.address)}</div>
                <div className="balance-item-time">{timeAgo(acc.time)}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {acc.error ? (
                  <span className="balance-item-error">{acc.error}</span>
                ) : (
                  <span className="balance-item-amount">
                    {parseFloat(acc.balance).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} XLM
                  </span>
                )}
                <button className="balance-remove-btn" onClick={() => removeAccount(acc.address)} title="Remove">×</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {accounts.length === 0 && (
        <div className="empty-state">
          <div className="icon">🏦</div>
          Enter any Stellar address to check its balance
        </div>
      )}
    </div>
  );
}
