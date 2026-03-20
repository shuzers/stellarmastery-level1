import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import * as StellarSdk from '@stellar/stellar-sdk';

const HORIZON_URL = 'https://horizon-testnet.stellar.org';
const NETWORK_PASSPHRASE = StellarSdk.Networks.TESTNET;

const StellarContext = createContext(null);

export function useStellar() {
  const ctx = useContext(StellarContext);
  if (!ctx) throw new Error('useStellar must be used within StellarProvider');
  return ctx;
}

export function StellarProvider({ children }) {
  const [publicKey, setPublicKey] = useState(null);
  const [balance, setBalance] = useState(null);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState(null);
  const intervalRef = useRef(null);

  const server = useRef(new StellarSdk.Horizon.Server(HORIZON_URL));

  // ── Fetch balance for any address ──
  const fetchBalance = useCallback(async (address) => {
    try {
      const account = await server.current.loadAccount(address);
      const native = account.balances.find((b) => b.asset_type === 'native');
      return native ? parseFloat(native.balance) : 0;
    } catch (e) {
      if (e?.response?.status === 404) {
        throw new Error('Account not found or not funded');
      }
      throw new Error('Failed to fetch balance');
    }
  }, []);

  // ── Refresh connected wallet balance ──
  const refreshBalance = useCallback(async () => {
    if (!publicKey) return;
    try {
      const bal = await fetchBalance(publicKey);
      setBalance(bal);
    } catch {
      setBalance(null);
    }
  }, [publicKey, fetchBalance]);

  // ── Auto-refresh balance every 15s ──
  useEffect(() => {
    if (publicKey) {
      refreshBalance();
      intervalRef.current = setInterval(refreshBalance, 15000);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [publicKey, refreshBalance]);

  // ── Connect Freighter ──
  const connectWallet = useCallback(async () => {
    setConnecting(true);
    setError(null);
    try {
      // Dynamically import freighter-api (it's an ESM module)
      const freighter = await import('@stellar/freighter-api');

      // Check if Freighter is installed
      const { isConnected } = await freighter.isConnected();
      if (!isConnected) {
        throw new Error('Freighter extension not found. Please install it from freighter.app');
      }

      // Request access
      const addressResult = await freighter.requestAccess();
      if (addressResult.error) {
        throw new Error(addressResult.error);
      }

      const address = addressResult.address;
      setPublicKey(address);
    } catch (e) {
      setError(e.message || 'Failed to connect wallet');
      throw e;
    } finally {
      setConnecting(false);
    }
  }, []);

  // ── Disconnect ──
  const disconnectWallet = useCallback(() => {
    setPublicKey(null);
    setBalance(null);
    setError(null);
  }, []);

  // ── Send Payment ──
  const sendPayment = useCallback(async (destination, amount) => {
    if (!publicKey) throw new Error('Wallet not connected');

    try {
      // Validate destination address
      StellarSdk.Keypair.fromPublicKey(destination);
    } catch {
      throw new Error('Invalid destination address');
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      throw new Error('Amount must be a positive number');
    }

    try {
      const account = await server.current.loadAccount(publicKey);
      const fee = await server.current.fetchBaseFee();

      const transaction = new StellarSdk.TransactionBuilder(account, {
        fee: String(fee),
        networkPassphrase: NETWORK_PASSPHRASE,
      })
        .addOperation(
          StellarSdk.Operation.payment({
            destination,
            asset: StellarSdk.Asset.native(),
            amount: numAmount.toFixed(7),
          })
        )
        .setTimeout(30)
        .build();

      const xdr = transaction.toXDR();

      const freighter = await import('@stellar/freighter-api');
      const signResult = await freighter.signTransaction(xdr, {
        networkPassphrase: NETWORK_PASSPHRASE,
      });

      if (signResult.error) {
        throw new Error(signResult.error);
      }

      const signedTx = StellarSdk.TransactionBuilder.fromXDR(
        signResult.signedTxXdr,
        NETWORK_PASSPHRASE
      );

      const result = await server.current.submitTransaction(signedTx);

      // Refresh balance after send
      setTimeout(refreshBalance, 2000);

      return result.hash;
    } catch (e) {
      if (e.response?.data?.extras?.result_codes) {
        const codes = e.response.data.extras.result_codes;
        if (codes.operations?.includes('op_underfunded')) {
          throw new Error('Insufficient funds');
        }
        if (codes.operations?.includes('op_no_destination')) {
          throw new Error('Destination account does not exist');
        }
        throw new Error(`Transaction failed: ${JSON.stringify(codes)}`);
      }
      throw new Error(e.message || 'Transaction failed');
    }
  }, [publicKey, refreshBalance]);

  // ── Fetch Transactions ──
  const fetchTransactions = useCallback(async (address) => {
    try {
      const ops = await server.current
        .operations()
        .forAccount(address)
        .order('desc')
        .limit(20)
        .call();

      return ops.records.map((op) => ({
        id: op.id,
        type: op.type,
        createdAt: op.created_at,
        amount: op.amount || op.starting_balance || null,
        from: op.from || op.funder || op.source_account,
        to: op.to || op.account || null,
        txHash: op.transaction_hash,
      }));
    } catch (e) {
      if (e?.response?.status === 404) {
        throw new Error('Account not found');
      }
      throw new Error('Failed to fetch transactions');
    }
  }, []);

  const value = {
    publicKey,
    balance,
    connecting,
    error,
    connectWallet,
    disconnectWallet,
    sendPayment,
    fetchBalance,
    fetchTransactions,
    refreshBalance,
  };

  return (
    <StellarContext.Provider value={value}>
      {children}
    </StellarContext.Provider>
  );
}
