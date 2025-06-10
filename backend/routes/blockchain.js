const express = require('express');
const router = express.Router();
const { 
  getProjectInfo, 
  getUserClaimInfo, 
  getTokenInfo,
  batchSetUserAmounts,
  setMerkleRoot
} = require('../services/blockchainService');
const Project = require('../models/Project');
const UserClaim = require('../models/UserClaim');

// Get project information on blockchain
router.get('/projects/:contractId', async (req, res) => {
  try {
    const contractId = parseInt(req.params.contractId);
    
    if (isNaN(contractId)) {
      return res.status(400).json({ error: 'Invalid contract project ID' });
    }
    
    const projectInfo = await getProjectInfo(contractId);
    res.json(projectInfo);
    
  } catch (error) {
    res.status(500).json({ error: 'Failed to get blockchain project information', message: error.message });
  }
});

// Get token information
router.get('/tokens/:address', async (req, res) => {
  try {
    const tokenAddress = req.params.address;
    
    if (!/^0x[a-fA-F0-9]{40}$/.test(tokenAddress)) {
      return res.status(400).json({ error: 'Invalid token address format' });
    }
    
    const tokenInfo = await getTokenInfo(tokenAddress);
    res.json(tokenInfo);
    
  } catch (error) {
    res.status(500).json({ error: 'Failed to get token information', message: error.message });
  }
});

// Get user claim information on blockchain
router.get('/projects/:contractId/users/:address', async (req, res) => {
  try {
    const contractId = parseInt(req.params.contractId);
    const userAddress = req.params.address;
    
    if (isNaN(contractId)) {
      return res.status(400).json({ error: 'Invalid contract project ID' });
    }
    
    if (!/^0x[a-fA-F0-9]{40}$/.test(userAddress)) {
      return res.status(400).json({ error: 'Invalid user address format' });
    }
    
    const claimInfo = await getUserClaimInfo(contractId, userAddress);
    res.json(claimInfo);
    
  } catch (error) {
    res.status(500).json({ error: 'Failed to get user blockchain information', message: error.message });
  }
});

// Batch upload user amounts to blockchain (on-chain recording method)
router.post('/projects/:id/upload-onchain', async (req, res) => {
  try {
    const projectId = req.params.id;
    const { batchSize = 50 } = req.body;
    
    // Get project information
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    if (project.recordType !== 'ONCHAIN') {
      return res.status(400).json({ error: 'This project is not on-chain recording method' });
    }
    
    // Get all valid user records
    const userClaims = await UserClaim.find({
      projectId,
      amount: { $ne: '0' }
    }).select('userAddress amount');
    
    if (userClaims.length === 0) {
      return res.status(400).json({ error: 'No valid user records found' });
    }
    
    // Upload to blockchain in batches
    const batches = [];
    for (let i = 0; i < userClaims.length; i += batchSize) {
      const batch = userClaims.slice(i, i + batchSize);
      batches.push(batch);
    }
    
    const uploadResults = [];
    
    for (let i = 0; i < batches.length; i++) {
      const batch = batches[i];
      
      try {
        const userAmounts = batch.map(claim => ({
          address: claim.userAddress,
          amount: claim.amount
        }));
        
        const result = await batchSetUserAmounts(project.contractId, userAmounts);
        
        uploadResults.push({
          batchIndex: i + 1,
          userCount: batch.length,
          txHash: result.txHash,
          success: true
        });
        
        // Add delay to avoid network congestion
        if (i < batches.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
        
      } catch (error) {
        uploadResults.push({
          batchIndex: i + 1,
          userCount: batch.length,
          error: error.message,
          success: false
        });
      }
    }
    
    const successCount = uploadResults.filter(r => r.success).length;
    const totalUsers = userClaims.length;
    
    res.json({
      message: 'Batch upload completed',
      totalBatches: batches.length,
      successBatches: successCount,
      totalUsers,
      results: uploadResults
    });
    
  } catch (error) {
    res.status(500).json({ error: 'Batch upload failed', message: error.message });
  }
});

// Upload Merkle tree root to blockchain (off-chain recording method)
router.post('/projects/:id/upload-merkle-root', async (req, res) => {
  try {
    const projectId = req.params.id;
    
    // Get project information
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    if (project.recordType !== 'OFFCHAIN') {
      return res.status(400).json({ error: 'This project is not off-chain recording method' });
    }
    
    if (!project.merkleRoot) {
      return res.status(400).json({ error: 'Project has not generated Merkle tree root yet' });
    }
    
    try {
      const result = await setMerkleRoot(project.contractId, project.merkleRoot);
      
      res.json({
        message: 'Merkle tree root uploaded successfully',
        merkleRoot: project.merkleRoot,
        txHash: result.txHash
      });
      
    } catch (error) {
      res.status(500).json({ error: 'Failed to upload Merkle tree root', message: error.message });
    }
    
  } catch (error) {
    res.status(500).json({ error: 'Failed to upload Merkle tree root', message: error.message });
  }
});

// Sync blockchain state to database
router.post('/projects/:id/sync', async (req, res) => {
  try {
    const projectId = req.params.id;
    
    // Get project information
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    if (!project.contractId && project.contractId !== 0) {
      return res.status(400).json({ error: 'Project has not been deployed to blockchain yet' });
    }
    
    try {
      // Get latest information from blockchain
      const blockchainInfo = await getProjectInfo(project.contractId);
      
      // Update project information in database
      const updateData = {};
      
      if (blockchainInfo.claimedAmount !== project.claimedAmount) {
        updateData.claimedAmount = blockchainInfo.claimedAmount;
      }
      
      if (Object.keys(updateData).length > 0) {
        await Project.findByIdAndUpdate(projectId, updateData);
      }
      
      res.json({
        message: 'Sync completed',
        updated: Object.keys(updateData).length > 0,
        blockchainInfo,
        updatedFields: Object.keys(updateData)
      });
      
    } catch (error) {
      res.status(500).json({ error: 'Failed to sync blockchain state', message: error.message });
    }
    
  } catch (error) {
    res.status(500).json({ error: 'Sync failed', message: error.message });
  }
});

// Validate contract address format
router.get('/validate-address/:address', (req, res) => {
  const address = req.params.address;
  const isValid = /^0x[a-fA-F0-9]{40}$/.test(address);
  
  res.json({
    address,
    isValid,
    format: isValid ? 'valid' : 'invalid'
  });
});

// Get network information
router.get('/network-info', async (req, res) => {
  try {
    // Here you can add logic to get current network information
    // Such as current block height, gas price, etc.
    
    res.json({
      network: process.env.NETWORK || 'localhost',
      rpcUrl: process.env.RPC_URL || 'http://localhost:8545',
      status: 'connected'
    });
    
  } catch (error) {
    res.status(500).json({ error: 'Failed to get network information', message: error.message });
  }
});

module.exports = router; 