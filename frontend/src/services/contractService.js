import { ethers } from 'ethers';
import toast from 'react-hot-toast';
import { loadContractABIs, ERC20_ABI } from './contractABI';

// Contract addresses - get from environment variables
const AIRDROP_DISTRIBUTOR_ADDRESS = process.env.REACT_APP_AIRDROP_CONTRACT_ADDRESS || '';

// Global ABI storage
let AIRDROP_DISTRIBUTOR_ABI = null;
let AIRDROP_TOKEN_ABI = null;
let AIRDROP_TOKEN_BYTECODE = null;

class ContractService {
  constructor(provider, signer, account) {
    this.provider = provider;
    this.signer = signer;
    this.account = account;
    this.distributorContract = null;
    this.initialized = false;
    this.initPromise = null;
  }

  async init() {
    // Prevent duplicate initialization
    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = this._doInit();
    return this.initPromise;
  }

  async _doInit() {
    try {
      if (!AIRDROP_DISTRIBUTOR_ADDRESS) {
        throw new Error('Distributor contract address not configured, please check REACT_APP_AIRDROP_CONTRACT_ADDRESS environment variable');
      }

      if (!AIRDROP_DISTRIBUTOR_ABI) {
        const abis = await loadContractABIs();
        AIRDROP_DISTRIBUTOR_ABI = abis.AIRDROP_DISTRIBUTOR_ABI;
        AIRDROP_TOKEN_ABI = abis.AIRDROP_TOKEN_ABI;
        AIRDROP_TOKEN_BYTECODE = abis.AIRDROP_TOKEN_BYTECODE;
      }

      if (!this.signer) {
        throw new Error('Please connect wallet first');
      }

      if (this.signer && AIRDROP_DISTRIBUTOR_ADDRESS && AIRDROP_DISTRIBUTOR_ABI) {
        this.distributorContract = new ethers.Contract(
          AIRDROP_DISTRIBUTOR_ADDRESS,
          AIRDROP_DISTRIBUTOR_ABI,
          this.signer
        );
      }

      this.initialized = true;
    } catch (error) {
      console.error('Failed to initialize contract service:', error);
      this.initialized = false;
      this.initPromise = null; // Reset, allow retry
      throw error;
    }
  }

  async ensureInitialized() {
    if (!this.initialized) {
      await this.init();
    }
    if (!this.initialized) {
      throw new Error('Contract service initialization failed');
    }
  }

  // Get ERC20 token contract instance
  getTokenContract(tokenAddress) {
    if (!this.signer) {
      throw new Error('Please connect wallet first');
    }
    return new ethers.Contract(tokenAddress, ERC20_ABI, this.signer);
  }

  // Create new ERC20 token
  async createToken(tokenConfig) {
    if (!this.signer) {
      throw new Error('Please connect wallet first');
    }

    await this.ensureInitialized();

    try {
      toast.loading('Creating token...', { id: 'create-token' });
      
      const contractFactory = new ethers.ContractFactory(
        AIRDROP_TOKEN_ABI,
        AIRDROP_TOKEN_BYTECODE,
        this.signer
      );

      const contract = await contractFactory.deploy(
        tokenConfig.name,
        tokenConfig.symbol,
        tokenConfig.decimals,
        ethers.parseEther(tokenConfig.totalSupply.toString()),
        tokenConfig.owner || this.account
      );

      await contract.waitForDeployment();
      const address = await contract.getAddress();

      toast.success('Token created successfully!', { id: 'create-token' });

      return {
        address: address,
        txHash: contract.deploymentTransaction().hash
      };
    } catch (error) {
      console.error('Failed to create token:', error);
      toast.error(`Failed to create token: ${error.message}`, { id: 'create-token' });
      throw error;
    }
  }

  // Check token allowance
  async checkTokenAllowance(tokenAddress, spenderAddress) {
    if (!this.provider || !this.account) {
      throw new Error('Please connect wallet first');
    }

    try {
      // First validate address format
      if (!ethers.isAddress(tokenAddress)) {
        throw new Error('Invalid token address');
      }
      
      if (!ethers.isAddress(spenderAddress)) {
        throw new Error('Invalid spender address');
      }

      // Check if address is a contract address
      const tokenCode = await this.provider.getCode(tokenAddress);
      if (tokenCode === '0x') {
        throw new Error('Token address is not a valid contract address');
      }

      const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, this.provider);
      
      // Try to call contract method with timeout and error handling
      const allowance = await tokenContract.allowance(this.account, spenderAddress);
      return allowance;
    } catch (error) {
      console.error('Failed to check token allowance:', error);
      
      // Provide more friendly error messages
      if (error.message.includes('could not decode result data')) {
        throw new Error('Token contract may not be standard ERC20 or network mismatch');
      } else if (error.message.includes('network')) {
        throw new Error('Network connection error, please check network settings');
      } else if (error.message.includes('Invalid')) {
        throw error; // Re-throw our custom errors
      } else {
        throw new Error(`Failed to check token allowance: ${error.message}`);
      }
    }
  }

  // Approve token
  async approveToken(tokenAddress, spenderAddress, amount) {
    if (!this.signer) {
      throw new Error('Please connect wallet first');
    }

    try {
      toast.loading('Approving token...', { id: 'approve-token' });

      const tokenContract = this.getTokenContract(tokenAddress);
      const amountWei = ethers.parseEther(amount.toString());
      
      const tx = await tokenContract.approve(spenderAddress, amountWei);
      await tx.wait();

      toast.success('Token approved successfully!', { id: 'approve-token' });

      return {
        txHash: tx.hash
      };
    } catch (error) {
      console.error('Failed to approve token:', error);
      toast.error(`Failed to approve token: ${error.message}`, { id: 'approve-token' });
      throw error;
    }
  }

  // Create airdrop project
  async createProject(projectConfig) {
    await this.ensureInitialized();
    
    if (!this.distributorContract) {
      throw new Error('Contract not initialized or wallet not connected');
    }

    try {
      toast.loading('Creating project...', { id: 'create-project' });

      // Prepare parameters
      const recordType = projectConfig.recordType === 'ONCHAIN' ? 0 : 1;
      const totalAmount = ethers.parseEther(projectConfig.totalAmount.toString());
      const queryDeadline = Math.floor(new Date(projectConfig.queryDeadline).getTime() / 1000);

      // First check token authorization
      const currentAllowance = await this.checkTokenAllowance(
        projectConfig.tokenAddress,
        AIRDROP_DISTRIBUTOR_ADDRESS
      );

      // If authorization is insufficient, authorize first
      if (currentAllowance < totalAmount) {
        await this.approveToken(
          projectConfig.tokenAddress,
          AIRDROP_DISTRIBUTOR_ADDRESS,
          projectConfig.totalAmount
        );
      }

      // Create project
      const tx = await this.distributorContract.createProject(
        projectConfig.name,
        projectConfig.description,
        projectConfig.logoUrl || '',
        projectConfig.websiteUrl || '',
        projectConfig.socialMediaUrls || [],
        projectConfig.tokenAddress,
        queryDeadline,
        recordType,
        totalAmount,
        projectConfig.sponsorGas || false
      );

      const receipt = await tx.wait();

      // Get project ID from events
      const projectCreatedEvent = receipt.logs.find(
        log => {
          try {
            const parsedLog = this.distributorContract.interface.parseLog(log);
            return parsedLog.name === 'ProjectCreated';
          } catch (e) {
            return false;
          }
        }
      );

      let contractProjectId = 0;
      if (projectCreatedEvent) {
        const parsedLog = this.distributorContract.interface.parseLog(projectCreatedEvent);
        contractProjectId = Number(parsedLog.args[0]);
      }

      toast.success('Project created successfully!', { id: 'create-project' });

      return {
        contractProjectId,
        txHash: tx.hash
      };
    } catch (error) {
      console.error('Failed to create project:', error);
      toast.error(`Failed to create project: ${error.message}`, { id: 'create-project' });
      throw error;
    }
  }

  // Get project information
  async getProjectInfo(projectId) {
    if (!this.provider) {
      throw new Error('Please connect wallet first');
    }

    await this.ensureInitialized();

    try {
      const contract = new ethers.Contract(
        AIRDROP_DISTRIBUTOR_ADDRESS,
        AIRDROP_DISTRIBUTOR_ABI,
        this.provider
      );

      const projectInfo = await contract.getProject(projectId);

      return {
        name: projectInfo.name,
        description: projectInfo.description,
        logoUrl: projectInfo.logoUrl,
        websiteUrl: projectInfo.websiteUrl,
        socialMediaUrls: projectInfo.socialMediaUrls,
        token: projectInfo.token,
        queryDeadline: new Date(Number(projectInfo.queryDeadline) * 1000),
        recordType: projectInfo.recordType === 0 ? 'ONCHAIN' : 'OFFCHAIN',
        merkleRoot: projectInfo.merkleRoot,
        isActive: projectInfo.isActive,
        creator: projectInfo.creator,
        totalAmount: ethers.formatEther(projectInfo.totalAmount),
        claimedAmount: ethers.formatEther(projectInfo.claimedAmount)
      };
    } catch (error) {
      console.error('Failed to get project information:', error);
      throw error;
    }
  }

  // Get user claim information
  async getUserClaimInfo(projectId, userAddress) {
    if (!this.provider) {
      throw new Error('Please connect wallet first');
    }

    await this.ensureInitialized();

    try {
      const contract = new ethers.Contract(
        AIRDROP_DISTRIBUTOR_ADDRESS,
        AIRDROP_DISTRIBUTOR_ABI,
        this.provider
      );

      const claimInfo = await contract.getUserClaimInfo(projectId, userAddress || this.account);

      return {
        amount: ethers.formatEther(claimInfo.amount),
        claimed: claimInfo.claimed
      };
    } catch (error) {
      console.error('Failed to get user claim information:', error);
      throw error;
    }
  }

  // Claim airdrop (onchain record method)
  async claimOnchain(projectId) {
    await this.ensureInitialized();
    
    if (!this.distributorContract) {
      throw new Error('Contract not initialized or wallet not connected');
    }

    try {
      toast.loading('Claiming airdrop...', { id: 'claim-airdrop' });

      const tx = await this.distributorContract.claimOnchain(projectId);
      const receipt = await tx.wait();

      toast.success('Airdrop claimed successfully!', { id: 'claim-airdrop' });

      return {
        success: true,
        txHash: receipt.hash,
        receipt
      };
    } catch (error) {
      console.error('Failed to claim airdrop:', error);
      toast.error(`Failed to claim airdrop: ${error.message}`, { id: 'claim-airdrop' });
      throw error;
    }
  }

  // Claim airdrop (offchain record method)
  async claimOffchain(projectId, amount, merkleProof) {
    await this.ensureInitialized();
    
    if (!this.distributorContract) {
      throw new Error('Contract not initialized or wallet not connected');
    }

    try {
      toast.loading('Claiming airdrop...', { id: 'claim-airdrop' });

      const amountWei = ethers.parseEther(amount.toString());
      const tx = await this.distributorContract.claimOffchain(projectId, amountWei, merkleProof);
      const receipt = await tx.wait();

      toast.success('Airdrop claimed successfully!', { id: 'claim-airdrop' });

      return {
        success: true,
        txHash: receipt.hash,
        receipt
      };
    } catch (error) {
      console.error('Failed to claim airdrop:', error);
      toast.error(`Failed to claim airdrop: ${error.message}`, { id: 'claim-airdrop' });
      throw error;
    }
  }

  // Get token information
  async getTokenInfo(tokenAddress) {
    if (!this.provider) {
      throw new Error('Please connect wallet first');
    }

    try {
      // Validate address format
      if (!ethers.isAddress(tokenAddress)) {
        throw new Error('Invalid token address');
      }

      // Check if it's a contract address
      const tokenCode = await this.provider.getCode(tokenAddress);
      if (tokenCode === '0x') {
        throw new Error('Address is not a valid contract address');
      }

      const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, this.provider);

      const [name, symbol, decimals] = await Promise.all([
        tokenContract.name(),
        tokenContract.symbol(),
        tokenContract.decimals()
      ]);

      let balance = '0';
      if (this.account) {
        const balanceWei = await tokenContract.balanceOf(this.account);
        balance = ethers.formatEther(balanceWei);
      }

      return {
        name,
        symbol,
        decimals: Number(decimals),
        balance
      };
    } catch (error) {
      console.error('Failed to get token information:', error);
      
      // Provide more friendly error messages
      if (error.message.includes('could not decode result data')) {
        throw new Error('Token contract may not be standard ERC20');
      } else if (error.message.includes('Invalid') || error.message.includes('not a valid')) {
        throw error; // Re-throw our custom errors
      } else {
        throw new Error(`Failed to get token information: ${error.message}`);
      }
    }
  }
}

// Factory function to create contract service instance
export const createContractService = (provider, signer, account) => {
  return new ContractService(provider, signer, account);
};

export default ContractService; 