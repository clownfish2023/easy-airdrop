const { ethers } = require('ethers');
const { decryptPrivateKey } = require('../utils/encryption');

class BackendContractService {
  constructor() {
    this.provider = null;
    this.airdropContractAddress = process.env.AIRDROP_CONTRACT_ADDRESS;
    this.rpcUrl = process.env.RPC_URL || 'http://127.0.0.1:8545';
    this.airdropABI = null;
  }

  async init() {
    try {
      // Initialize provider
      this.provider = new ethers.JsonRpcProvider(this.rpcUrl);
      
      // Load ABI from file
      const fs = require('fs');
      const path = require('path');
      const abiPath = path.join(__dirname, '../contracts/AirdropDistributor.json');
      
      if (fs.existsSync(abiPath)) {
        const contractData = JSON.parse(fs.readFileSync(abiPath, 'utf8'));
        this.airdropABI = contractData.abi;
      } else {
        throw new Error('Contract ABI file not found');
      }
      
      if (!this.airdropContractAddress) {
        throw new Error('AIRDROP_CONTRACT_ADDRESS not configured');
      }
      
    } catch (error) {
      console.error('Failed to initialize backend contract service:', error);
      throw error;
    }
  }

  async setUserAmount(projectId, contractId, userAddress, amount, encryptedPrivateKey) {
    try {
      if (!this.provider || !this.airdropABI) {
        await this.init();
      }

      // Decrypt private key
      const privateKey = decryptPrivateKey(encryptedPrivateKey);
      
      // Create wallet from private key
      const wallet = new ethers.Wallet(privateKey, this.provider);
      
      // Create contract instance
      const contract = new ethers.Contract(
        this.airdropContractAddress,
        this.airdropABI,
        wallet
      );
      
      // Convert amount to BigInt (assuming 18 decimals)
      const amountWei = ethers.parseEther(amount.toString());
      
      console.log(`Recording onchain: Project ${contractId}, User ${userAddress}, Amount ${amount}`);
      
      // Call setUserAmount
      const tx = await contract.setUserAmount(
        contractId,
        userAddress,
        amountWei
      );
      
      console.log(`Transaction submitted: ${tx.hash}`);
      
      // Wait for confirmation
      const receipt = await tx.wait();
      
      console.log(`Transaction confirmed: ${tx.hash}, Gas used: ${receipt.gasUsed}`);
      
      return {
        success: true,
        txHash: tx.hash,
        gasUsed: receipt.gasUsed.toString(),
        blockNumber: receipt.blockNumber
      };
      
    } catch (error) {
      console.error('Failed to set user amount onchain:', error);
      throw new Error(`Contract call failed: ${error.message}`);
    }
  }

  async getUserAmount(contractId, userAddress) {
    try {
      if (!this.provider || !this.airdropABI) {
        await this.init();
      }
      
      // Create contract instance (read-only)
      const contract = new ethers.Contract(
        this.airdropContractAddress,
        this.airdropABI,
        this.provider
      );
      
      // Get user amount
      const amount = await contract.getUserAmount(contractId, userAddress);
      
      return ethers.formatEther(amount);
      
    } catch (error) {
      console.error('Failed to get user amount from contract:', error);
      return '0';
    }
  }
}

module.exports = new BackendContractService(); 