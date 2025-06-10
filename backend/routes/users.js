const express = require('express');
const router = express.Router();
const { UserClaim, Project } = require('../models');
const { Op } = require('sequelize');

// Get all airdrop records for a user
router.get('/:address/claims', async (req, res) => {
  try {
    const userAddress = req.params.address.toLowerCase();
    const { page = 1, limit = 10, status } = req.query;
    
    const where = { user_address: userAddress };
    
    // Filter by status
    if (status === 'claimed') {
      where.claimed = true;
    } else if (status === 'unclaimed') {
      where.claimed = false;
      where.amount = { [Op.ne]: '0' };
    }
    
    const offset = (page - 1) * limit;
    const { count, rows: userClaims } = await UserClaim.findAndCountAll({
      where,
      include: [{
        model: Project,
        as: 'project',
        attributes: ['id', 'name', 'description', 'logo_url', 'token_address', 'record_type', 'status']
      }],
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });
    
    res.json({
      claims: userClaims,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      total: count
    });
    
  } catch (error) {
    res.status(500).json({ error: 'Failed to get user records', message: error.message });
  }
});

// Get user claim information for a specific project
router.get('/:address/projects/:projectId', async (req, res) => {
  try {
    const userAddress = req.params.address.toLowerCase();
    const projectId = req.params.projectId;
    
    const project = await Project.findByPk(projectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    const userClaim = await UserClaim.findOne({
      where: {
        project_id: projectId,
        user_address: userAddress
      }
    });
    
    if (!userClaim) {
      return res.status(404).json({ error: 'User record not found' });
    }
    
    res.json({
      project: {
        id: project.id,
        name: project.name,
        description: project.description,
        logoUrl: project.logo_url,
        tokenAddress: project.token_address,
        recordType: project.record_type,
        status: project.status
      },
      claim: {
        amount: userClaim.amount,
        claimed: userClaim.claimed,
        claimTxHash: userClaim.claim_tx_hash,
        claimTimestamp: userClaim.claim_timestamp,
        merkleProof: userClaim.merkle_proof,
        queryTimestamp: userClaim.query_timestamp
      }
    });
    
  } catch (error) {
    res.status(500).json({ error: 'Failed to get user project information', message: error.message });
  }
});

// Get user statistics
router.get('/:address/stats', async (req, res) => {
  try {
    const userAddress = req.params.address.toLowerCase();
    
    // Get all user records
    const userClaims = await UserClaim.findAll({ 
      where: { user_address: userAddress } 
    });
    
    // Calculate statistics
    const stats = {
      totalProjects: userClaims.length,
      eligibleProjects: userClaims.filter(claim => claim.amount !== '0').length,
      claimedProjects: userClaims.filter(claim => claim.claimed).length,
      totalEligibleAmount: '0',
      totalClaimedAmount: '0'
    };
    
    // Calculate total amounts
    let totalEligible = 0;
    let totalClaimed = 0;
    
    userClaims.forEach(claim => {
      const amount = parseFloat(claim.amount);
      if (amount > 0) {
        totalEligible += amount;
        if (claim.claimed) {
          totalClaimed += amount;
        }
      }
    });
    
    stats.totalEligibleAmount = totalEligible.toString();
    stats.totalClaimedAmount = totalClaimed.toString();
    
    res.json(stats);
    
  } catch (error) {
    res.status(500).json({ error: 'Failed to get user statistics', message: error.message });
  }
});

// Update user claim status (called when user successfully claims)
router.patch('/:address/projects/:projectId/claim', async (req, res) => {
  try {
    const userAddress = req.params.address.toLowerCase();
    const projectId = req.params.projectId;
    const { txHash } = req.body;
    
    if (!txHash) {
      return res.status(400).json({ error: 'Missing transaction hash' });
    }
    
    const userClaim = await UserClaim.findOne({
      where: {
        project_id: projectId,
        user_address: userAddress
      }
    });
    
    if (!userClaim) {
      return res.status(404).json({ error: 'User record not found' });
    }
    
    await userClaim.update({
      claimed: true,
      claim_tx_hash: txHash,
      claim_timestamp: new Date()
    });
    
    // Update project's claimed amount and count
    const project = await Project.findByPk(projectId);
    if (project) {
      await project.increment(['claim_count'], { by: 1 });
      
      const currentClaimedAmount = parseFloat(project.claimed_amount) || 0;
      const newClaimedAmount = currentClaimedAmount + parseFloat(userClaim.amount);
      await project.update({
        claimed_amount: newClaimedAmount.toString()
      });
    }
    
    res.json({
      message: 'Claim status updated successfully',
      claim: userClaim
    });
    
  } catch (error) {
    res.status(500).json({ error: 'Failed to update claim status', message: error.message });
  }
});

// Get list of projects user participated in
router.get('/:address/participating-projects', async (req, res) => {
  try {
    const userAddress = req.params.address.toLowerCase();
    const { page = 1, limit = 10 } = req.query;
    
    const offset = (page - 1) * limit;
    
    // Get project information where user has records, including user claim information
    const { count, rows: userClaims } = await UserClaim.findAndCountAll({
      where: {
        user_address: userAddress,
        amount: { [Op.ne]: '0' } // Only get projects with airdrop eligibility
      },
      include: [{
        model: Project,
        as: 'project',
        attributes: ['id', 'name', 'description', 'logo_url', 'token_address', 'record_type', 'status', 'query_deadline']
      }],
      attributes: ['amount', 'claimed', 'claim_timestamp'],
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });
    
    // Transform data format
    const result = userClaims.map(userClaim => ({
      project: userClaim.project,
      claim: {
        amount: userClaim.amount,
        claimed: userClaim.claimed,
        claimTimestamp: userClaim.claim_timestamp
      }
    }));
    
    res.json({
      participatingProjects: result,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      total: count
    });
    
  } catch (error) {
    res.status(500).json({ error: 'Failed to get participating projects', message: error.message });
  }
});

module.exports = router; 