import { useState, useEffect, useCallback } from 'react';
import { ethers, Contract } from 'ethers';
import { useMetaMaskEthersSigner } from './metamask/useMetaMaskEthersSigner';
import { useFhevm } from '../fhevm/useFhevm';
import { FhevmInstance } from '../fhevm/fhevmTypes';
import { FhevmDecryptionSignature } from '../fhevm/FhevmDecryptionSignature';
import { useInMemoryStorage } from './useInMemoryStorage';
import { CryptoHaikuABI } from '../abi/CryptoHaikuABI';
import { CryptoHaikuAddresses } from '../abi/CryptoHaikuAddresses';
import { Season, SEASONS } from '../fhevm/internal/constants';
import { uploadHaikuToIPFS, fetchHaikuFromIPFS } from '../lib/ipfs';
import { storeHaikuMapping, getHaikuMapping } from '../lib/haikuStorage';

// Types
export interface HaikuMetadata {
  author: string;
  timestamp: number;
  season: Season;
  likeCountHandle: number;
  isPublic: boolean;
}

export interface Comment {
  commenter: string;
  content: string;
  timestamp: number;
  parentId: number;
}

export interface CreateHaikuParams {
  content: string;
  season: Season;
}

export interface DecryptSignature {
  signature: string;
  publicKey: string;
  msgHash: string;
}

type OperationStatus = 'idle' | 'loading' | 'success' | 'error';

export function useCryptoHaiku() {
  const { ethersSigner, chainId, provider, isConnected, initialMockChains } = useMetaMaskEthersSigner();
  const [contract, setContract] = useState<Contract | null>(null);
  const [contractAddress, setContractAddress] = useState<string | null>(null);
  const { storage: fhevmDecryptionSignatureStorage } = useInMemoryStorage();

  // Operation states
  const [createStatus, setCreateStatus] = useState<OperationStatus>('idle');
  const [decryptStatus, setDecryptStatus] = useState<OperationStatus>('idle');
  const [likeStatus, setLikeStatus] = useState<OperationStatus>('idle');

  // Initialize FHEVM instance using useFhevm hook
  const { instance: fhevmInstance, status: fhevmStatus } = useFhevm({
    provider,
    chainId,
    enabled: isConnected,
    initialMockChains,
  });

  // Initialize contract
  useEffect(() => {
    if (!ethersSigner || !chainId || !isConnected) {
      setContract(null);
      setContractAddress(null);
      return;
    }

    const initialize = async () => {
      try {
        // Get contract address for current network
        const networkName = chainId === 31337 ? 'localhost' : 'sepolia';
        const addr = (CryptoHaikuAddresses as any)[networkName];

        if (!addr) {
          console.error('Contract address not found for network:', networkName);
          return;
        }

        setContractAddress(addr);

        // Create contract instance
        const contractInstance = new Contract(addr, CryptoHaikuABI, ethersSigner);
        setContract(contractInstance);

        console.log('✅ CryptoHaiku contract initialized');
      } catch (error) {
        console.error('❌ Failed to initialize CryptoHaiku:', error);
      }
    };

    initialize();
  }, [ethersSigner, chainId, isConnected]);

  // Create encrypted haiku
  const createHaiku = useCallback(async (params: CreateHaikuParams) => {
    if (!contract || !fhevmInstance || !ethersSigner) {
      throw new Error('Contract or FHEVM instance not initialized');
    }

    setCreateStatus('loading');

    try {
      const address = await ethersSigner.getAddress();
      
      // Step 1: Upload haiku content to IPFS
      console.log('[createHaiku] Uploading haiku to IPFS...');
      const ipfsCid = await uploadHaikuToIPFS({
        content: params.content,
        season: Number(params.season),
        author: address,
      });
      console.log('[createHaiku] ✅ Uploaded to IPFS:', ipfsCid);

      // Step 2: Create encrypted input with IPFS CID hash
      const contractAddress = await contract.getAddress();
      const encryptedInput = fhevmInstance.createEncryptedInput(contractAddress, address);

      // Hash the IPFS CID and store it encrypted on-chain
      const contentHash = ethers.keccak256(ethers.toUtf8Bytes(ipfsCid));
      const contentNum = BigInt(contentHash);

      encryptedInput.add256(contentNum);

      // Encrypt
      const { handles, inputProof } = await encryptedInput.encrypt();

      // Convert season to number (contract expects uint8 enum: 0=Spring, 1=Summer, 2=Autumn, 3=Winter)
      const seasonNumber = Number(params.season);
      
      console.log('[createHaiku] season param:', params.season, 'type:', typeof params.season, 'converted:', seasonNumber);
      
      if (isNaN(seasonNumber) || seasonNumber < 0 || seasonNumber > 3) {
        throw new Error(`Invalid season value: ${params.season} (${typeof params.season}). Must be 0-3.`);
      }

      // Step 3: Submit transaction to store encrypted CID hash
      console.log('[createHaiku] Calling createHaiku with season:', seasonNumber);
      const tx = await contract.createHaiku(handles[0], inputProof, seasonNumber);
      const receipt = await tx.wait();

      // Step 4: Get haikuId from transaction receipt event
      const haikuId = receipt.logs.find((log: any) => {
        try {
          const parsedLog = contract.interface.parseLog(log);
          return parsedLog?.name === 'HaikuCreated';
        } catch {
          return false;
        }
      });
      
      const parsedLog = haikuId ? contract.interface.parseLog(haikuId) : null;
      const haikuIdNumber = parsedLog ? Number(parsedLog.args.haikuId) : null;

      // Step 5: Store IPFS CID mapping
      if (haikuIdNumber !== null) {
        storeHaikuMapping(haikuIdNumber, ipfsCid);
        console.log('✅ Stored mapping:', haikuIdNumber, '->', ipfsCid);
      }

      setCreateStatus('success');
      console.log('✅ Haiku created successfully with IPFS CID:', ipfsCid);
    } catch (error) {
      setCreateStatus('error');
      console.error('❌ Failed to create haiku:', error);
      throw error;
    }
  }, [contract, fhevmInstance, ethersSigner]);

  // Get haiku metadata
  const getHaikuMetadata = useCallback(async (haikuId: number) => {
    if (!contract) {
      throw new Error('Contract not initialized');
    }

    const [author, timestamp, season] = await contract.getHaikuMetadata(haikuId);
    return {
      author,
      timestamp: Number(timestamp),
      season: Number(season) as Season,
    };
  }, [contract]);

  // Get encrypted haiku content (requires authorization)
  const getEncryptedHaiku = useCallback(async (haikuId: number) => {
    if (!contract) {
      throw new Error('Contract not initialized');
    }

    return await contract.getEncryptedHaiku(haikuId);
  }, [contract]);

  // Decrypt haiku content
  const decryptHaiku = useCallback(async (encryptedHandle: string, contractAddress: string, haikuId: number) => {
    if (!fhevmInstance || !ethersSigner) {
      throw new Error('FHEVM instance or signer not initialized');
    }

    setDecryptStatus('loading');

    try {
      // Create decryption signature
      const sig = await FhevmDecryptionSignature.loadOrSign(
        fhevmInstance,
        [contractAddress],
        ethersSigner,
        fhevmDecryptionSignatureStorage
      );

      if (!sig) {
        throw new Error('Unable to build FHEVM decryption signature');
      }

      // Decrypt the content (this is the CID hash)
      const res = await fhevmInstance.userDecrypt(
        [{ handle: encryptedHandle, contractAddress }],
        sig.privateKey,
        sig.publicKey,
        sig.signature,
        sig.contractAddresses,
        sig.userAddress,
        sig.startTimestamp,
        sig.durationDays
      );

      const decryptedHash = res[encryptedHandle];

      // Get IPFS CID from mapping and fetch original content
      const ipfsCid = getHaikuMapping(haikuId);
      if (!ipfsCid) {
        console.warn('[decryptHaiku] No IPFS mapping found for haiku', haikuId);
        setDecryptStatus('success');
        return decryptedHash.toString();
      }

      console.log('[decryptHaiku] Fetching from IPFS:', ipfsCid);
      const haikuData = await fetchHaikuFromIPFS(ipfsCid);
      
      setDecryptStatus('success');
      return haikuData.content;
    } catch (error) {
      setDecryptStatus('error');
      console.error('❌ Failed to decrypt haiku:', error);
      throw error;
    }
  }, [fhevmInstance, ethersSigner, fhevmDecryptionSignatureStorage]);

  // Like/unlike haiku
  const toggleLike = useCallback(async (haikuId: number, like: boolean) => {
    if (!contract) {
      throw new Error('Contract not initialized');
    }

    setLikeStatus('loading');

    try {
      const tx = await contract.toggleLike(haikuId, like);
      await tx.wait();

      setLikeStatus('success');
      console.log(`✅ Haiku ${haikuId} ${like ? 'liked' : 'unliked'}`);
    } catch (error) {
      setLikeStatus('error');
      console.error('❌ Failed to toggle like:', error);
      throw error;
    }
  }, [contract]);

  // Add comment
  const addComment = useCallback(async (haikuId: number, content: string, parentId: number = 0) => {
    if (!contract) {
      throw new Error('Contract not initialized');
    }

    try {
      const tx = await contract.addComment(haikuId, content, parentId);
      await tx.wait();

      console.log(`✅ Comment added to haiku ${haikuId}`);
    } catch (error) {
      console.error('❌ Failed to add comment:', error);
      throw error;
    }
  }, [contract]);

  // Get comments
  const getComments = useCallback(async (haikuId: number) => {
    if (!contract) {
      throw new Error('Contract not initialized');
    }

    const comments = await contract.getComments(haikuId);
    return comments.map((comment: any) => ({
      commenter: comment.commenter,
      content: comment.content,
      timestamp: Number(comment.timestamp),
      parentId: Number(comment.parentId),
    }));
  }, [contract]);

  // Get total haiku count
  const getTotalHaikuCount = useCallback(async () => {
    if (!contract) {
      throw new Error('Contract not initialized');
    }

    return Number(await contract.getTotalHaikuCount());
  }, [contract]);

  // Get haiku by season
  const getHaikuBySeason = useCallback(async (season: Season) => {
    if (!contract) {
      throw new Error('Contract not initialized');
    }

    return await contract.getHaikuBySeason(season);
  }, [contract]);

  // Grant access to private haiku
  const grantAccess = useCallback(async (haikuId: number, viewerAddress: string) => {
    if (!contract) {
      throw new Error('Contract not initialized');
    }

    try {
      const tx = await contract.allowHaikuAccess(haikuId, viewerAddress);
      await tx.wait();

      console.log(`✅ Access granted to ${viewerAddress} for haiku ${haikuId}`);
    } catch (error) {
      console.error('❌ Failed to grant access:', error);
      throw error;
    }
  }, [contract]);

  // Make haiku public
  const makePublic = useCallback(async (haikuId: number) => {
    if (!contract) {
      throw new Error('Contract not initialized');
    }

    try {
      const tx = await contract.makeHaikuPublic(haikuId);
      await tx.wait();

      console.log(`✅ Haiku ${haikuId} made public`);
    } catch (error) {
      console.error('❌ Failed to make haiku public:', error);
      throw error;
    }
  }, [contract]);

  return {
    // State
    contract,
    contractAddress,
    fhevmInstance,
    isReady: !!contract && !!fhevmInstance,

    // Status
    createStatus,
    decryptStatus,
    likeStatus,

    // Actions
    createHaiku,
    getHaikuMetadata,
    getEncryptedHaiku,
    decryptHaiku,
    toggleLike,
    addComment,
    getComments,
    getTotalHaikuCount,
    getHaikuBySeason,
    grantAccess,
    makePublic,
  };
}
