'use client';

import { useState, useEffect } from 'react';
import { useEip6963 } from '../hooks/metamask/useEip6963';
import { useMetaMaskEthersSigner } from '../hooks/metamask/useMetaMaskEthersSigner';

interface WalletConnectionProps {
  onConnected: () => void;
}

export function WalletConnection({ onConnected }: WalletConnectionProps) {
  const { providers, isLoading: providersLoading } = useEip6963();
  const { connect, isConnected, error, address } = useMetaMaskEthersSigner();
  const [isConnecting, setIsConnecting] = useState(false);

  // Trigger onConnected when address becomes available
  useEffect(() => {
    if (address && isConnected) {
      onConnected();
    }
  }, [address, isConnected, onConnected]);

  const handleConnect = async () => {
    console.log('[WalletConnection] handleConnect called');
    setIsConnecting(true);
    try {
      console.log('[WalletConnection] calling connect()');
      connect();
    } catch (error) {
      console.error('[WalletConnection] Connection failed:', error);
    } finally {
      setTimeout(() => setIsConnecting(false), 1000);
    }
  };

  const getWalletIcon = (rdns: string) => {
    switch (rdns) {
      case 'io.metamask':
        return '🦊';
      case 'io.walletconnect':
        return '🔗';
      case 'com.coinbase.wallet':
        return '💰';
      default:
        return '👛';
    }
  };

  const getWalletName = (name: string) => {
    // Clean up wallet names
    return name.replace('Wallet', '').trim();
  };

  if (providersLoading) {
    return (
      <div className="flex items-center justify-center p-4">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
        <span className="ml-2 text-sm text-slate-600">Loading wallets...</span>
      </div>
    );
  }

  if (isConnecting) {
    return (
      <div className="flex items-center justify-center p-4">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
        <span className="ml-2 text-sm text-slate-600">Connecting...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4">
        <div className="text-sm text-destructive mb-4">
          Connection failed: {error.message || String(error)}
        </div>
        <button
          onClick={() => window.location.reload()}
          className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-600/90 transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (providers.length === 0) {
    return (
      <div className="p-4 text-center">
        <div className="text-sm text-slate-600 mb-4">
          No wallet providers found. Please install a Web3 wallet.
        </div>
        <div className="space-y-2">
          <a
            href="https://metamask.io/download/"
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors"
          >
            🦊 Install MetaMask
          </a>
        </div>
      </div>
    );
  }

  // Check if we have a MetaMask provider
  const metaMaskProvider = providers.find(p => 
    p.info.name.toLowerCase().includes('metamask') || p.info.rdns === 'io.metamask'
  );

  return (
    <div className="space-y-3">
      {metaMaskProvider ? (
        <>
          <div className="text-sm text-slate-600 mb-4">
            Connect with MetaMask
          </div>
          <button
            onClick={() => {
              console.log('[WalletConnection] Button clicked, calling connect()');
              connect();
            }}
            className="w-full flex items-center space-x-3 p-4 border border-slate-200 rounded-lg hover:bg-blue-50 transition-colors"
          >
            <div className="text-2xl">
              {getWalletIcon(metaMaskProvider.info.rdns)}
            </div>
            <div className="flex-1 text-left">
              <div className="font-medium">
                {getWalletName(metaMaskProvider.info.name)}
              </div>
              <div className="text-xs text-slate-600">
                Click to connect
              </div>
            </div>
            <div className="text-slate-600">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </button>
        </>
      ) : (
        <div className="text-sm text-slate-600 text-center">
          Wallet provider not detected. Please ensure MetaMask is installed.
        </div>
      )}

      <div className="text-xs text-slate-600 text-center pt-4 border-t border-slate-200">
        By connecting, you agree to share your wallet address and sign transactions.
      </div>
    </div>
  );
}
