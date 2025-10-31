import { FhevmType } from "@fhevm/hardhat-plugin";
import { task } from "hardhat/config";
import type { TaskArguments } from "hardhat/types";

/**
 * Tutorial: Deploy and Interact Locally (--network localhost)
 * ===========================================================
 *
 * 1. From a separate terminal window:
 *
 *   npx hardhat node
 *
 * 2. Deploy the CryptoHaiku contract
 *
 *   npx hardhat --network localhost deploy
 *
 * 3. Interact with the CryptoHaiku contract
 *
 *   npx hardhat --network localhost haiku:create --content 12345 --season 0
 *   npx hardhat --network localhost haiku:list
 *   npx hardhat --network localhost haiku:view --id 1
 *   npx hardhat --network localhost haiku:like --id 1
 *   npx hardhat --network localhost haiku:comment --id 1 --text "Beautiful haiku!"
 *
 *
 * Tutorial: Deploy and Interact on Sepolia (--network sepolia)
 * ===========================================================
 *
 * 1. Deploy the CryptoHaiku contract
 *
 *   npx hardhat --network sepolia deploy
 *
 * 2. Interact with the CryptoHaiku contract
 *
 *   npx hardhat --network sepolia haiku:create --content 12345 --season 0
 *   npx hardhat --network sepolia haiku:list
 *   npx hardhat --network sepolia haiku:view --id 1
 *   npx hardhat --network sepolia haiku:like --id 1
 *   npx hardhat --network sepolia haiku:comment --id 1 --text "Beautiful haiku!"
 *
 */

/**
 * Example:
 *   - npx hardhat --network localhost haiku:address
 *   - npx hardhat --network sepolia haiku:address
 */
task("haiku:address", "Prints the CryptoHaiku contract address").setAction(async function (_taskArguments: TaskArguments, hre) {
  const { deployments } = hre;

  const cryptoHaiku = await deployments.get("CryptoHaiku");

  console.log("CryptoHaiku contract address is " + cryptoHaiku.address);
});

/**
 * Example:
 *   - npx hardhat --network localhost haiku:create --content 12345 --season 0
 *   - npx hardhat --network sepolia haiku:create --content 12345 --season 0
 */
task("haiku:create", "Creates a new encrypted haiku")
  .addOptionalParam("address", "Optionally specify the CryptoHaiku contract address")
  .addParam("content", "The haiku content hash (as number)")
  .addParam("season", "Season: 0=Spring, 1=Summer, 2=Autumn, 3=Winter")
  .setAction(async function (taskArguments: TaskArguments, hre) {
    const { ethers, deployments, fhevm } = hre;

    const content = parseInt(taskArguments.content);
    const season = parseInt(taskArguments.season);

    if (!Number.isInteger(content)) {
      throw new Error(`Argument --content is not an integer`);
    }
    if (season < 0 || season > 3) {
      throw new Error(`Argument --season must be 0-3`);
    }

    await fhevm.initializeCLIApi();

    const cryptoHaikuDeployment = taskArguments.address
      ? { address: taskArguments.address }
      : await deployments.get("CryptoHaiku");
    console.log(`CryptoHaiku: ${cryptoHaikuDeployment.address}`);

    const signers = await ethers.getSigners();
    const cryptoHaikuContract = await ethers.getContractAt("CryptoHaiku", cryptoHaikuDeployment.address);

    // Encrypt the content
    const encryptedContent = await fhevm
      .createEncryptedInput(cryptoHaikuDeployment.address, signers[0].address)
      .add256(content)
      .encrypt();

    const tx = await cryptoHaikuContract
      .connect(signers[0])
      .createHaiku(encryptedContent.handles[0], encryptedContent.inputProof, season);
    console.log(`Creating haiku... tx:${tx.hash}`);

    const receipt = await tx.wait();
    console.log(`tx:${tx.hash} status=${receipt?.status}`);

    // Extract haiku ID from event
    const event = receipt?.logs.find(log => {
      try {
        const parsed = cryptoHaikuContract.interface.parseLog(log);
        return parsed?.name === "HaikuCreated";
      } catch {
        return false;
      }
    });

    if (event) {
      const parsedEvent = cryptoHaikuContract.interface.parseLog(event);
      console.log(`Haiku created with ID: ${parsedEvent?.args[0]}`);
    }

    console.log(`CryptoHaiku createHaiku(${content}, season=${season}) succeeded!`);
  });

/**
 * Example:
 *   - npx hardhat --network localhost haiku:list
 *   - npx hardhat --network sepolia haiku:list
 */
task("haiku:list", "Lists all haiku with metadata")
  .addOptionalParam("address", "Optionally specify the CryptoHaiku contract address")
  .setAction(async function (taskArguments: TaskArguments, hre) {
    const { ethers, deployments } = hre;

    const cryptoHaikuDeployment = taskArguments.address
      ? { address: taskArguments.address }
      : await deployments.get("CryptoHaiku");
    console.log(`CryptoHaiku: ${cryptoHaikuDeployment.address}`);

    const cryptoHaikuContract = await ethers.getContractAt("CryptoHaiku", cryptoHaikuDeployment.address);

    const totalCount = await cryptoHaikuContract.getTotalHaikuCount();
    console.log(`Total haiku: ${totalCount}`);

    if (totalCount === 0n) {
      console.log("No haiku found.");
      return;
    }

    const seasonNames = ["Spring", "Summer", "Autumn", "Winter"];

    for (let i = 1; i <= totalCount; i++) {
      try {
        const [author, timestamp, season] = await cryptoHaikuContract.getHaikuMetadata(i);
        const date = new Date(Number(timestamp) * 1000);
        console.log(`ID ${i}: Author ${author}, Season ${seasonNames[season]}, Created ${date.toISOString()}`);
      } catch (error) {
        console.log(`ID ${i}: Error reading metadata`);
      }
    }
  });

/**
 * Example:
 *   - npx hardhat --network localhost haiku:view --id 1
 *   - npx hardhat --network sepolia haiku:view --id 1
 */
task("haiku:view", "Views encrypted haiku content (if authorized)")
  .addOptionalParam("address", "Optionally specify the CryptoHaiku contract address")
  .addParam("id", "The haiku ID to view")
  .setAction(async function (taskArguments: TaskArguments, hre) {
    const { ethers, deployments, fhevm } = hre;

    const haikuId = parseInt(taskArguments.id);
    if (!Number.isInteger(haikuId) || haikuId <= 0) {
      throw new Error(`Argument --id must be a positive integer`);
    }

    await fhevm.initializeCLIApi();

    const cryptoHaikuDeployment = taskArguments.address
      ? { address: taskArguments.address }
      : await deployments.get("CryptoHaiku");
    console.log(`CryptoHaiku: ${cryptoHaikuDeployment.address}`);

    const signers = await ethers.getSigners();
    const cryptoHaikuContract = await ethers.getContractAt("CryptoHaiku", cryptoHaikuDeployment.address);

    try {
      // Get metadata first
      const [author, timestamp, season] = await cryptoHaikuContract.getHaikuMetadata(haikuId);
      const seasonNames = ["Spring", "Summer", "Autumn", "Winter"];
      const date = new Date(Number(timestamp) * 1000);

      console.log(`Haiku ID ${haikuId}:`);
      console.log(`  Author: ${author}`);
      console.log(`  Season: ${seasonNames[season]}`);
      console.log(`  Created: ${date.toISOString()}`);

      // Try to get encrypted content
      const encryptedContent = await cryptoHaikuContract.getEncryptedHaiku(haikuId);
      console.log(`  Encrypted Content: ${encryptedContent}`);

      // Try to decrypt (will fail if not authorized)
      try {
        const decryptedContent = await fhevm.userDecryptEuint(
          FhevmType.euint256,
          encryptedContent,
          cryptoHaikuDeployment.address,
          signers[0],
        );
        console.log(`  Decrypted Content: ${decryptedContent}`);
      } catch (decryptError) {
        console.log(`  Cannot decrypt: Not authorized or wrong signer`);
      }

      // Get comments
      const comments = await cryptoHaikuContract.getComments(haikuId);
      console.log(`  Comments: ${comments.length}`);
      comments.forEach((comment, index) => {
        console.log(`    ${index + 1}. ${comment.commenter}: "${comment.content}"`);
      });

    } catch (error) {
      console.error(`Error viewing haiku ${haikuId}:`, error.message);
    }
  });

/**
 * Example:
 *   - npx hardhat --network localhost haiku:like --id 1
 *   - npx hardhat --network sepolia haiku:like --id 1
 */
task("haiku:like", "Likes or unlikes a haiku")
  .addOptionalParam("address", "Optionally specify the CryptoHaiku contract address")
  .addParam("id", "The haiku ID to like")
  .addOptionalParam("unlike", "Set to true to unlike instead of like", false)
  .setAction(async function (taskArguments: TaskArguments, hre) {
    const { ethers, deployments } = hre;

    const haikuId = parseInt(taskArguments.id);
    const unlike = taskArguments.unlike === "true";

    if (!Number.isInteger(haikuId) || haikuId <= 0) {
      throw new Error(`Argument --id must be a positive integer`);
    }

    const cryptoHaikuDeployment = taskArguments.address
      ? { address: taskArguments.address }
      : await deployments.get("CryptoHaiku");
    console.log(`CryptoHaiku: ${cryptoHaikuDeployment.address}`);

    const signers = await ethers.getSigners();
    const cryptoHaikuContract = await ethers.getContractAt("CryptoHaiku", cryptoHaikuDeployment.address);

    const tx = await cryptoHaikuContract
      .connect(signers[0])
      .toggleLike(haikuId, !unlike); // true to like, false to unlike

    console.log(`${unlike ? 'Unliking' : 'Liking'} haiku ${haikuId}... tx:${tx.hash}`);

    const receipt = await tx.wait();
    console.log(`tx:${tx.hash} status=${receipt?.status}`);

    console.log(`CryptoHaiku ${unlike ? 'unlike' : 'like'}(${haikuId}) succeeded!`);
  });

/**
 * Example:
 *   - npx hardhat --network localhost haiku:comment --id 1 --text "Beautiful haiku!"
 *   - npx hardhat --network sepolia haiku:comment --id 1 --text "Beautiful haiku!"
 */
task("haiku:comment", "Adds a comment to a haiku")
  .addOptionalParam("address", "Optionally specify the CryptoHaiku contract address")
  .addParam("id", "The haiku ID to comment on")
  .addParam("text", "The comment text")
  .addOptionalParam("parent", "Parent comment ID (0 for top-level)", "0")
  .setAction(async function (taskArguments: TaskArguments, hre) {
    const { ethers, deployments } = hre;

    const haikuId = parseInt(taskArguments.id);
    const text = taskArguments.text;
    const parentId = parseInt(taskArguments.parent);

    if (!Number.isInteger(haikuId) || haikuId <= 0) {
      throw new Error(`Argument --id must be a positive integer`);
    }
    if (!text || text.trim().length === 0) {
      throw new Error(`Argument --text cannot be empty`);
    }

    const cryptoHaikuDeployment = taskArguments.address
      ? { address: taskArguments.address }
      : await deployments.get("CryptoHaiku");
    console.log(`CryptoHaiku: ${cryptoHaikuDeployment.address}`);

    const signers = await ethers.getSigners();
    const cryptoHaikuContract = await ethers.getContractAt("CryptoHaiku", cryptoHaikuDeployment.address);

    const tx = await cryptoHaikuContract
      .connect(signers[0])
      .addComment(haikuId, text, parentId);

    console.log(`Adding comment to haiku ${haikuId}... tx:${tx.hash}`);

    const receipt = await tx.wait();
    console.log(`tx:${tx.hash} status=${receipt?.status}`);

    console.log(`CryptoHaiku addComment(${haikuId}, "${text}") succeeded!`);
  });

/**
 * Example:
 *   - npx hardhat --network localhost haiku:season --season 0
 *   - npx hardhat --network sepolia haiku:season --season 0
 */
task("haiku:season", "Lists haiku by season")
  .addOptionalParam("address", "Optionally specify the CryptoHaiku contract address")
  .addParam("season", "Season: 0=Spring, 1=Summer, 2=Autumn, 3=Winter")
  .setAction(async function (taskArguments: TaskArguments, hre) {
    const { ethers, deployments } = hre;

    const season = parseInt(taskArguments.season);
    if (season < 0 || season > 3) {
      throw new Error(`Argument --season must be 0-3`);
    }

    const seasonNames = ["Spring", "Summer", "Autumn", "Winter"];

    const cryptoHaikuDeployment = taskArguments.address
      ? { address: taskArguments.address }
      : await deployments.get("CryptoHaiku");
    console.log(`CryptoHaiku: ${cryptoHaikuDeployment.address}`);

    const cryptoHaikuContract = await ethers.getContractAt("CryptoHaiku", cryptoHaikuDeployment.address);

    const haikuIds = await cryptoHaikuContract.getHaikuBySeason(season);
    console.log(`${seasonNames[season]} haiku (${haikuIds.length}):`);

    for (const haikuId of haikuIds) {
      try {
        const [author, timestamp] = await cryptoHaikuContract.getHaikuMetadata(haikuId);
        const date = new Date(Number(timestamp) * 1000);
        console.log(`  ID ${haikuId}: ${author} - ${date.toISOString()}`);
      } catch (error) {
        console.log(`  ID ${haikuId}: Error reading metadata`);
      }
    }
  });

/**
 * Example:
 *   - npx hardhat --network localhost haiku:grant-access --id 1 --to 0x1234...
 *   - npx hardhat --network sepolia haiku:grant-access --id 1 --to 0x1234...
 */
task("haiku:grant-access", "Grants access to a private haiku")
  .addOptionalParam("address", "Optionally specify the CryptoHaiku contract address")
  .addParam("id", "The haiku ID")
  .addParam("to", "The address to grant access to")
  .setAction(async function (taskArguments: TaskArguments, hre) {
    const { ethers, deployments } = hre;

    const haikuId = parseInt(taskArguments.id);
    const toAddress = taskArguments.to;

    if (!Number.isInteger(haikuId) || haikuId <= 0) {
      throw new Error(`Argument --id must be a positive integer`);
    }
    if (!ethers.isAddress(toAddress)) {
      throw new Error(`Argument --to must be a valid Ethereum address`);
    }

    const cryptoHaikuDeployment = taskArguments.address
      ? { address: taskArguments.address }
      : await deployments.get("CryptoHaiku");
    console.log(`CryptoHaiku: ${cryptoHaikuDeployment.address}`);

    const signers = await ethers.getSigners();
    const cryptoHaikuContract = await ethers.getContractAt("CryptoHaiku", cryptoHaikuDeployment.address);

    const tx = await cryptoHaikuContract
      .connect(signers[0])
      .allowHaikuAccess(haikuId, toAddress);

    console.log(`Granting access to haiku ${haikuId} for ${toAddress}... tx:${tx.hash}`);

    const receipt = await tx.wait();
    console.log(`tx:${tx.hash} status=${receipt?.status}`);

    console.log(`CryptoHaiku allowHaikuAccess(${haikuId}, ${toAddress}) succeeded!`);
  });

/**
 * Example:
 *   - npx hardhat --network localhost haiku:make-public --id 1
 *   - npx hardhat --network sepolia haiku:make-public --id 1
 */
task("haiku:make-public", "Makes a haiku publicly accessible")
  .addOptionalParam("address", "Optionally specify the CryptoHaiku contract address")
  .addParam("id", "The haiku ID to make public")
  .setAction(async function (taskArguments: TaskArguments, hre) {
    const { ethers, deployments } = hre;

    const haikuId = parseInt(taskArguments.id);
    if (!Number.isInteger(haikuId) || haikuId <= 0) {
      throw new Error(`Argument --id must be a positive integer`);
    }

    const cryptoHaikuDeployment = taskArguments.address
      ? { address: taskArguments.address }
      : await deployments.get("CryptoHaiku");
    console.log(`CryptoHaiku: ${cryptoHaikuDeployment.address}`);

    const signers = await ethers.getSigners();
    const cryptoHaikuContract = await ethers.getContractAt("CryptoHaiku", cryptoHaikuDeployment.address);

    const tx = await cryptoHaikuContract
      .connect(signers[0])
      .makeHaikuPublic(haikuId);

    console.log(`Making haiku ${haikuId} public... tx:${tx.hash}`);

    const receipt = await tx.wait();
    console.log(`tx:${tx.hash} status=${receipt?.status}`);

    console.log(`CryptoHaiku makeHaikuPublic(${haikuId}) succeeded!`);
  });
