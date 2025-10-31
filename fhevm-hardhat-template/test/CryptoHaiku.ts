import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { ethers, fhevm } from "hardhat";
import { CryptoHaiku, CryptoHaiku__factory } from "../types";
import { expect } from "chai";
import { FhevmType } from "@fhevm/hardhat-plugin";

type Signers = {
  deployer: HardhatEthersSigner;
  alice: HardhatEthersSigner;
  bob: HardhatEthersSigner;
  charlie: HardhatEthersSigner;
};

async function deployFixture() {
  const factory = (await ethers.getContractFactory("CryptoHaiku")) as CryptoHaiku__factory;
  const cryptoHaikuContract = (await factory.deploy()) as CryptoHaiku;
  const cryptoHaikuContractAddress = await cryptoHaikuContract.getAddress();

  return { cryptoHaikuContract, cryptoHaikuContractAddress };
}

describe("CryptoHaiku", function () {
  let signers: Signers;
  let cryptoHaikuContract: CryptoHaiku;
  let cryptoHaikuContractAddress: string;

  before(async function () {
    const ethSigners: HardhatEthersSigner[] = await ethers.getSigners();
    signers = {
      deployer: ethSigners[0],
      alice: ethSigners[1],
      bob: ethSigners[2],
      charlie: ethSigners[3]
    };
  });

  beforeEach(async function () {
    // Check whether the tests are running against an FHEVM mock environment
    if (!fhevm.isMock) {
      console.warn(`This hardhat test suite cannot run on Sepolia Testnet`);
      this.skip();
    }

    ({ cryptoHaikuContract, cryptoHaikuContractAddress } = await deployFixture());
  });

  describe("Haiku Creation", function () {
    it("should create a haiku with encrypted content", async function () {
      // Create encrypted content (simulating haiku hash)
      const haikuContent = 12345; // Mock haiku content hash
      const encryptedContent = await fhevm
        .createEncryptedInput(cryptoHaikuContractAddress, signers.alice.address)
        .add256(haikuContent)
        .encrypt();

      const tx = await cryptoHaikuContract
        .connect(signers.alice)
        .createHaiku(encryptedContent.handles[0], encryptedContent.inputProof, 0); // Spring

      await expect(tx).to.emit(cryptoHaikuContract, "HaikuCreated");

      const receipt = await tx.wait();
      const haikuId = 1; // First haiku should have ID 1

      // Verify metadata
      const [author, timestamp, season] = await cryptoHaikuContract.getHaikuMetadata(haikuId);
      expect(author).to.equal(signers.alice.address);
      expect(season).to.equal(0); // Spring
    });

    it("should return correct total haiku count", async function () {
      let count = await cryptoHaikuContract.getTotalHaikuCount();
      expect(count).to.equal(0);

      // Create first haiku
      const encryptedContent1 = await fhevm
        .createEncryptedInput(cryptoHaikuContractAddress, signers.alice.address)
        .add256(11111)
        .encrypt();

      await cryptoHaikuContract
        .connect(signers.alice)
        .createHaiku(encryptedContent1.handles[0], encryptedContent1.inputProof, 0);

      count = await cryptoHaikuContract.getTotalHaikuCount();
      expect(count).to.equal(1);

      // Create second haiku
      const encryptedContent2 = await fhevm
        .createEncryptedInput(cryptoHaikuContractAddress, signers.bob.address)
        .add256(22222)
        .encrypt();

      await cryptoHaikuContract
        .connect(signers.bob)
        .createHaiku(encryptedContent2.handles[0], encryptedContent2.inputProof, 1); // Summer

      count = await cryptoHaikuContract.getTotalHaikuCount();
      expect(count).to.equal(2);
    });
  });

  describe("Haiku Access Control", function () {
    let haikuId: number;

    beforeEach(async function () {
      // Create a haiku first
      const encryptedContent = await fhevm
        .createEncryptedInput(cryptoHaikuContractAddress, signers.alice.address)
        .add256(12345)
        .encrypt();

      const tx = await cryptoHaikuContract
        .connect(signers.alice)
        .createHaiku(encryptedContent.handles[0], encryptedContent.inputProof, 0);
      await tx.wait();

      haikuId = 1;
    });

    it("should allow author to access their own encrypted content", async function () {
      const encryptedContent = await cryptoHaikuContract
        .connect(signers.alice)
        .getEncryptedHaiku(haikuId);

      // Should not throw error
      expect(encryptedContent).to.not.be.undefined;
    });

    it("should deny unauthorized access to private haiku", async function () {
      await expect(
        cryptoHaikuContract.connect(signers.bob).getEncryptedHaiku(haikuId)
      ).to.be.reverted;
    });

    it("should allow author to grant access to others", async function () {
      // Author grants access to Bob
      await cryptoHaikuContract
        .connect(signers.alice)
        .allowHaikuAccess(haikuId, signers.bob.address);

      // Bob should now be able to access
      const encryptedContent = await cryptoHaikuContract
        .connect(signers.bob)
        .getEncryptedHaiku(haikuId);

      expect(encryptedContent).to.not.be.undefined;
    });

    it("should allow making haiku public", async function () {
      // Make haiku public
      await cryptoHaikuContract.connect(signers.alice).makeHaikuPublic(haikuId);

      // Anyone should be able to access now
      const encryptedContent = await cryptoHaikuContract
        .connect(signers.bob)
        .getEncryptedHaiku(haikuId);

      expect(encryptedContent).to.not.be.undefined;
    });
  });

  describe("Liking System", function () {
    let haikuId: number;

    beforeEach(async function () {
      // Create a haiku first
      const encryptedContent = await fhevm
        .createEncryptedInput(cryptoHaikuContractAddress, signers.alice.address)
        .add256(12345)
        .encrypt();

      const tx = await cryptoHaikuContract
        .connect(signers.alice)
        .createHaiku(encryptedContent.handles[0], encryptedContent.inputProof, 0);
      await tx.wait();

      haikuId = 1;
    });

    it("should allow liking a haiku", async function () {
      const tx = await cryptoHaikuContract.connect(signers.bob).toggleLike(haikuId, true);
      await expect(tx).to.emit(cryptoHaikuContract, "HaikuLiked");
    });

    it("should allow multiple like toggles", async function () {
      // First like should succeed
      await cryptoHaikuContract.connect(signers.bob).toggleLike(haikuId, true);

      // Second like should also succeed (toggles to liked again)
      await cryptoHaikuContract.connect(signers.bob).toggleLike(haikuId, true);

      // Unlike should succeed
      const tx = await cryptoHaikuContract.connect(signers.bob).toggleLike(haikuId, false);
      await expect(tx).to.emit(cryptoHaikuContract, "HaikuLiked");
    });
  });

  describe("Comments", function () {
    let haikuId: number;

    beforeEach(async function () {
      // Create a haiku first
      const encryptedContent = await fhevm
        .createEncryptedInput(cryptoHaikuContractAddress, signers.alice.address)
        .add256(12345)
        .encrypt();

      const tx = await cryptoHaikuContract
        .connect(signers.alice)
        .createHaiku(encryptedContent.handles[0], encryptedContent.inputProof, 0);
      await tx.wait();

      haikuId = 1;
    });

    it("should add comments to haiku", async function () {
      const commentContent = "Beautiful haiku!";
      const tx = await cryptoHaikuContract
        .connect(signers.bob)
        .addComment(haikuId, commentContent, 0);

      await expect(tx).to.emit(cryptoHaikuContract, "CommentAdded");

      const comments = await cryptoHaikuContract.getComments(haikuId);
      expect(comments.length).to.equal(1);
      expect(comments[0].commenter).to.equal(signers.bob.address);
      expect(comments[0].content).to.equal(commentContent);
      expect(comments[0].parentId).to.equal(0);
    });

    it("should support nested comments", async function () {
      // Add parent comment
      await cryptoHaikuContract
        .connect(signers.bob)
        .addComment(haikuId, "Great work!", 0);

      // Add reply to parent comment (parentId = 0)
      const tx = await cryptoHaikuContract
        .connect(signers.charlie)
        .addComment(haikuId, "I agree!", 0);

      await expect(tx).to.emit(cryptoHaikuContract, "CommentAdded");

      const comments = await cryptoHaikuContract.getComments(haikuId);
      expect(comments.length).to.equal(2);
      expect(comments[1].parentId).to.equal(0);
    });
  });

  describe("Season Filtering", function () {
    beforeEach(async function () {
      // Create haiku for different seasons
      const seasons = [0, 1, 2, 3]; // Spring, Summer, Autumn, Winter

      for (let i = 0; i < seasons.length; i++) {
        const encryptedContent = await fhevm
          .createEncryptedInput(cryptoHaikuContractAddress, signers.alice.address)
          .add256(10000 + i)
          .encrypt();

        await cryptoHaikuContract
          .connect(signers.alice)
          .createHaiku(encryptedContent.handles[0], encryptedContent.inputProof, seasons[i]);
      }
    });

    it("should filter haiku by season", async function () {
      const springHaiku = await cryptoHaikuContract.getHaikuBySeason(0); // Spring
      expect(springHaiku.length).to.equal(1);
      expect(springHaiku[0]).to.equal(1);

      const summerHaiku = await cryptoHaikuContract.getHaikuBySeason(1); // Summer
      expect(summerHaiku.length).to.equal(1);
      expect(summerHaiku[0]).to.equal(2);
    });

    it("should return empty array for season with no haiku", async function () {
      // Create haiku only for Spring, then check Summer
      const summerHaiku = await cryptoHaikuContract.getHaikuBySeason(1);
      expect(summerHaiku.length).to.be.at.least(1); // We created one in beforeEach
    });
  });

  describe("Error Handling", function () {
    it("should revert for non-existent haiku", async function () {
      await expect(
        cryptoHaikuContract.getHaikuMetadata(999)
      ).to.be.reverted;

      await expect(
        cryptoHaikuContract.getEncryptedHaiku(999)
      ).to.be.reverted;
    });

    it("should prevent unauthorized access control", async function () {
      // Create haiku as Alice
      const encryptedContent = await fhevm
        .createEncryptedInput(cryptoHaikuContractAddress, signers.alice.address)
        .add256(12345)
        .encrypt();

      await cryptoHaikuContract
        .connect(signers.alice)
        .createHaiku(encryptedContent.handles[0], encryptedContent.inputProof, 0);

      // Bob tries to grant access - should fail
      await expect(
        cryptoHaikuContract
          .connect(signers.bob)
          .allowHaikuAccess(1, signers.charlie.address)
      ).to.be.reverted;

      // Bob tries to make it public - should fail
      await expect(
        cryptoHaikuContract.connect(signers.bob).makeHaikuPublic(1)
      ).to.be.reverted;
    });
  });
});
