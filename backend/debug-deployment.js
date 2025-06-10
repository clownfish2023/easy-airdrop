const { ethers } = require('ethers');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// Read contract information
function getContractInfo() {
  try {
    const deploymentPath = path.join(__dirname, '../contracts/deployments/deployment.json');
    const deployment = JSON.parse(fs.readFileSync(deploymentPath, 'utf8'));
    
    const airdropDistributorABI = require('../contracts/artifacts/contracts/AirdropDistributor.sol/AirdropDistributor.json').abi;
    const airdropTokenABI = require('../contracts/artifacts/contracts/AirdropToken.sol/AirdropToken.json').abi;
    
    return {
      distributorAddress: deployment.airdropDistributor,
      distributorABI: airdropDistributorABI,
      tokenABI: airdropTokenABI,
      deployment
    };
  } catch (error) {
    console.error('Failed to read contract information:', error);
    return null;
  }
}

// Get provider and signer
function getProviderAndSigner() {
  const rpcUrl = process.env.RPC_URL || 'http://127.0.0.1:8545';
  const privateKey = process.env.PRIVATE_KEY;
  
  if (!privateKey) {
    throw new Error('Please set PRIVATE_KEY environment variable');
  }
  
  const provider = new ethers.JsonRpcProvider(rpcUrl);
  const signer = new ethers.Wallet(privateKey, provider);
  
  return { provider, signer };
}

async function debugDeployment() {
  console.log('=== Airdrop Project Deployment Debug Tool ===\n');
  
  try {
    // 1. Check environment configuration
    console.log('1. Checking environment configuration...');
    console.log(`RPC URL: ${process.env.RPC_URL || 'http://127.0.0.1:8545'}`);
    console.log(`Network: ${process.env.NETWORK || 'local'}`);
    console.log(`Private key set: ${process.env.PRIVATE_KEY ? 'Yes' : 'No'}`);
    console.log();
    
    // 2. Check contract deployment
    console.log('2. Checking contract deployment status...');
    const contractInfo = getContractInfo();
    if (!contractInfo) {
      console.log('❌ Contract information unavailable, please deploy contracts first');
      return;
    }
    
    console.log(`✅ AirdropDistributor address: ${contractInfo.distributorAddress}`);
    console.log(`✅ Deployment network: ${contractInfo.deployment.network}`);
    console.log(`✅ Deployer: ${contractInfo.deployment.deployer}`);
    console.log();
    
    // 3. Check network connection
    console.log('3. Checking network connection...');
    const { provider, signer } = getProviderAndSigner();
    
    try {
      const network = await provider.getNetwork();
      const signerAddress = await signer.getAddress();
      const balance = await provider.getBalance(signerAddress);
      
      console.log(`✅ Network ID: ${network.chainId}`);
      console.log(`✅ Signer address: ${signerAddress}`);
      console.log(`✅ Account balance: ${ethers.formatEther(balance)} ETH`);
      console.log();
    } catch (error) {
      console.log(`❌ Network connection failed: ${error.message}`);
      return;
    }
    
    // 4. Check contract status
    console.log('4. Checking contract status...');
    try {
      const contract = new ethers.Contract(
        contractInfo.distributorAddress, 
        contractInfo.distributorABI, 
        provider
      );
      
      const projectCounter = await contract.projectCounter();
      console.log(`✅ Current project count: ${projectCounter}`);
      console.log();
    } catch (error) {
      console.log(`❌ Unable to connect to contract: ${error.message}`);
      return;
    }
    
    // 5. Check token information (if token address is provided)
    const tokenAddress = process.argv[2];
    if (tokenAddress) {
      console.log('5. Checking token information...');
      try {
        const tokenContract = new ethers.Contract(tokenAddress, contractInfo.tokenABI, provider);
        const signerAddress = await signer.getAddress();
        
        const [name, symbol, decimals, totalSupply, balance, allowance] = await Promise.all([
          tokenContract.name(),
          tokenContract.symbol(),
          tokenContract.decimals(),
          tokenContract.totalSupply(),
          tokenContract.balanceOf(signerAddress),
          tokenContract.allowance(signerAddress, contractInfo.distributorAddress)
        ]);
        
        console.log(`✅ Token name: ${name} (${symbol})`);
        console.log(`✅ Token decimals: ${decimals}`);
        console.log(`✅ Total supply: ${ethers.formatEther(totalSupply)}`);
        console.log(`✅ Current balance: ${ethers.formatEther(balance)}`);
        console.log(`✅ Current allowance: ${ethers.formatEther(allowance)}`);
        
        if (allowance === 0n) {
          console.log('⚠️  Warning: Token not authorized to distributor contract');
        }
        console.log();
      } catch (error) {
        console.log(`❌ Failed to check token information: ${error.message}`);
      }
    }
    
    console.log('=== Debug completed ===');
    console.log('To check a specific token, use: node debug-deployment.js <token_address>');
    
  } catch (error) {
    console.error('Error occurred during debugging:', error);
  }
}

// Run debug
debugDeployment().catch(console.error); 