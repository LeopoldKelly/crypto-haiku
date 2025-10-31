'use client';

import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useEip6963 } from './useEip6963';

interface ProviderConnectInfo {
  readonly chainId: string;
}

interface ProviderRpcError extends Error {
  message: string;
  code: number;
  data?: unknown;
}

type ConnectListenerFn = (connectInfo: ProviderConnectInfo) => void;
type DisconnectListenerFn = (error: ProviderRpcError) => void;
type ChainChangedListenerFn = (chainId: string) => void;
type AccountsChangedListenerFn = (accounts: string[]) => void;

type Eip1193EventMap = {
  connect: ConnectListenerFn;
  chainChanged: ChainChangedListenerFn;
  accountsChanged: AccountsChangedListenerFn;
  disconnect: DisconnectListenerFn;
};

type Eip1193EventFn = <E extends keyof Eip1193EventMap>(
  event: E,
  fn: Eip1193EventMap[E]
) => void;

interface Eip1193ProviderWithEvent {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: Eip1193EventFn;
  off?: Eip1193EventFn;
  addListener?: Eip1193EventFn;
  removeListener?: Eip1193EventFn;
}

export interface UseMetaMaskState {
  provider: any | undefined;
  chainId: number | undefined;
  accounts: string[] | undefined;
  isConnected: boolean;
  error: Error | undefined;
  connect: () => void;
}

function useMetaMaskInternal(): UseMetaMaskState {
  const { error: eip6963Error, providers } = useEip6963();
  const [_currentProvider, _setCurrentProvider] = useState<Eip1193ProviderWithEvent | undefined>(undefined);
  const [chainId, _setChainId] = useState<number | undefined>(undefined);
  const [accounts, _setAccounts] = useState<string[] | undefined>(undefined);

  const connectListenerRef = useRef<ConnectListenerFn | undefined>(undefined);
  const disconnectListenerRef = useRef<DisconnectListenerFn | undefined>(undefined);
  const chainChangedListenerRef = useRef<ChainChangedListenerFn | undefined>(undefined);
  const accountsChangedListenerRef = useRef<AccountsChangedListenerFn | undefined>(undefined);
  const metaMaskProviderRef = useRef<Eip1193ProviderWithEvent | undefined>(undefined);

  const hasProvider = Boolean(_currentProvider);
  const hasAccounts = (accounts?.length ?? 0) > 0;
  const hasChain = typeof chainId === 'number';

  const isConnected = hasProvider && hasAccounts && hasChain;

  const connect = useCallback(() => {
    console.log('[useMetaMask] connect() called, _currentProvider:', _currentProvider);
    console.log('[useMetaMask] accounts:', accounts);
    
    if (!_currentProvider) {
      console.log('[useMetaMask] No provider available');
      return;
    }

    if (accounts && accounts.length > 0) {
      console.log('[useMetaMask] Already connected');
      return;
    }

    // Prompt connection
    console.log('[useMetaMask] Requesting eth_requestAccounts');
    _currentProvider.request({ method: 'eth_requestAccounts' });
  }, [_currentProvider, accounts]);

  useEffect(() => {
    let next: Eip1193ProviderWithEvent | undefined = undefined;
    
    console.log('[useMetaMask] useEffect triggered, providers.length:', providers.length);
    
    // Find MetaMask provider (check both name and rdns)
    for (let i = 0; i < providers.length; ++i) {
      console.log(`[useMetaMask] Checking provider ${i}: name=${providers[i].info.name}, rdns=${providers[i].info.rdns}`);
      if (
        providers[i].info.name.toLowerCase().includes('metamask') ||
        providers[i].info.rdns === 'io.metamask'
      ) {
        next = providers[i].provider;
        console.log('[useMetaMask] Found MetaMask provider!');
        break;
      }
    }

    const prev = metaMaskProviderRef.current;
    console.log('[useMetaMask] prev === next?', prev === next, 'next:', next);
    if (prev === next) {
      return;
    }

    // Clean up previous listeners
    if (prev) {
      if (connectListenerRef.current) {
        prev.off?.('connect', connectListenerRef.current);
        prev.removeListener?.('connect', connectListenerRef.current);
        connectListenerRef.current = undefined;
      }
      if (disconnectListenerRef.current) {
        prev.off?.('disconnect', disconnectListenerRef.current);
        prev.removeListener?.('disconnect', disconnectListenerRef.current);
        disconnectListenerRef.current = undefined;
      }
      if (chainChangedListenerRef.current) {
        prev.off?.('chainChanged', chainChangedListenerRef.current);
        prev.removeListener?.('chainChanged', chainChangedListenerRef.current);
        chainChangedListenerRef.current = undefined;
      }
      if (accountsChangedListenerRef.current) {
        prev.off?.('accountsChanged', accountsChangedListenerRef.current);
        prev.removeListener?.('accountsChanged', accountsChangedListenerRef.current);
        accountsChangedListenerRef.current = undefined;
      }
    }

    _setCurrentProvider(undefined);
    _setChainId(undefined);
    _setAccounts(undefined);

    metaMaskProviderRef.current = next;

    let nextConnectListener: ConnectListenerFn | undefined = undefined;
    let nextDisconnectListener: DisconnectListenerFn | undefined = undefined;
    let nextChainChangedListener: ChainChangedListenerFn | undefined = undefined;
    let nextAccountsChangedListener: AccountsChangedListenerFn | undefined = undefined;

    connectListenerRef.current = undefined;
    disconnectListenerRef.current = undefined;
    chainChangedListenerRef.current = undefined;
    accountsChangedListenerRef.current = undefined;

    if (next) {
      // Connect
      nextConnectListener = (connectInfo: ProviderConnectInfo) => {
        if (next !== metaMaskProviderRef.current) {
          return;
        }
        console.log(`[useMetaMask] on('connect') chainId=${connectInfo.chainId}`);
        _setCurrentProvider(next);
        _setChainId(Number.parseInt(connectInfo.chainId, 16));
      };
      connectListenerRef.current = nextConnectListener;

      // Disconnect
      nextDisconnectListener = (error: ProviderRpcError) => {
        if (next !== metaMaskProviderRef.current) {
          return;
        }
        console.log(`[useMetaMask] on('disconnect') error code=${error.code}`);
        _setCurrentProvider(undefined);
        _setChainId(undefined);
        _setAccounts(undefined);
      };
      disconnectListenerRef.current = nextDisconnectListener;

      // ChainChanged
      nextChainChangedListener = (chainId: string) => {
        if (next !== metaMaskProviderRef.current) {
          return;
        }
        console.log(`[useMetaMask] on('chainChanged') chainId=${chainId}`);
        _setCurrentProvider(next);
        _setChainId(Number.parseInt(chainId, 16));
      };
      chainChangedListenerRef.current = nextChainChangedListener;

      // AccountsChanged
      nextAccountsChangedListener = (accounts: string[]) => {
        if (next !== metaMaskProviderRef.current) {
          return;
        }
        console.log(`[useMetaMask] on('accountsChanged') accounts.length=${accounts.length}`);
        _setCurrentProvider(next);
        _setAccounts(accounts);
      };
      accountsChangedListenerRef.current = nextAccountsChangedListener;

      // Register listeners
      if (next.on) {
        next.on('connect', nextConnectListener);
        next.on('disconnect', nextDisconnectListener);
        next.on('chainChanged', nextChainChangedListener);
        next.on('accountsChanged', nextAccountsChangedListener);
      } else {
        next.addListener?.('connect', nextConnectListener);
        next.addListener?.('disconnect', nextDisconnectListener);
        next.addListener?.('chainChanged', nextChainChangedListener);
        next.addListener?.('accountsChanged', nextAccountsChangedListener);
      }

      const updateChainId = async () => {
        if (next !== metaMaskProviderRef.current) {
          console.log('[useMetaMask] updateChainId skipped - provider changed');
          return;
        }

        console.log('[useMetaMask] updateChainId calling eth_chainId and eth_accounts');
        try {
          const [chainIdHex, accountsArray] = await Promise.all([
            next.request({ method: 'eth_chainId' }),
            next.request({ method: 'eth_accounts' }),
          ]) as [string, string[]];

          console.log(
            `[useMetaMask] connected to chainId=${chainIdHex} accounts.length=${accountsArray.length}`
          );

          _setCurrentProvider(next);
          _setChainId(Number.parseInt(chainIdHex, 16));
          _setAccounts(accountsArray);
        } catch (err) {
          console.log(`[useMetaMask] not connected! Error:`, err);
          _setCurrentProvider(next);
          _setChainId(undefined);
          _setAccounts(undefined);
        }
      };

      console.log('[useMetaMask] Calling updateChainId()');
      updateChainId();
    }
  }, [providers]);

  // Unmount
  useEffect(() => {
    return () => {
      const current = metaMaskProviderRef.current;

      if (current) {
        const chainChangedListener = chainChangedListenerRef.current;
        const accountsChangedListener = accountsChangedListenerRef.current;
        const connectListener = connectListenerRef.current;
        const disconnectListener = disconnectListenerRef.current;

        if (connectListener) {
          current.off?.('connect', connectListener);
          current.removeListener?.('connect', connectListener);
        }
        if (disconnectListener) {
          current.off?.('disconnect', disconnectListener);
          current.removeListener?.('disconnect', disconnectListener);
        }
        if (chainChangedListener) {
          current.off?.('chainChanged', chainChangedListener);
          current.removeListener?.('chainChanged', chainChangedListener);
        }
        if (accountsChangedListener) {
          current.off?.('accountsChanged', accountsChangedListener);
          current.removeListener?.('accountsChanged', accountsChangedListener);
        }
      }

      chainChangedListenerRef.current = undefined;
      metaMaskProviderRef.current = undefined;
    };
  }, []);

  return {
    provider: _currentProvider,
    chainId,
    accounts,
    isConnected,
    error: eip6963Error,
    connect,
  };
}

interface MetaMaskProviderProps {
  children: ReactNode;
}

const MetaMaskContext = createContext<UseMetaMaskState | undefined>(undefined);

export const MetaMaskProvider: React.FC<MetaMaskProviderProps> = ({ children }) => {
  const { provider, chainId, accounts, isConnected, error, connect } = useMetaMaskInternal();
  return (
    <MetaMaskContext.Provider
      value={{
        provider,
        chainId,
        accounts,
        isConnected,
        error,
        connect,
      }}
    >
      {children}
    </MetaMaskContext.Provider>
  );
};

export function useMetaMask() {
  const context = useContext(MetaMaskContext);
  if (context === undefined) {
    throw new Error('useMetaMask must be used within a MetaMaskProvider');
  }
  return context;
}
