#!/usr/bin/env node

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// 合约部署文件路径
const deploymentsDir = join(__dirname, '../../fhevm-hardhat-template/deployments');
const abiDir = join(__dirname, '../abi');

// 确保ABI目录存在
if (!existsSync(abiDir)) {
  mkdirSync(abiDir, { recursive: true });
}

// 网络配置
const networks = ['localhost', 'sepolia'];

const addresses = {};

networks.forEach(network => {
  const deploymentPath = join(deploymentsDir, network, 'CryptoHaiku.json');

  if (!existsSync(deploymentPath)) {
    console.log(`⚠️  Deployment file not found: ${deploymentPath}`);
    return;
  }

  try {
    const deployment = JSON.parse(readFileSync(deploymentPath, 'utf8'));
    addresses[network] = deployment.address;

    // ABI 应该所有网络都一样，使用最后一个
    if (network === networks[networks.length - 1]) {
      const abiContent = `// Auto-generated ABI for CryptoHaiku contract
// Generated at: ${new Date().toISOString()}

export const CryptoHaikuABI = ${JSON.stringify(deployment.abi, null, 2)} as const;
`;

      writeFileSync(join(abiDir, `CryptoHaikuABI.ts`), abiContent);
    }

    console.log(`✅ Loaded ${network} deployment`);
  } catch (error) {
    console.error(`❌ Error processing ${network}:`, error.message);
  }
});

// 生成合并后的地址文件
const addressContent = `// Auto-generated contract addresses for CryptoHaiku
// Generated at: ${new Date().toISOString()}

export const CryptoHaikuAddresses = ${JSON.stringify(addresses, null, 2)} as const;

export type NetworkName = keyof typeof CryptoHaikuAddresses;
`;

writeFileSync(join(abiDir, `CryptoHaikuAddresses.ts`), addressContent);

console.log('🎋 CryptoHaiku ABI generation completed!');
