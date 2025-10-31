# 🎋 CryptoHaiku

A decentralized platform leveraging FHEVM (Fully Homomorphic Encryption Virtual Machine) to enable anonymous haiku creation and sharing on blockchain. Users compose encrypted haiku using euint256 for content privacy and access control via FHE.allow, while IPFS stores plaintext for decryption. The platform integrates FHE operations on encrypted metadata—likes, seasons, comments—without revealing author identity. Developed with Next.js, ethers.js, and Zama's FHEVM SDK, it demonstrates fully homomorphic encryption for user-generated content on Ethereum.

## ✨ Features

- **🔐 Fully Encrypted Storage**: Haiku content stored as `euint256` encrypted values on-chain
- **🌐 IPFS Integration**: Plaintext stored on IPFS via Pinata for efficient decryption
- **👤 Anonymous Creation**: Author identity protected through FHEVM
- **💬 Encrypted Interactions**: Likes and comments use encrypted boolean operations
- **🌍 Multi-Network Support**: Deployed on both localhost and Sepolia testnet
- **🎨 Modern UI**: Built with Next.js 16, Tailwind CSS, and responsive design

## 📋 Prerequisites

- **Node.js**: Version 20 or higher
- **npm**: Version 7 or higher
- **MetaMask** or compatible wallet
- **Infura API Key** (for Sepolia deployment)
- **Pinata API Key** (for IPFS storage)

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone https://github.com/LeopoldKelly/crypto-haiku.git
cd crypto-haiku
```

### 2. Install Dependencies

```bash
# Install contract dependencies
cd fhevm-hardhat-template
npm install

# Install frontend dependencies
cd ../crypto-haiku-frontend
npm install
```

### 3. Configure Environment Variables

**Hardhat (fhevm-hardhat-template/.env):**
```bash
npx hardhat vars set MNEMONIC
npx hardhat vars set INFURA_API_KEY
npx hardhat vars set ETHERSCAN_API_KEY  # Optional
```

**Frontend (crypto-haiku-frontend/.env.local):**
```bash
NEXT_PUBLIC_PINATA_JWT=your_pinata_jwt
NEXT_PUBLIC_PINATA_GATEWAY=https://gateway.pinata.cloud
```

### 4. Deploy Smart Contracts

**Local Development:**
```bash
cd fhevm-hardhat-template

# Start local node
npx hardhat node

# In another terminal, deploy
npx hardhat deploy --network localhost
```

**Sepolia Testnet:**
```bash
npx hardhat deploy --network sepolia
```

### 5. Generate ABI Files

```bash
cd ../crypto-haiku-frontend
node scripts/genabi.mjs
```

### 6. Run the Frontend

**Local Development (with Mock):**
```bash
npm run dev:mock
```

**Testnet/Mainnet:**
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the app.

## 📁 Project Structure

```
crypto-haiku/
├── fhevm-hardhat-template/          # Smart contracts
│   ├── contracts/
│   │   ├── CryptoHaiku.sol         # Main contract
│   │   └── FHECounter.sol          # Example contract
│   ├── deploy/
│   │   └── deploy.ts               # Deployment script
│   ├── tasks/
│   │   └── CryptoHaiku.ts          # Hardhat tasks
│   ├── test/
│   │   └── CryptoHaiku.ts          # Contract tests
│   └── deployments/                # Deployment artifacts
│       ├── localhost/
│       └── sepolia/
│
├── crypto-haiku-frontend/           # Next.js frontend
│   ├── app/                        # App router
│   ├── components/                 # React components
│   │   ├── HaikuCreator.tsx        # Create haiku UI
│   │   └── HaikuBrowser.tsx        # Browse haiku UI
│   ├── fhevm/                      # FHEVM integration
│   │   ├── useFhevm.tsx           # FHEVM hook
│   │   └── internal/              # Core FHE logic
│   ├── hooks/                     # Custom hooks
│   │   └── useCryptoHaiku.tsx     # Contract interaction
│   ├── lib/                       # Utilities
│   │   ├── ipfs.ts               # Pinata integration
│   │   └── haikuStorage.ts       # Local storage
│   ├── scripts/
│   │   └── genabi.mjs            # ABI generator
│   └── abi/                      # Generated ABIs
│
└── README.md                       # This file
```

## 🔧 Available Scripts

### Hardhat (Contract Development)

```bash
cd fhevm-hardhat-template

npm run compile         # Compile contracts
npm run test            # Run tests
npm run coverage        # Generate coverage report
npm run lint            # Lint Solidity and TypeScript

# Deployment
npx hardhat deploy --network localhost    # Deploy to local
npx hardhat deploy --network sepolia      # Deploy to Sepolia

# Tasks
npx hardhat haiku:create --content <hash> --season <0-3>
npx hardhat haiku:list
npx hardhat haiku:view --id <haikuId>
```

### Frontend

```bash
cd crypto-haiku-frontend

npm run dev:mock    # Run with Mock FHEVM (localhost)
npm run dev         # Run with Relayer SDK (testnet/mainnet)
npm run build       # Production build
npm run start       # Start production server
npm run lint        # Lint code
```

## 🌐 Deployed Contracts

### Localhost (Chain ID: 31337)
- **CryptoHaiku**: `0xf867D9c2AE92847533Eb04d1ede99D7D702394e5`

### Sepolia (Chain ID: 11155111)
- **CryptoHaiku**: `0xb2ac7408a2688AA5c81b703F9c10Bab8D60CD03D`
- [View on Etherscan](https://sepolia.etherscan.io/address/0xb2ac7408a2688AA5c81b703F9c10Bab8D60CD03D)

## 🔐 FHEVM Features Demonstrated

### Encryption Types
- `euint256`: Encrypted haiku content hash
- `ebool`: Encrypted like status
- `eaddress`: Encrypted addresses (for future features)

### FHE Operations
- `FHE.allow`: Access control for decryption
- `FHE.allowThis`: Self-authorization
- Encrypted arithmetic operations
- Encrypted comparisons

### Access Control
- Author grants viewing permissions
- Public/private haiku modes
- Transaction-based decryption

## 🧪 Testing

```bash
# Run all tests
cd fhevm-hardhat-template
npm test

# Run specific test file
npx hardhat test test/CryptoHaiku.ts

# Run tests on Sepolia
npm run test:sepolia
```

## 📚 Technologies Used

### Smart Contracts
- **Solidity**: ^0.8.27
- **FHEVM**: ^0.8.0
- **Hardhat**: Development framework
- **Ethers.js**: v6 for blockchain interaction

### Frontend
- **Next.js**: 16.0.1
- **React**: 19.2.0
- **TypeScript**: ^5
- **Tailwind CSS**: ^3.4.1
- **Ethers.js**: ^6.15.0
- **Pinata**: ^2.5.1 (IPFS)

### FHEVM Integration
- **@fhevm/mock-utils**: ^0.1.0 (local development)
- **@zama-fhe/relayer-sdk**: ^0.2.0 (testnet/mainnet)
- **idb**: IndexedDB wrapper

## 🤝 Contributing

This project is a demonstration of FHEVM capabilities. Contributions, issues, and feature requests are welcome!

## 📝 License

This project is licensed under the BSD-3-Clause-Clear license.

## 🙏 Acknowledgments

- **Zama** for the FHEVM protocol and tooling
- **Hardhat** for the excellent development framework
- **Pinata** for IPFS hosting

## 🔗 Useful Links

- [FHEVM Documentation](https://docs.zama.ai/fhevm)
- [Zama Official](https://www.zama.ai/)
- [Hardhat Docs](https://hardhat.org/docs)
- [Next.js Docs](https://nextjs.org/docs)

---

Made with ❤️ and 🔐 using FHEVM

