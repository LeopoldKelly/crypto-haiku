/**
 * Local storage mapping for haiku ID to IPFS CID
 * This helps us retrieve the original content after decryption
 */

const STORAGE_KEY = 'haiku_ipfs_mapping';

interface HaikuMapping {
  [haikuId: number]: string; // IPFS CID
}

let mapping: HaikuMapping = {};

// Load from localStorage on init
if (typeof window !== 'undefined') {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      mapping = JSON.parse(stored);
    }
  } catch (error) {
    console.error('Failed to load haiku mapping:', error);
  }
}

/**
 * Store a haiku ID to IPFS CID mapping
 */
export function storeHaikuMapping(haikuId: number, ipfsCid: string) {
  mapping[haikuId] = ipfsCid;
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(mapping));
    } catch (error) {
      console.error('Failed to save haiku mapping:', error);
    }
  }
}

/**
 * Get IPFS CID for a haiku ID
 */
export function getHaikuMapping(haikuId: number): string | undefined {
  return mapping[haikuId];
}

/**
 * Get all mappings
 */
export function getAllMappings(): HaikuMapping {
  return { ...mapping };
}

/**
 * Clear all mappings
 */
export function clearMappings() {
  mapping = {};
  if (typeof window !== 'undefined') {
    localStorage.removeItem(STORAGE_KEY);
  }
}

