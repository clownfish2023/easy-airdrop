const { ethers } = require('ethers');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// Get contract information
function getContractInfo() {
  try {
    const deploymentPath = path.join(__dirname, '../contracts/deployments/deployment.json');
    const deployment = JSON.parse(fs.readFileSync(deploymentPath, 'utf8'));
    
    const airdropTokenABI = require('../contracts/artifacts/contracts/AirdropToken.sol/AirdropToken.json').abi;
    
    return {
      distributorAddress: deployment.airdropDistributor,
      tokenABI: airdropTokenABI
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

async function fixAuthorization() {
  const tokenAddress = process.argv[2];
  const amount = process.argv[3];
  
  if (!tokenAddress) {
    console.log('Usage: node fix-authorization.js <token_address> [amount]');
    console.log('Example: node fix-authorization.js 0x1234...5678 1000');
    console.log('If amount is not specified, maximum value will be authorized');
    process.exit(1);
  }
  
  console.log('=== Token Authorization Fix Tool ===\n');
  
  try {
    // Get contract information
    const contractInfo = getContractInfo();
    if (!contractInfo) {
      console.log('❌ Unable to read contract information');
      return;
    }
    
    const { provider, signer } = getProviderAndSigner();
    const signerAddress = await signer.getAddress();
    
    console.log(`Signer address: ${signerAddress}`);
    console.log(`Token address: ${tokenAddress}`);
    console.log(`Distributor contract address: ${contractInfo.distributorAddress}`);
    console.log();
    
    // Connect to token contract
    const tokenContract = new ethers.Contract(tokenAddress, contractInfo.tokenABI, signer);
    
    // Get token information
    console.log('Getting token information...');
    const [name, symbol, decimals, balance, currentAllowance] = await Promise.all([
      tokenContract.name(),
      tokenContract.symbol(),
      tokenContract.decimals(),
      tokenContract.balanceOf(signerAddress),
      tokenContract.allowance(signerAddress, contractInfo.distributorAddress)
    ]);
    
    console.log(`Token name: ${name} (${symbol})`);
    console.log(`Current balance: ${ethers.formatEther(balance)}`);
    console.log(`Current allowance: ${ethers.formatEther(currentAllowance)}`);
    console.log();
    
    // Determine approval amount
    let approvalAmount;
    if (amount) {
      approvalAmount = ethers.parseEther(amount);
      console.log(`Preparing to approve: ${amount} ${symbol}`);
    } else {
      // Approve maximum value
      approvalAmount = ethers.MaxUint256;
      console.log(`Preparing to approve: maximum value (${ethers.formatEther(ethers.MaxUint256)} ${symbol})`);
    }
    
    // Check if authorization is needed
    if (currentAllowance >= approvalAmount && approvalAmount !== ethers.MaxUint256) {
      console.log('✅ Current allowance is sufficient, no need to re-authorize');
      return;
    }
    
    // Execute authorization
    console.log('Sending authorization transaction...');
    const approveTx = await tokenContract.approve(contractInfo.distributorAddress, approvalAmount);
    console.log(`Transaction hash: ${approveTx.hash}`);
    
    console.log('Waiting for transaction confirmation...');
    const receipt = await approveTx.wait();
    
    if (receipt.status === 1) {
      console.log('✅ Authorization successful!');
      
      // Verify authorization
      const newAllowance = await tokenContract.allowance(signerAddress, contractInfo.distributorAddress);
      console.log(`New allowance: ${ethers.formatEther(newAllowance)} ${symbol}`);
    } else {
      console.log('❌ Authorization failed');
    }
    
  } catch (error) {
    console.error('Error occurred during authorization:', error.message);
    
    // Provide specific error resolution suggestions
    if (error.message.includes('insufficient funds')) {
      console.log('\n💡 Suggestion: Insufficient ETH balance in account, please top up and retry');
    } else if (error.message.includes('user rejected')) {
      console.log('\n💡 Suggestion: User rejected the transaction, please try again');
    } else if (error.message.includes('gas price too low')) {
      console.log('\n💡 Suggestion: Gas price too low, please adjust gas settings');
    }
  }
}

// Run fix script
fixAuthorization().catch(console.error); 