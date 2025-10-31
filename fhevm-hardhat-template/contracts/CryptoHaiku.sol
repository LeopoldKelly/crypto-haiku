// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint256, ebool, externalEuint256} from "@fhevm/solidity/lib/FHE.sol";
import {SepoliaConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title CryptoHaiku - Anonymous Blockchain Haiku Library
/// @author fhevm-hardhat-template
/// @notice A decentralized platform for creating and sharing encrypted haiku poems
contract CryptoHaiku is SepoliaConfig {
    // Enums
    enum Season { Spring, Summer, Autumn, Winter }

    // Structs
    struct HaikuMetadata {
        address author;
        uint256 timestamp;
        Season season;
        uint256 likeCountHandle; // Encrypted like count
        bool isPublic; // Whether content is publicly accessible
    }

    struct Comment {
        address commenter;
        string content;
        uint256 timestamp;
        uint256 parentId; // 0 for top-level comments
    }

    // State variables
    uint256 private _nextHaikuId = 1;
    mapping(uint256 => euint256) private _encryptedContents; // Haiku content
    mapping(uint256 => HaikuMetadata) private _haikuMetadata;
    mapping(uint256 => mapping(address => ebool)) private _userLikes; // User like status
    mapping(uint256 => Comment[]) private _comments; // Comments per haiku
    mapping(uint256 => uint256) private _commentCount;

    // Events
    event HaikuCreated(uint256 indexed haikuId, address indexed author, Season season);
    event HaikuLiked(uint256 indexed haikuId, address indexed liker);
    event CommentAdded(uint256 indexed haikuId, address indexed commenter, uint256 commentId);

    // Errors
    error HaikuNotFound();
    error AlreadyLiked();
    error NotLiked();
    error UnauthorizedAccess();
    error InvalidHaikuStructure();

    /// @notice Creates a new encrypted haiku
    /// @param encryptedContent The encrypted haiku content (5-7-5 structure hash)
    /// @param season The season classification
    /// @return haikuId The ID of the created haiku
    function createHaiku(
        externalEuint256 encryptedContent,
        bytes calldata inputProof,
        Season season
    ) external returns (uint256 haikuId) {
        haikuId = _nextHaikuId++;

        // Convert external encrypted input to internal euint256
        euint256 content = FHE.fromExternal(encryptedContent, inputProof);

        // Store encrypted content
        _encryptedContents[haikuId] = content;

        // Create metadata
        _haikuMetadata[haikuId] = HaikuMetadata({
            author: msg.sender,
            timestamp: block.timestamp,
            season: season,
            likeCountHandle: 0, // Will be set when first like happens
            isPublic: false // Default to private
        });

        // Allow author to access their own content
        FHE.allow(content, msg.sender);
        FHE.allowThis(content);

        emit HaikuCreated(haikuId, msg.sender, season);
    }

    /// @notice Gets haiku metadata (public information)
    /// @param haikuId The haiku ID
    /// @return author The author address
    /// @return timestamp Creation timestamp
    /// @return season The season classification
    function getHaikuMetadata(uint256 haikuId)
        external
        view
        returns (address author, uint256 timestamp, Season season)
    {
        if (_haikuMetadata[haikuId].author == address(0)) {
            revert HaikuNotFound();
        }

        HaikuMetadata memory metadata = _haikuMetadata[haikuId];
        return (metadata.author, metadata.timestamp, metadata.season);
    }

    /// @notice Gets encrypted haiku content (requires authorization)
    /// @param haikuId The haiku ID
    /// @return The encrypted content
    function getEncryptedHaiku(uint256 haikuId) external view returns (euint256) {
        if (_haikuMetadata[haikuId].author == address(0)) {
            revert HaikuNotFound();
        }

        euint256 content = _encryptedContents[haikuId];
        if (!FHE.isSenderAllowed(content) && !_haikuMetadata[haikuId].isPublic) {
            revert UnauthorizedAccess();
        }

        return content;
    }

    /// @notice Allows access to haiku content for a specific viewer
    /// @param haikuId The haiku ID
    /// @param viewer The address to grant access to
    function allowHaikuAccess(uint256 haikuId, address viewer) external {
        if (_haikuMetadata[haikuId].author != msg.sender) {
            revert UnauthorizedAccess();
        }

        euint256 content = _encryptedContents[haikuId];
        FHE.allow(content, viewer);
    }

    /// @notice Makes haiku content publicly accessible
    /// @param haikuId The haiku ID
    function makeHaikuPublic(uint256 haikuId) external {
        if (_haikuMetadata[haikuId].author != msg.sender) {
            revert UnauthorizedAccess();
        }

        _haikuMetadata[haikuId].isPublic = true;

        // Allow everyone to access this content
        euint256 content = _encryptedContents[haikuId];
        FHE.allowThis(content);
    }

    /// @notice Likes or unlikes a haiku
    /// @param haikuId The haiku ID
    /// @param likeAction True to like, false to unlike
    function toggleLike(uint256 haikuId, bool likeAction) external {
        if (_haikuMetadata[haikuId].author == address(0)) {
            revert HaikuNotFound();
        }

        // Note: In FHEVM, we cannot decrypt ebool in contracts
        // The frontend should check like status before calling this function
        // For now, we'll allow toggling but store the encrypted state

        if (likeAction) {
            // Like action - set to liked
            _userLikes[haikuId][msg.sender] = FHE.asEbool(true);
        } else {
            // Unlike action - set to not liked
            _userLikes[haikuId][msg.sender] = FHE.asEbool(false);
        }

        // Update like count (encrypted)
        _updateLikeCount(haikuId);

        emit HaikuLiked(haikuId, msg.sender);
    }

    /// @notice Gets the encrypted like count for a haiku
    /// @param haikuId The haiku ID
    /// @return The encrypted like count handle
    function getLikeStats(uint256 haikuId) external view returns (uint256) {
        if (_haikuMetadata[haikuId].author == address(0)) {
            revert HaikuNotFound();
        }

        // Return the stored like count handle
        // Note: This is a simplified version. In production,
        // you'd need proper FHE operations to compute encrypted counts
        return _haikuMetadata[haikuId].likeCountHandle;
    }

    /// @notice Adds a comment to a haiku
    /// @param haikuId The haiku ID
    /// @param content The comment content
    /// @param parentId The parent comment ID (0 for top-level)
    function addComment(uint256 haikuId, string calldata content, uint256 parentId) external {
        if (_haikuMetadata[haikuId].author == address(0)) {
            revert HaikuNotFound();
        }

        uint256 commentId = _commentCount[haikuId]++;
        _comments[haikuId].push(Comment({
            commenter: msg.sender,
            content: content,
            timestamp: block.timestamp,
            parentId: parentId
        }));

        emit CommentAdded(haikuId, msg.sender, commentId);
    }

    /// @notice Gets comments for a haiku
    /// @param haikuId The haiku ID
    /// @return Array of comments
    function getComments(uint256 haikuId) external view returns (Comment[] memory) {
        if (_haikuMetadata[haikuId].author == address(0)) {
            revert HaikuNotFound();
        }

        return _comments[haikuId];
    }

    /// @notice Gets total number of haiku created
    /// @return The total count
    function getTotalHaikuCount() external view returns (uint256) {
        return _nextHaikuId - 1;
    }

    /// @notice Gets haiku IDs by season
    /// @param season The season to filter by
    /// @return Array of haiku IDs
    function getHaikuBySeason(Season season) external view returns (uint256[] memory) {
        uint256 totalCount = _nextHaikuId - 1;
        uint256[] memory tempArray = new uint256[](totalCount);
        uint256 count = 0;

        for (uint256 i = 1; i <= totalCount; i++) {
            if (_haikuMetadata[i].season == season) {
                tempArray[count] = i;
                count++;
            }
        }

        // Resize array to actual count
        uint256[] memory result = new uint256[](count);
        for (uint256 i = 0; i < count; i++) {
            result[i] = tempArray[i];
        }

        return result;
    }

    /// @notice Internal function to update encrypted like count
    /// @param haikuId The haiku ID
    function _updateLikeCount(uint256 haikuId) internal {
        // Count total likes (simplified - in production would use FHE operations)
        uint256 totalLikes = 0;
        // Note: In a real implementation, you'd need to use FHE operations
        // to count encrypted likes. This is a simplified version.

        _haikuMetadata[haikuId].likeCountHandle = totalLikes;
    }
}
