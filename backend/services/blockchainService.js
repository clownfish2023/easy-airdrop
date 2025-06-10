const { ethers } = require('ethers');
const fs = require('fs');
const path = require('path');

// Read contract ABI and addresses
function getContractInfo() {
  try {
    // Read deployment information
    const deploymentPath = path.join(__dirname, '../../contracts/deployments/deployment.json');
    const deployment = JSON.parse(fs.readFileSync(deploymentPath, 'utf8'));
    
    // Read contract ABI
    const airdropDistributorABI = require('../../contracts/artifacts/contracts/AirdropDistributor.sol/AirdropDistributor.json').abi;
    const airdropTokenABI = require('../../contracts/artifacts/contracts/AirdropToken.sol/AirdropToken.json').abi;
    
    return {
      distributorAddress: deployment.airdropDistributor,
      distributorABI: airdropDistributorABI,
      tokenABI: airdropTokenABI
    };
  } catch (error) {
    console.error('Failed to read contract information:', error);
    throw new Error('Contract information unavailable, please deploy contracts first');
  }
}

// Get Provider and Signer
function getProviderAndSigner() {
  const rpcUrl = process.env.RPC_URL || 'http://localhost:8545';
  // If PRIVATE_KEY is not configured, use SPONSOR_PRIVATE_KEY as default
  const privateKey = process.env.PRIVATE_KEY || process.env.SPONSOR_PRIVATE_KEY;
  
  if (!privateKey) {
    throw new Error('Missing private key configuration: please set PRIVATE_KEY or SPONSOR_PRIVATE_KEY environment variable');
  }
  
  const provider = new ethers.JsonRpcProvider(rpcUrl);
  const signer = new ethers.Wallet(privateKey, provider);
  
  return { provider, signer };
}

/**
 * Create new ERC20 token
 * @param {Object} tokenConfig - Token configuration
 * @returns {Promise<{address: string, txHash: string}>}
 */
async function createToken(tokenConfig) {
  try {
    const { provider, signer } = getProviderAndSigner();
    const { tokenABI } = getContractInfo();
    
    // Get AirdropToken contract factory
    const contractFactory = new ethers.ContractFactory(
      tokenABI,
      require('../../contracts/artifacts/contracts/AirdropToken.sol/AirdropToken.json').bytecode,
      signer
    );
    
    // Deploy token contract
    const contract = await contractFactory.deploy(
      tokenConfig.name,
      tokenConfig.symbol,
      tokenConfig.decimals,
      ethers.parseEther(tokenConfig.totalSupply.toString()),
      tokenConfig.owner
    );
    
    await contract.waitForDeployment();
    const address = await contract.getAddress();
    
    console.log(`Token contract deployed successfully: ${address}`);
    
    return {
      address: address,
      txHash: contract.deploymentTransaction().hash
    };
    
  } catch (error) {
    console.error('Failed to create token:', error);
    throw new Error(`Failed to create token: ${error.message}`);
  }
}

/**
 * Deploy airdrop project to blockchain
 * @param {Object} projectConfig - Project configuration
 * @returns {Promise<{contractProjectId: number, txHash: string}>}
 */
async function deployProject(projectConfig) {
  try {
    const { provider, signer } = getProviderAndSigner();
    const { distributorAddress, distributorABI, tokenABI } = getContractInfo();
    
    // Prepare parameters
    const recordType = projectConfig.recordType === 'ONCHAIN' ? 0 : 1;
    const totalAmount = ethers.parseEther(projectConfig.totalAmount.toString());
    
    // First check and authorize tokens
    console.log('Checking token authorization...');
    const tokenContract = new ethers.Contract(projectConfig.tokenAddress, tokenABI, signer);
    
    // Check current allowance
    const currentAllowance = await tokenContract.allowance(await signer.getAddress(), distributorAddress);
    console.log(`Current allowance: ${ethers.formatEther(currentAllowance)}`);
    console.log(`Required allowance: ${ethers.formatEther(totalAmount)}`);
    
    // If allowance is insufficient, approve first
    if (currentAllowance < totalAmount) {
      console.log('Insufficient allowance, approving...');
      const approveTx = await tokenContract.approve(distributorAddress, totalAmount);
      await approveTx.wait();
      console.log(`Token authorization successful, transaction hash: ${approveTx.hash}`);
    }
    
    // Connect to AirdropDistributor contract
    const contract = new ethers.Contract(distributorAddress, distributorABI, signer);
    
    // Call createProject function
    console.log('Deploying project to blockchain...');
    const tx = await contract.createProject(
      projectConfig.name,
      projectConfig.description,
      projectConfig.logoUrl || '',
      projectConfig.websiteUrl || '',
      projectConfig.socialMediaUrls || [],
      projectConfig.tokenAddress,
      Math.floor(projectConfig.queryDeadline.getTime() / 1000), // Convert to Unix timestamp
      recordType,
      totalAmount,
      projectConfig.sponsorGas || false // Add sponsorGas parameter, default to false
    );
    
    // Wait for transaction confirmation
    const receipt = await tx.wait();
    
    // Get project ID from events
    const projectCreatedEvent = receipt.logs.find(
      log => log.fragment && log.fragment.name === 'ProjectCreated'
    );
    
    if (!projectCreatedEvent) {
      throw new Error('Cannot get project ID from transaction events');
    }
    
    const contractProjectId = projectCreatedEvent.args[0];
    
    console.log(`Project deployed successfully, contract project ID: ${contractProjectId}`);
    
    return {
      contractProjectId: Number(contractProjectId),
      txHash: tx.hash
    };
    
  } catch (error) {
    console.error('Failed to deploy project:', error);
    throw new Error(`Failed to deploy project: ${error.message}`);
  }
}

/**
 * Batch set user airdrop amounts (blockchain recording method)
 * @param {number} projectId - Project ID
 * @param {Array} userAmounts - User amounts array [{address, amount}]
 * @returns {Promise<{txHash: string}>}
 */
async function batchSetUserAmounts(projectId, userAmounts) {
  try {
    const { provider, signer } = getProviderAndSigner();
    const { distributorAddress, distributorABI } = getContractInfo();
    
    const contract = new ethers.Contract(distributorAddress, distributorABI, signer);
    
    const addresses = userAmounts.map(item => item.address);
    const amounts = userAmounts.map(item => ethers.parseEther(item.amount.toString()));
    
    const tx = await contract.batchSetUserAmounts(projectId, addresses, amounts);
    const receipt = await tx.wait();
    
    console.log(`Batch set user amounts successfully, transaction hash: ${tx.hash}`);
    
    return {
      txHash: tx.hash
    };
    
  } catch (error) {
    console.error('Failed to batch set user amounts:', error);
    throw new Error(`Failed to batch set user amounts: ${error.message}`);
  }
}

/**
 * Set Merkle tree root (off-blockchain recording method)
 * @param {number} projectId - Project ID
 * @param {string} merkleRoot - Merkle tree root
 * @returns {Promise<{txHash: string}>}
 */
async function setMerkleRoot(projectId, merkleRoot) {
  try {
    const { provider, signer } = getProviderAndSigner();
    const { distributorAddress, distributorABI } = getContractInfo();
    
    const contract = new ethers.Contract(distributorAddress, distributorABI, signer);
    
    const tx = await contract.setMerkleRoot(projectId, merkleRoot);
    const receipt = await tx.wait();
    
    console.log(`Set Merkle root successfully, transaction hash: ${tx.hash}`);
    
    return {
      txHash: tx.hash
    };
    
  } catch (error) {
    console.error('Failed to set Merkle root:', error);
    throw new Error(`Failed to set Merkle root: ${error.message}`);
  }
}

/**
 * Get project information
 * @param {number} projectId - Project ID
 * @returns {Promise<Object>} Project information
 */
async function getProjectInfo(projectId) {
  try {
    const { provider } = getProviderAndSigner();
    const { distributorAddress, distributorABI } = getContractInfo();
    
    const contract = new ethers.Contract(distributorAddress, distributorABI, provider);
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
    throw new Error(`Failed to get project information: ${error.message}`);
  }
}

/**
 * Get user claim information (blockchain recording method)
 * @param {number} projectId - Project ID
 * @param {string} userAddress - User address
 * @returns {Promise<{amount: string, claimed: boolean}>}
 */
async function getUserClaimInfo(projectId, userAddress) {
  try {
    const { provider } = getProviderAndSigner();
    const { distributorAddress, distributorABI } = getContractInfo();
    
    const contract = new ethers.Contract(distributorAddress, distributorABI, provider);
    const claimInfo = await contract.getUserClaimInfo(projectId, userAddress);
    
    return {
      amount: ethers.formatEther(claimInfo.amount),
      claimed: claimInfo.claimed
    };
    
  } catch (error) {
    console.error('Failed to get user claim information:', error);
    throw new Error(`Failed to get user claim information: ${error.message}`);
  }
}

/**
 * Get token information
 * @param {string} tokenAddress - Token address
 * @returns {Promise<Object>} Token information
 */
async function getTokenInfo(tokenAddress) {
  try {
    const { provider } = getProviderAndSigner();
    const { tokenABI } = getContractInfo();
    
    const contract = new ethers.Contract(tokenAddress, tokenABI, provider);
    
    const [name, symbol, decimals, totalSupply] = await Promise.all([
      contract.name(),
      contract.symbol(),
      contract.decimals(),
      contract.totalSupply()
    ]);
    
    return {
      name,
      symbol,
      decimals: Number(decimals),
      totalSupply: ethers.formatUnits(totalSupply, decimals)
    };
    
  } catch (error) {
    console.error('Failed to get token information:', error);
    throw new Error(`Failed to get token information: ${error.message}`);
  }
}

/**
 * Listen to contract events
 * @param {Function} callback - Event callback function
 */
function listenToEvents(callback) {
  try {
    const { provider } = getProviderAndSigner();
    const { distributorAddress, distributorABI } = getContractInfo();
    
    const contract = new ethers.Contract(distributorAddress, distributorABI, provider);
    
    // Listen for TokensClaimed events
    contract.on('TokensClaimed', (projectId, user, amount, event) => {
      callback('TokensClaimed', {
        projectId: Number(projectId),
        user,
        amount: ethers.formatEther(amount),
        txHash: event.transactionHash,
        blockNumber: event.blockNumber
      });
    });
    
    // Listen for ProjectCreated events
    contract.on('ProjectCreated', (projectId, name, token, creator, event) => {
      callback('ProjectCreated', {
        projectId: Number(projectId),
        name,
        token,
        creator,
        txHash: event.transactionHash,
        blockNumber: event.blockNumber
      });
    });
    
    console.log('Starting to listen to contract events');
    
  } catch (error) {
    console.error('Failed to listen to events:', error);
  }
}

module.exports = {
  createToken,
  deployProject,
  batchSetUserAmounts,
  setMerkleRoot,
  getProjectInfo,
  getUserClaimInfo,
  getTokenInfo,
  listenToEvents
}; 