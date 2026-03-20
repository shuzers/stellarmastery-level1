import { useState, useEffect } from 'react';
import { useStellar } from '../context/StellarContext';

function truncate(str) {
  if (!str || str.length < 12) return str || '—';
  return `${str.slice(0, 6)}…${str.slice(-4)}`;
}

function formatDate(iso) {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  } catch { return iso; }
}

function getBadgeClass(type) {
  if (type === 'payment') return 'payment';
  if (type === 'create_account') return 'create';
  return 'other';
}

function getTypeLabel(type) {
  const labels = {
    payment: 'Payment',
    create_account: 'Create',
    path_payment_strict_receive: 'Swap',
    path_payment_strict_send: 'Swap',
    manage_sell_offer: 'Offer',
    manage_buy_offer: 'Offer',
    change_trust: 'Trust',
    set_options: 'Options',
  };
  return labels[type] || type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function TransactionHistory() {
  const { publicKey, fetchTransactions } = useStellar();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading]           = useState(false);
  const [error, setError]               = useState(null);

  useEffect(() => {
    if (!publicKey) { setTransactions([]); return; }
    let cancelled = false;
    const load = async () => {
      setLoading(true); setError(null);
      try {
        const txs = await fetchTransactions(publicKey);
        if (!cancelled) setTransactions(txs);
      } catch (e) {
        if (!cancelled) setError(e.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [publicKey, fetchTransactions]);

  const handleRefresh = async () => {
    if (!publicKey) return;
    setLoading(true); setError(null);
    try {
      const txs = await fetchTransactions(publicKey);
      setTransactions(txs);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };

  return (
    <section className="history-card">
      <div className="history-header">
        <div>
          <h2 className="card-title">Transaction History</h2>
          <p className="card-subtitle">Your recent wallet activity on the ledger.</p>
        </div>
        {publicKey && (
          <button className="btn-outline" onClick={handleRefresh} disabled={loading}>
            {loading ? <span className="spinner-dark" /> : <><span className="material-symbols-outlined" style={{ fontSize: 16 }}>refresh</span> Refresh</>}
          </button>
        )}
      </div>

      {!publicKey && (
        <div className="empty-state">
          <div className="icon">📋</div>
          Connect your wallet to view transaction history
        </div>
      )}

      {publicKey && loading && transactions.length === 0 && (
        <div className="loading-state">
          <span className="spinner-dark" /> Loading transactions…
        </div>
      )}

      {error && <div className="feedback error">{error}</div>}

      {!loading && !error && publicKey && transactions.length === 0 && (
        <div className="empty-state">
          <div className="icon">📭</div>
          No transactions found
        </div>
      )}

      {transactions.length > 0 && (
        <div style={{ overflowX: 'auto' }}>
          <table className="tx-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Sender / Receiver</th>
                <th>Amount</th>
                <th>Hash</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((tx) => {
                const isOut = tx.from === publicKey;
                const amountClass = tx.amount
                  ? (isOut ? 'tx-amount-out' : 'tx-amount-in')
                  : 'tx-amount-neutral';
                const amountDisplay = tx.amount
                  ? `${isOut ? '−' : '+'} ${parseFloat(tx.amount).toFixed(2)} XLM`
                  : '—';

                return (
                  <tr key={tx.id}>
                    <td style={{ whiteSpace: 'nowrap', fontSize: '0.78rem' }}>{formatDate(tx.createdAt)}</td>
                    <td>
                      <span className={`tx-badge ${getBadgeClass(tx.type)}`}>{getTypeLabel(tx.type)}</span>
                    </td>
                    <td style={{ fontSize: '0.83rem', fontFamily: 'monospace' }}>
                      {isOut
                        ? <span title={tx.to}>To: {truncate(tx.to)}</span>
                        : <span title={tx.from}>From: {truncate(tx.from)}</span>
                      }
                    </td>
                    <td className={amountClass}>{amountDisplay}</td>
                    <td>
                      <a
                        className="tx-hash-code"
                        href={`https://stellar.expert/explorer/testnet/tx/${tx.txHash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={tx.txHash}
                      >
                        {truncate(tx.txHash)}
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
