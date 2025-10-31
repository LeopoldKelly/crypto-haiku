'use client';

import { useState } from 'react';
import { useMetaMaskEthersSigner } from '../hooks/metamask/useMetaMaskEthersSigner';

interface NavigationProps {
  currentView: string;
  onViewChange: (view: 'landing' | 'create' | 'browse') => void;
  isWalletConnected: boolean;
  onWalletDisconnected: () => void;
}

export function Navigation({
  currentView,
  onViewChange,
  isWalletConnected,
  onWalletDisconnected
}: NavigationProps) {
  const { address, chainId, disconnect } = useMetaMaskEthersSigner();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleDisconnect = async () => {
    await disconnect();
    onWalletDisconnected();
  };

  const getNetworkName = (chainId: number) => {
    switch (chainId) {
      case 1: return 'Ethereum';
      case 11155111: return 'Sepolia';
      case 31337: return 'Localhost';
      default: return 'Unknown';
    }
  };

  const navItems = [
    { id: 'landing', label: 'Home', icon: '🏠' },
    { id: 'browse', label: 'Browse Zen', icon: '🧘' },
    { id: 'create', label: 'Create Haiku', icon: '✏️' },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 bg-white/90 backdrop-blur-lg border-b border-slate-200/50 z-40 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div
            className="flex items-center space-x-2 cursor-pointer"
            onClick={() => onViewChange('landing')}
          >
            <span className="text-2xl">🎋</span>
            <span className="font-bold text-lg">CryptoHaiku</span>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => onViewChange(item.id as any)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                  currentView === item.id
                    ? 'bg-blue-50 text-blue-700 shadow-md'
                    : 'text-slate-600 hover:text-foreground hover:bg-blue-50/50'
                }`}
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          {/* Wallet Status */}
          <div className="flex items-center space-x-4">
            {isWalletConnected && address ? (
              <div className="hidden sm:flex items-center space-x-3">
                <div className="text-sm">
                  <div className="text-slate-600">
                    {address.slice(0, 6)}...{address.slice(-4)}
                  </div>
                  <div className="text-xs text-slate-600">
                    {chainId ? getNetworkName(chainId) : 'Unknown Network'}
                  </div>
                </div>
                <button
                  onClick={handleDisconnect}
                  className="px-3 py-1 text-sm bg-destructive text-destructive-foreground rounded hover:bg-destructive/90 transition-colors"
                >
                  Disconnect
                </button>
              </div>
            ) : (
              <div className="text-sm text-slate-600">
                Wallet not connected
              </div>
            )}

            {/* Mobile menu button */}
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="md:hidden p-2 rounded-md hover:bg-blue-50"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {isMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <div className="md:hidden border-t border-slate-200">
            <div className="px-2 pt-2 pb-3 space-y-1">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    onViewChange(item.id as any);
                    setIsMenuOpen(false);
                  }}
                  className={`flex items-center space-x-3 w-full px-3 py-2 rounded-md text-base font-medium transition-colors ${
                    currentView === item.id
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-600 hover:text-foreground'
                  }`}
                >
                  <span>{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              ))}

              {isWalletConnected && address && (
                <div className="border-t border-slate-200 pt-3 mt-3">
                  <div className="px-3 py-2 text-sm">
                    <div className="text-slate-600">
                      {address.slice(0, 6)}...{address.slice(-4)}
                    </div>
                    <div className="text-xs text-slate-600">
                      {chainId ? getNetworkName(chainId) : 'Unknown Network'}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      handleDisconnect();
                      setIsMenuOpen(false);
                    }}
                    className="w-full mt-2 px-3 py-2 text-sm bg-destructive text-destructive-foreground rounded hover:bg-destructive/90 transition-colors"
                  >
                    Disconnect
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
