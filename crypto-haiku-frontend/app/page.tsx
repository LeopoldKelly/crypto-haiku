'use client';

import { useState } from 'react';
import { WalletConnection } from '../components/WalletConnection';
import { HaikuCreator } from '../components/HaikuCreator';
import { HaikuBrowser } from '../components/HaikuBrowser';
import { Navigation } from '../components/Navigation';

type ViewMode = 'landing' | 'create' | 'browse';

export default function Home() {
  const [currentView, setCurrentView] = useState<ViewMode>('landing');
  const [isWalletConnected, setIsWalletConnected] = useState(false);

  const handleWalletConnected = () => {
    setIsWalletConnected(true);
  };

  const handleWalletDisconnected = () => {
    setIsWalletConnected(false);
    setCurrentView('landing');
  };

  const renderCurrentView = () => {
    switch (currentView) {
      case 'create':
        return <HaikuCreator />;
      case 'browse':
        return <HaikuBrowser />;
      default:
        return (
          <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-50 to-slate-100">
            <div className="max-w-4xl w-full text-center space-y-8">
              {/* Logo and Title */}
              <div className="space-y-6">
                <div className="text-7xl float">🎋</div>
                <h1 className="text-4xl md:text-7xl font-bold bg-gradient-to-r from-blue-600 via-cyan-500 to-teal-500 bg-clip-text text-transparent leading-tight">
                  CryptoHaiku
                </h1>
                <p className="text-lg md:text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
                  Discover moments of zen through anonymous blockchain haiku.
                  Create, share, and appreciate encrypted poetry on the decentralized web.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
                <button
                  onClick={() => setCurrentView('create')}
                  disabled={!isWalletConnected}
                  className="px-10 py-4 bg-gradient-to-r from-blue-600 to-cyan-500 text-white rounded-xl font-semibold text-lg hover:shadow-lg hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                >
                  ✏️ Create Haiku
                </button>
                <button
                  onClick={() => setCurrentView('browse')}
                  className="px-10 py-4 border-2 border-blue-600/20 bg-white/50 backdrop-blur-sm text-slate-900 rounded-xl font-semibold text-lg hover:bg-blue-600/10 hover:border-blue-600/40 hover:shadow-lg hover:scale-105 transition-all duration-300"
                >
                  🧘 Browse Zen
                </button>
              </div>

              {/* Features */}
              <div className="grid md:grid-cols-3 gap-8 mt-16">
                <div className="p-8 rounded-2xl glass border border-white/10 hover:border-white/20 transition-all duration-300 hover:shadow-xl hover:scale-105">
                  <div className="text-4xl mb-4 animate-bounce">🔒</div>
                  <h3 className="font-bold text-lg mb-3 text-slate-900">Complete Anonymity</h3>
                  <p className="text-slate-600 leading-relaxed">
                    Your identity is fully protected through FHEVM encryption
                  </p>
                </div>
                <div className="p-8 rounded-2xl glass border border-white/10 hover:border-white/20 transition-all duration-300 hover:shadow-xl hover:scale-105">
                  <div className="text-4xl mb-4 animate-pulse">⛓️</div>
                  <h3 className="font-bold text-lg mb-3 text-slate-900">Blockchain Secured</h3>
                  <p className="text-slate-600 leading-relaxed">
                    Every haiku is permanently recorded and timestamped
                  </p>
                </div>
                <div className="p-8 rounded-2xl glass border border-white/10 hover:border-white/20 transition-all duration-300 hover:shadow-xl hover:scale-105">
                  <div className="text-4xl mb-4 animate-bounce" style={{animationDelay: '0.5s'}}>🧘</div>
                  <h3 className="font-bold text-lg mb-3 text-slate-900">Zen Experience</h3>
                  <p className="text-slate-600 leading-relaxed">
                    Immerse yourself in the tranquility of traditional haiku
                  </p>
                </div>
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <Navigation
        currentView={currentView}
        onViewChange={setCurrentView}
        isWalletConnected={isWalletConnected}
        onWalletDisconnected={handleWalletDisconnected}
      />

      {/* Wallet Connection Modal */}
      {!isWalletConnected && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="white p-6 rounded-lg shadow-lg max-w-md w-full">
            <h2 className="text-xl font-semibold mb-4">Connect Your Wallet</h2>
            <p className="text-slate-600 mb-6">
              Connect your Ethereum wallet to start creating and exploring haiku.
            </p>
            <WalletConnection onConnected={handleWalletConnected} />
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="pt-16">
        {renderCurrentView()}
      </main>
    </div>
  );
}
