// Auto-generated ABI for CryptoHaiku contract
// Generated at: 2025-10-31T03:03:45.447Z

export const CryptoHaikuABI = [
  {
    "inputs": [],
    "name": "AlreadyLiked",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "HaikuNotFound",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "InvalidHaikuStructure",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "NotLiked",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "UnauthorizedAccess",
    "type": "error"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "uint256",
        "name": "haikuId",
        "type": "uint256"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "commenter",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "commentId",
        "type": "uint256"
      }
    ],
    "name": "CommentAdded",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "uint256",
        "name": "haikuId",
        "type": "uint256"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "author",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "enum CryptoHaiku.Season",
        "name": "season",
        "type": "uint8"
      }
    ],
    "name": "HaikuCreated",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "uint256",
        "name": "haikuId",
        "type": "uint256"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "liker",
        "type": "address"
      }
    ],
    "name": "HaikuLiked",
    "type": "event"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "haikuId",
        "type": "uint256"
      },
      {
        "internalType": "string",
        "name": "content",
        "type": "string"
      },
      {
        "internalType": "uint256",
        "name": "parentId",
        "type": "uint256"
      }
    ],
    "name": "addComment",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "haikuId",
        "type": "uint256"
      },
      {
        "internalType": "address",
        "name": "viewer",
        "type": "address"
      }
    ],
    "name": "allowHaikuAccess",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "externalEuint256",
        "name": "encryptedContent",
        "type": "bytes32"
      },
      {
        "internalType": "bytes",
        "name": "inputProof",
        "type": "bytes"
      },
      {
        "internalType": "enum CryptoHaiku.Season",
        "name": "season",
        "type": "uint8"
      }
    ],
    "name": "createHaiku",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "haikuId",
        "type": "uint256"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "haikuId",
        "type": "uint256"
      }
    ],
    "name": "getComments",
    "outputs": [
      {
        "components": [
          {
            "internalType": "address",
            "name": "commenter",
            "type": "address"
          },
          {
            "internalType": "string",
            "name": "content",
            "type": "string"
          },
          {
            "internalType": "uint256",
            "name": "timestamp",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "parentId",
            "type": "uint256"
          }
        ],
        "internalType": "struct CryptoHaiku.Comment[]",
        "name": "",
        "type": "tuple[]"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "haikuId",
        "type": "uint256"
      }
    ],
    "name": "getEncryptedHaiku",
    "outputs": [
      {
        "internalType": "euint256",
        "name": "",
        "type": "bytes32"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "enum CryptoHaiku.Season",
        "name": "season",
        "type": "uint8"
      }
    ],
    "name": "getHaikuBySeason",
    "outputs": [
      {
        "internalType": "uint256[]",
        "name": "",
        "type": "uint256[]"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "haikuId",
        "type": "uint256"
      }
    ],
    "name": "getHaikuMetadata",
    "outputs": [
      {
        "internalType": "address",
        "name": "author",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "timestamp",
        "type": "uint256"
      },
      {
        "internalType": "enum CryptoHaiku.Season",
        "name": "season",
        "type": "uint8"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "haikuId",
        "type": "uint256"
      }
    ],
    "name": "getLikeStats",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getTotalHaikuCount",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "haikuId",
        "type": "uint256"
      }
    ],
    "name": "makeHaikuPublic",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "protocolId",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "pure",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "haikuId",
        "type": "uint256"
      },
      {
        "internalType": "bool",
        "name": "likeAction",
        "type": "bool"
      }
    ],
    "name": "toggleLike",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  }
] as const;
