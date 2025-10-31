import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { EIP6963ProviderDetail, EIP6963AnnounceProviderEvent } from './Eip6963Types';

export interface Eip6963State {
  uuids: Record<string, EIP6963ProviderDetail> | undefined;
  error: Error | undefined;
  providers: EIP6963ProviderDetail[];
}

export function useEip6963() {
  const [error, setError] = useState<Error | undefined>(undefined);
  const [uuids, setUuids] = useState<Record<string, EIP6963ProviderDetail> | undefined>(undefined);
  const activeLoadId = useRef(0);
  const isListener = useRef<boolean>(false);
  const providers = useMemo<EIP6963ProviderDetail[]>(() => uuids ? Object.values(uuids) : [], [uuids]);

  // Never exported or exposed to a child
  function _addUuidInternal(providerDetail: EIP6963ProviderDetail) {
    // Exits immediately.
    // Lazy call, will be executed in render phase.
    setUuids((prev) => {
      if (!prev) {
        return { [providerDetail.info.uuid]: providerDetail };
      }
      const existing = prev[providerDetail.info.uuid];
      if (
        !!existing &&
        existing.info.uuid === providerDetail.info.uuid &&
        existing.info.name === providerDetail.info.name &&
        existing.info.rdns === providerDetail.info.rdns &&
        existing.info.icon === providerDetail.info.icon &&
        existing.provider === providerDetail.provider
      ) {
        return prev;
      }
      if (existing) {
        console.log(`[useEip6963] addUuid(${providerDetail.info.uuid}) update existing.`);
      } else {
        console.log(`[useEip6963] addUuid(${providerDetail.info.uuid}) add new.`);
      }
      return { ...prev, [providerDetail.info.uuid]: providerDetail };
    });
  }

  useEffect(() => {
    const thisLoadId = ++activeLoadId.current;

    const onEip6963AnnounceProvider = (event: Event) => {
      if ("detail" in event) {
        const providerDetail = (event as EIP6963AnnounceProviderEvent).detail;
        console.log('[useEip6963] Received provider announcement:', providerDetail.info);
        _addUuidInternal(providerDetail);
      }
    };

    const run = async () => {
      if (thisLoadId !== activeLoadId.current) {
        return;
      }

      if (isListener.current) {
        // Already listening to events
        console.log("[useEip6963] window is already listening!!!");
        return;
      }

      if (typeof window === "undefined") {
        console.log("[useEip6963] window is undefined!!!");
        return;
      }

      setError(undefined);

      try {
        window.addEventListener(
          "eip6963:announceProvider",
          onEip6963AnnounceProvider
        );
      } catch (e) {
        setError(e instanceof Error ? e : new Error(String(e)));
        return;
      }

      isListener.current = true;

      try {
        console.log('[useEip6963] Dispatching eip6963:requestProvider event');
        window.dispatchEvent(new Event("eip6963:requestProvider"));
      } catch (e) {
        window.removeEventListener(
          "eip6963:announceProvider",
          onEip6963AnnounceProvider
        );
        setError(e instanceof Error ? e : new Error(String(e)));
        isListener.current = false;
      }
    };

    run();

    // Unmount
    return () => {
      activeLoadId.current = activeLoadId.current + 1;
      window.removeEventListener(
        "eip6963:announceProvider",
        onEip6963AnnounceProvider
      );
    };
  }, []);

  const getProviderByRdns = useCallback((rdns: string) => {
    return providers.find(p => p.info.rdns === rdns);
  }, [providers]);

  const getProviderByName = useCallback((name: string) => {
    return providers.find(p => p.info.name === name);
  }, [providers]);

  return {
    providers,
    isLoading: !uuids,
    error,
    getProviderByRdns,
    getProviderByName,
  };
}
