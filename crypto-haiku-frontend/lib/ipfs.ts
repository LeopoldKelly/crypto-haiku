import { PinataSDK } from 'pinata';

const getPinata = () => {
  return new PinataSDK({
    pinataJwt: process.env.NEXT_PUBLIC_PINATA_JWT,
    pinataGateway: process.env.NEXT_PUBLIC_PINATA_GATEWAY,
  });
};

interface HaikuData {
  content: string;
  season: number;
  author?: string;
}

/**
 * Upload haiku content to IPFS via Pinata
 * @param haikuData The haiku data to upload
 * @returns IPFS hash (CID)
 */
export async function uploadHaikuToIPFS(haikuData: HaikuData): Promise<string> {
  try {
    if (!process.env.NEXT_PUBLIC_PINATA_JWT) {
      throw new Error('Pinata JWT not configured');
    }

    const pinata = getPinata();
    const result = await pinata.upload.public.json(haikuData)
      .name(`haiku_${Date.now()}`);

    return result.cid;
  } catch (error) {
    console.error('Failed to upload to IPFS:', error);
    throw error;
  }
}

/**
 * Fetch haiku content from IPFS via Pinata gateway
 * @param cid IPFS content identifier
 * @returns Haiku data
 */
export async function fetchHaikuFromIPFS(cid: string): Promise<HaikuData> {
  try {
    const gatewayUrl = process.env.NEXT_PUBLIC_PINATA_GATEWAY 
      || 'https://gateway.pinata.cloud';
    const response = await fetch(`${gatewayUrl}/ipfs/${cid}`);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch from IPFS: ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Failed to fetch from IPFS:', error);
    throw error;
  }
}

