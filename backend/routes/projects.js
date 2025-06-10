const express = require('express');
const router = express.Router();
const { Project, UserClaim } = require('../models');
const { queryUserAmount, generateMerkleTree } = require('../services/airdropService');
const { Op } = require('sequelize');
const { encryptPrivateKey, validatePrivateKey } = require('../utils/encryption');
const contractService = require('../services/contractService');

// Get all project list
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 10, status, creator } = req.query;
    const where = {};
    
    if (status) where.status = status;
    if (creator) where.creator = creator.toLowerCase();
    
    const offset = (page - 1) * limit;
    const { count, rows: projects } = await Project.findAndCountAll({
      where,
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });
    
    res.json({
      projects,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      total: count
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get project list', message: error.message });
  }
});

// Get single project details
router.get('/:id', async (req, res) => {
  try {
    const project = await Project.findByPk(req.params.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    res.json(project);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get project details', message: error.message });
  }
});

// Create new project
router.post('/', async (req, res) => {
  try {
    const {
      name,
      description,
      logoUrl,
      websiteUrl,
      socialMediaUrls,
      tokenAddress,
      queryDeadline,
      recordType,
      totalAmount,
      apiUrl,
      creator,
      // Blockchain interaction results from frontend
      contractId,
      txHash,
      // If new token was created
      createNewToken,
      tokenName,
      tokenSymbol,
      tokenDecimals,
      creatorPrivateKey
    } = req.body;

    // Validate required fields
    if (!name || !description || !queryDeadline || !recordType || !totalAmount || !apiUrl || !creator) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    if (!tokenAddress) {
      return res.status(400).json({ error: 'Token address is required' });
    }

    // Validate contract interaction result (frontend should have completed blockchain operations)
    if (!contractId || !txHash) {
      return res.status(400).json({ error: 'Missing blockchain transaction information, please ensure contract operations are completed' });
    }

    // Validate private key for onchain record projects
    let encryptedPrivateKey = null;
    if (recordType === 'ONCHAIN') {
      if (!creatorPrivateKey) {
        return res.status(400).json({ error: 'Private key is required for onchain record projects' });
      }
      
      if (!validatePrivateKey(creatorPrivateKey)) {
        return res.status(400).json({ error: 'Invalid private key format' });
      }
      
      try {
        encryptedPrivateKey = encryptPrivateKey(creatorPrivateKey);
      } catch (error) {
        return res.status(500).json({ error: 'Failed to encrypt private key' });
      }
    }

    // Create project record
    const project = await Project.create({
      name,
      description,
      logo_url: logoUrl,
      website_url: websiteUrl,
      social_media_urls: socialMediaUrls || [],
      token_address: tokenAddress,
      token_name: createNewToken ? tokenName : undefined,
      token_symbol: createNewToken ? tokenSymbol : undefined,
      token_decimals: createNewToken ? tokenDecimals : undefined,
      query_deadline: new Date(queryDeadline),
      record_type: recordType,
      total_amount: totalAmount,
      api_url: apiUrl,
      creator: creator.toLowerCase(),
      contract_id: contractId,
      tx_hash: txHash,
      creator_private_key: encryptedPrivateKey
    });

    console.log(`Project "${name}" information saved, Contract ID: ${contractId}, Transaction Hash: ${txHash}`);

    res.status(201).json(project);
  } catch (error) {
    console.error('Failed to save project information:', error);
    res.status(500).json({ error: 'Failed to save project information', message: error.message });
  }
});

// Query user airdrop eligibility
router.post('/:id/query-eligibility', async (req, res) => {
  try {
    const { userAddress } = req.body;
    
    if (!userAddress) {
      return res.status(400).json({ error: 'Missing user address' });
    }

    const project = await Project.findByPk(req.params.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Check query deadline
    if (new Date() > project.query_deadline) {
      return res.status(400).json({ error: 'Query deadline has passed' });
    }

    // Check if already queried
    const existingClaim = await UserClaim.findOne({
      where: {
        project_id: project.id,
        user_address: userAddress.toLowerCase()
      }
    });

    if (existingClaim) {
      return res.json({
        amount: existingClaim.amount,
        eligible: existingClaim.amount !== '0',
        isFirstTime: false,
        recordType: project.record_type,
        projectId: project.id,
        contractId: project.contract_id
      });
    }

    // Query user airdrop amount from API
    try {
      const amount = await queryUserAmount(project.api_url, userAddress);
      
      // Create user claim record
      const userClaim = await UserClaim.create({
        project_id: project.id,
        contract_project_id: project.contract_id,
        user_address: userAddress.toLowerCase(),
        amount: amount.toString()
      });

      // Update project participant count
      if (amount !== '0') {
        await project.increment('participant_count');
      }

      // If it's onchain record project and amount > 0, record on blockchain
      let onchainResult = null;
      if (project.record_type === 'ONCHAIN' && amount !== '0' && project.creator_private_key) {
        try {
          console.log(`Recording user amount onchain for project ${project.id}`);
          onchainResult = await contractService.setUserAmount(
            project.id,
            project.contract_id,
            userAddress.toLowerCase(),
            amount,
            project.creator_private_key
          );
          console.log('Onchain recording successful:', onchainResult);
        } catch (onchainError) {
          console.error('Failed to record onchain:', onchainError);
          // Don't fail the whole request, just log the error
          // The user still got their amount recorded in database
        }
      }

      res.json({
        amount: amount.toString(),
        eligible: amount !== '0',
        isFirstTime: true,
        recordType: project.record_type,
        projectId: project.id,
        contractId: project.contract_id,
        onchainRecorded: onchainResult?.success || false,
        onchainTxHash: onchainResult?.txHash
      });

    } catch (error) {
      res.status(500).json({ error: 'Failed to query user eligibility', message: error.message });
    }

  } catch (error) {
    res.status(500).json({ error: 'Query failed', message: error.message });
  }
});

// Generate Merkle tree (for off-chain recording method)
router.post('/:id/generate-merkle-tree', async (req, res) => {
  try {
    const project = await Project.findByPk(req.params.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    if (project.record_type !== 'OFFCHAIN') {
      return res.status(400).json({ error: 'Only offchain record projects can generate Merkle tree' });
    }

    // Get all valid user claim records
    const userClaims = await UserClaim.findAll({
      where: {
        project_id: project.id,
        amount: { [Op.ne]: '0' }
      }
    });

    if (userClaims.length === 0) {
      return res.status(400).json({ error: 'No valid user claim records found' });
    }

    // Generate Merkle tree
    const { merkleRoot, merkleProofs } = await generateMerkleTree(userClaims);

    // Update user records with Merkle proof
    for (const userClaim of userClaims) {
      const proof = merkleProofs[userClaim.user_address];
      if (proof) {
        await userClaim.update({
          merkle_proof: proof
        });
      }
    }

    // Update project with Merkle root
    await project.update({
      merkle_root: merkleRoot
    });

    res.json({
      merkleRoot,
      userCount: userClaims.length,
      message: 'Merkle tree generated successfully'
    });

  } catch (error) {
    res.status(500).json({ error: 'Failed to generate Merkle tree', message: error.message });
  }
});

// Get user claim information
router.get('/:id/user/:address', async (req, res) => {
  try {
    const project = await Project.findByPk(req.params.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const userClaim = await UserClaim.findOne({
      where: {
        project_id: project.id,
        user_address: req.params.address.toLowerCase()
      }
    });

    if (!userClaim) {
      return res.status(404).json({ error: 'User record not found' });
    }

    res.json({
      project: {
        id: project.id,
        name: project.name,
        tokenAddress: project.token_address,
        recordType: project.record_type
      },
      userClaim: {
        amount: userClaim.amount,
        claimed: userClaim.claimed,
        merkleProof: userClaim.merkle_proof,
        claimTxHash: userClaim.claim_tx_hash,
        claimTimestamp: userClaim.claim_timestamp
      }
    });

  } catch (error) {
    res.status(500).json({ error: 'Failed to get user information', message: error.message });
  }
});

// Update project information
router.put('/:id', async (req, res) => {
  try {
    const {
      name,
      description,
      logo_url,
      website_url,
      social_media_urls,
      query_deadline,
      total_amount,
      api_url,
      status,
      creator
    } = req.body;

    // Validate required fields
    if (!name || !description || !query_deadline || !total_amount || !api_url) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const project = await Project.findByPk(req.params.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Validate permission: only project creator can edit
    if (creator && project.creator !== creator.toLowerCase()) {
      return res.status(403).json({ error: 'No permission to modify this project' });
    }

    // Validate status value
    if (status && !['DRAFT', 'ACTIVE', 'PAUSED', 'COMPLETED'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status value' });
    }

    // Prepare update data
    const updateData = {
      name,
      description,
      logo_url,
      website_url,
      social_media_urls: social_media_urls || [],
      query_deadline: new Date(query_deadline),
      total_amount,
      api_url
    };

    // If status is provided, update status as well
    if (status) {
      updateData.status = status;
    }

    // Update project
    await project.update(updateData);

    // Return updated project
    res.json(project);
  } catch (error) {
    console.error('Failed to update project:', error);
    res.status(500).json({ error: 'Failed to update project', message: error.message });
  }
});

// Update project status
router.patch('/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const { creator } = req.query; // Get creator address from query parameters

    if (!['DRAFT', 'ACTIVE', 'PAUSED', 'COMPLETED'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status value' });
    }

    const project = await Project.findByPk(req.params.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Validate permission (simplified version, should use JWT authentication in real applications)
    if (creator && project.creator !== creator.toLowerCase()) {
      return res.status(403).json({ error: 'No permission to modify this project' });
    }

    await project.update({ status });

    res.json(project);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update status', message: error.message });
  }
});

// Record user query operation
router.post('/:id/query-record', async (req, res) => {
  try {
    const { userAddress, amount, recordType } = req.body;
    
    if (!userAddress || amount === undefined) {
      return res.status(400).json({ error: 'Missing user address or amount' });
    }

    const project = await Project.findByPk(req.params.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Check if user already has a record
    let userClaim = await UserClaim.findOne({
      where: {
        project_id: project.id,
        user_address: userAddress.toLowerCase()
      }
    });

    if (userClaim) {
      // Update existing record
      await userClaim.update({
        amount: amount.toString(),
        updated_at: new Date()
      });
    } else {
      // Create new record
      userClaim = await UserClaim.create({
        project_id: project.id,
        contract_project_id: project.contract_id,
        user_address: userAddress.toLowerCase(),
        amount: amount.toString()
      });

      // Update project participant count if amount > 0
      if (parseFloat(amount) > 0) {
        await project.increment('participant_count');
      }
    }

    res.json({
      success: true,
      message: 'Query recorded successfully',
      userClaim: {
        amount: userClaim.amount,
        recordType: project.record_type
      }
    });

  } catch (error) {
    console.error('Failed to record query:', error);
    res.status(500).json({ error: 'Failed to record query', message: error.message });
  }
});

module.exports = router; 