import { useState, useEffect, useCallback } from 'react';
import { StellarProvider, useStellar } from './context/StellarContext';
import SendPayment from './components/SendPayment';
import BalanceChecker from './components/BalanceChecker';
import TransactionHistory from './components/TransactionHistory';

// ── Dark Mode hook ────────────────────────────────────────────
function useDarkMode() {
  const [dark, setDark] = useState(() => {
    return localStorage.getItem('theme') === 'dark';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    localStorage.setItem('theme', dark ? 'dark' : 'light');
  }, [dark]);

  const toggle = useCallback(() => setDark((d) => !d), []);
  return [dark, toggle];
}

// ── Dark Mode Toggle Button ───────────────────────────────────
function DarkToggle({ dark, onToggle }) {
  return (
    <button
      className="dark-toggle"
      onClick={onToggle}
      title={dark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      aria-label="Toggle dark mode"
    >
      <span className="material-symbols-outlined" style={{ fontSize: 20 }}>
        {dark ? 'light_mode' : 'dark_mode'}
      </span>
    </button>
  );
}

// ── About Page ────────────────────────────────────────────────
function AboutPage() {
  return (
    <div className="about-page">
      <div className="about-hero">
        <div className="about-logo">
          <span className="material-symbols-outlined">hub</span>
        </div>
        <h2 className="about-title">About LumenExchange</h2>
        <p className="about-tagline">A lightweight Stellar Testnet payment dashboard</p>
      </div>

      <div className="about-grid">
        <div className="about-card">
          <span className="material-symbols-outlined about-card-icon">send</span>
          <h3>Send Payments</h3>
          <p>Transfer XLM to any Stellar address on the Testnet instantly using your Freighter wallet.</p>
        </div>
        <div className="about-card">
          <span className="material-symbols-outlined about-card-icon">account_balance</span>
          <h3>Balance Checker</h3>
          <p>Look up the XLM balance of any Stellar public address — no wallet connection required.</p>
        </div>
        <div className="about-card">
          <span className="material-symbols-outlined about-card-icon">history</span>
          <h3>Transaction History</h3>
          <p>View your recent on-chain activity including payments, swaps, and account operations.</p>
        </div>
      </div>

      <div className="about-info-card">
        <p className="about-info-label">BUILT WITH</p>
        <div className="about-tags">
          <span className="about-tag">React + Vite</span>
          <span className="about-tag">Stellar SDK</span>
          <span className="about-tag">Freighter API</span>
          <span className="about-tag">Horizon Testnet</span>
        </div>
      </div>

      <p className="about-note">
        ⚠️ This app runs on the <strong>Stellar Testnet</strong> — no real funds are involved.
        Use the <em>Get Testnet XLM</em> button in the sidebar to fund your test account.
      </p>
    </div>
  );
}

// ── Landing Page ──────────────────────────────────────────────
function LandingPage({ dark, onToggleDark }) {
  const { connecting, connectWallet, error } = useStellar();

  const handleConnect = async () => {
    try { await connectWallet(); } catch { /* handled in context */ }
  };

  return (
    <div className="landing-page">
      {/* dark toggle on landing page too */}
      <button
        className="dark-toggle landing-dark-toggle"
        onClick={onToggleDark}
        title={dark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      >
        <span className="material-symbols-outlined" style={{ fontSize: 20 }}>
          {dark ? 'light_mode' : 'dark_mode'}
        </span>
      </button>

      <div className="landing-card">
        <div className="landing-logo">
          <span className="material-symbols-outlined">hub</span>
        </div>

        <h1 className="landing-title">LumenExchange</h1>
        <p className="landing-subtitle">Powered by Stellar Testnet</p>

        <div className="landing-network-badge">
          <span className="dot" />
          Testnet Active
        </div>

        <div className="landing-divider" />

        <p className="landing-msg">
          Wallet not connected. Connect your Freighter wallet to send payments,
          check balances, and explore your transaction history.
        </p>

        {error && (
          <div className="feedback error" style={{ marginBottom: 16 }}>
            {error}
          </div>
        )}

        <button
          className="landing-connect-btn"
          onClick={handleConnect}
          disabled={connecting}
        >
          {connecting ? (
            <><span className="spinner-sm" /> Connecting…</>
          ) : (
            <><span className="material-symbols-outlined" style={{ fontSize: 20 }}>account_balance_wallet</span> Connect Wallet</>
          )}
        </button>

        <p className="landing-footer-note">
          Requires the Freighter browser extension
        </p>
      </div>
    </div>
  );
}

// ── Sidebar ───────────────────────────────────────────────────
const NAV_ITEMS = [
  { id: 'main',    icon: 'home',          label: 'Main Page' },
  { id: 'history', icon: 'history',       label: 'History' },
  { id: 'about',   icon: 'info',          label: 'About' },
];

function Sidebar({ activeTab, onTabChange }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <span className="sidebar-brand-name">LumenExchange</span>
        <span className="sidebar-brand-sub">Powered by Stellar Testnet</span>
      </div>

      <nav className="sidebar-nav">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
            onClick={() => onTabChange(item.id)}
          >
            <span className="material-symbols-outlined">{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <button
          className="sidebar-testnet-btn"
          onClick={() => window.open('https://laboratory.stellar.org/#account-creator?network=test', '_blank')}
        >
          Get Testnet XLM
        </button>
      </div>
    </aside>
  );
}

// ── Top Bar ───────────────────────────────────────────────────
function TopBar({ dark, onToggleDark }) {
  const { publicKey, balance, disconnectWallet } = useStellar();

  function truncate(str) {
    if (!str || str.length < 12) return str;
    return `${str.slice(0, 4)}…${str.slice(-4)}`;
  }

  return (
    <header className="topbar">
      <span className="topbar-title">LumenExchange</span>

      <div className="topbar-wallet">
        {publicKey && (
          <div className="wallet-chip">
            <span className="wallet-chip-balance">
              {balance !== null ? `${parseFloat(balance).toFixed(2)} XLM` : '…'}
            </span>
            <span className="wallet-chip-sep" />
            <span className="wallet-chip-addr">{truncate(publicKey)}</span>
            <span className="material-symbols-outlined filled">account_balance_wallet</span>
          </div>
        )}

        <DarkToggle dark={dark} onToggle={onToggleDark} />

        <button className="topbar-disconnect-btn" onClick={disconnectWallet}>
          Disconnect
        </button>
      </div>
    </header>
  );
}

// ── Dashboard ─────────────────────────────────────────────────
function Dashboard({ dark, onToggleDark }) {
  const [activeTab, setActiveTab] = useState('main');

  return (
    <div className="app-shell">
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />

      <div className="main-content">
        <TopBar dark={dark} onToggleDark={onToggleDark} />

        <main className="page-canvas">
          {activeTab === 'main' && (
            <div className="bento-grid">
              <SendPayment />
              <BalanceChecker />
            </div>
          )}

          {activeTab === 'history' && <TransactionHistory />}

          {activeTab === 'about' && <AboutPage />}
        </main>

        <footer className="app-footer">
          <div className="footer-links">
            <a className="footer-link" href="https://stellar.expert/explorer/testnet" target="_blank" rel="noopener noreferrer">Network Status</a>
            <a className="footer-link" href="https://developers.stellar.org" target="_blank" rel="noopener noreferrer">Documentation</a>
            <a className="footer-link" href="https://freighter.app" target="_blank" rel="noopener noreferrer">Freighter</a>
          </div>
          <div className="footer-network">
            <span className="footer-dot" />
            Stellar Testnet Active
          </div>
        </footer>
      </div>
    </div>
  );
}

// ── Root ──────────────────────────────────────────────────────
function AppInner() {
  const { publicKey } = useStellar();
  const [dark, toggleDark] = useDarkMode();

  return publicKey
    ? <Dashboard dark={dark} onToggleDark={toggleDark} />
    : <LandingPage dark={dark} onToggleDark={toggleDark} />;
}

export default function App() {
  return (
    <StellarProvider>
      <AppInner />
    </StellarProvider>
  );
}
