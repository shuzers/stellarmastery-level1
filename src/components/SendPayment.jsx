import { useState } from 'react';
import { useStellar } from '../context/StellarContext';

export default function SendPayment() {
  const { publicKey, sendPayment } = useStellar();
  const [destination, setDestination] = useState('');
  const [amount, setAmount]           = useState('');
  const [memo, setMemo]               = useState('');
  const [loading, setLoading]         = useState(false);
  const [feedback, setFeedback]       = useState(null);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!publicKey) { setFeedback({ type: 'error', message: 'Connect your wallet first' }); return; }
    if (!destination.trim()) { setFeedback({ type: 'error', message: 'Enter a recipient address' }); return; }
    if (!amount.trim() || parseFloat(amount) <= 0) { setFeedback({ type: 'error', message: 'Enter a valid amount' }); return; }

    setLoading(true);
    setFeedback(null);
    try {
      const hash = await sendPayment(destination.trim(), amount.trim());
      setFeedback({ type: 'success', message: 'Transaction Submitted', hash });
      setDestination('');
      setAmount('');
      setMemo('');
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setLoading(false);
    }
  };

  // Always rendered (bento layout keeps it visible), but de-emphasised when tab not active
  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">Send Payment</h2>
        <p className="card-subtitle">Transfer XLM across the network instantly.</p>
      </div>

      <form className="form-stack" onSubmit={handleSend}>
        <div className="input-group">
          <label className="field-label" htmlFor="send-dest">Recipient Address</label>
          <input
            id="send-dest"
            className="input-field"
            type="text"
            placeholder="G…"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            disabled={loading}
          />
        </div>

        <div className="input-row">
          <div className="input-group">
            <label className="field-label" htmlFor="send-amount">Amount (XLM)</label>
            <input
              id="send-amount"
              className="input-field"
              type="number"
              step="any"
              min="0"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={loading}
            />
          </div>
          <div className="input-group">
            <label className="field-label" htmlFor="send-memo">Memo (Optional)</label>
            <input
              id="send-memo"
              className="input-field"
              type="text"
              placeholder="ID or message"
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              disabled={loading}
            />
          </div>
        </div>

        <button
          type="submit"
          className="btn-primary"
          disabled={loading || !publicKey}
        >
          {loading ? (
            <><span className="spinner" /> Sending…</>
          ) : (
            <><span className="material-symbols-outlined" style={{ fontSize: 18 }}>send</span> Send Transaction</>
          )}
        </button>
      </form>

      {/* Success feedback */}
      {feedback?.type === 'success' && (
        <div className="feedback success">
          <div className="feedback-icon">
            <span className="material-symbols-outlined">check</span>
          </div>
          <div>
            <p className="feedback-label">{feedback.message}</p>
            {feedback.hash && (
              <p className="feedback-hash">
                Hash:{' '}
                <a
                  href={`https://stellar.expert/explorer/testnet/tx/${feedback.hash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {feedback.hash.slice(0, 8)}…{feedback.hash.slice(-8)} ↗
                </a>
              </p>
            )}
          </div>
        </div>
      )}

      {/* Error feedback */}
      {feedback?.type === 'error' && (
        <div className="feedback error">{feedback.message}</div>
      )}

      {/* Not connected warning */}
      {!publicKey && (
        <div className="feedback warning" style={{ marginTop: 16 }}>
          Connect your wallet to send payments.
        </div>
      )}
    </div>
  );
}
