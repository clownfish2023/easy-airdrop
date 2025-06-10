const express = require('express');
const router = express.Router();
const EIP7702Service = require('../services/eip7702Service');

const eip7702Service = new EIP7702Service();

/**
 * Generate EIP-7702 authorization data
 * POST /api/eip7702/generate-authorization
 */
router.post('/generate-authorization', async (req, res) => {
    try {
        const { userAddress, nonce } = req.body;

        if (!userAddress) {
            return res.status(400).json({
                success: false,
                message: 'User address is required'
            });
        }

        const authData = await eip7702Service.generateAuthorizationHash(userAddress, nonce);

        res.json({
            success: true,
            data: authData,
            message: 'Authorization data generated successfully'
        });

    } catch (error) {
        console.error('Failed to generate authorization data:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to generate authorization data'
        });
    }
});

/**
 * Generate onchain claim signature data
 * POST /api/eip7702/generate-onchain-claim-hash
 */
router.post('/generate-onchain-claim-hash', async (req, res) => {
    try {
        const { userAddress, projectId, userNonce } = req.body;

        if (!userAddress || projectId === undefined) {
            return res.status(400).json({
                success: false,
                message: 'User address and project ID are required'
            });
        }

        const claimData = await eip7702Service.generateOnchainClaimHash(
            userAddress, 
            projectId, 
            userNonce
        );

        res.json({
            success: true,
            data: claimData,
            message: 'Onchain claim hash generated successfully'
        });

    } catch (error) {
        console.error('Failed to generate onchain claim hash:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to generate onchain claim hash'
        });
    }
});

/**
 * Generate offchain claim signature data
 * POST /api/eip7702/generate-offchain-claim-hash
 */
router.post('/generate-offchain-claim-hash', async (req, res) => {
    try {
        const { userAddress, projectId, amount, userNonce } = req.body;

        if (!userAddress || projectId === undefined || !amount) {
            return res.status(400).json({
                success: false,
                message: 'User address, project ID and amount are required'
            });
        }

        const claimData = await eip7702Service.generateOffchainClaimHash(
            userAddress, 
            projectId, 
            amount, 
            userNonce
        );

        res.json({
            success: true,
            data: claimData,
            message: 'Offchain claim hash generated successfully'
        });

    } catch (error) {
        console.error('Failed to generate offchain claim hash:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to generate offchain claim hash'
        });
    }
});

/**
 * Generate batch claim signature data
 * POST /api/eip7702/generate-batch-claim-hash
 */
router.post('/generate-batch-claim-hash', async (req, res) => {
    try {
        const { userAddress, airdropContracts, projectIds, amounts, userNonce } = req.body;

        if (!userAddress || !airdropContracts || !projectIds || !amounts) {
            return res.status(400).json({
                success: false,
                message: 'User address, contract addresses list, project IDs list and amounts list are required'
            });
        }

        if (airdropContracts.length !== projectIds.length || projectIds.length !== amounts.length) {
            return res.status(400).json({
                success: false,
                message: 'Contract addresses, project IDs and amounts arrays must have the same length'
            });
        }

        const batchData = await eip7702Service.generateBatchClaimHash(
            userAddress, 
            airdropContracts, 
            projectIds, 
            amounts, 
            userNonce
        );

        res.json({
            success: true,
            data: batchData,
            message: 'Batch claim hash generated successfully'
        });

    } catch (error) {
        console.error('Failed to generate batch claim hash:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to generate batch claim hash'
        });
    }
});

/**
 * Execute sponsored onchain claim
 * POST /api/eip7702/execute-sponsored-onchain-claim
 */
router.post('/execute-sponsored-onchain-claim', async (req, res) => {
    try {
        const { userAddress, projectId, claimSignature, authorization } = req.body;

        if (!userAddress || projectId === undefined || !claimSignature || !authorization) {
            return res.status(400).json({
                success: false,
                message: 'All parameters are required: userAddress, projectId, claimSignature, authorization'
            });
        }

        // Check if project supports gas sponsorship
        const gasSponsorInfo = await eip7702Service.checkGasSponsorSupport(projectId);
        if (!gasSponsorInfo.sponsorGas) {
            return res.status(400).json({
                success: false,
                message: 'This project does not support gas sponsorship'
            });
        }

        if (!gasSponsorInfo.hasEnoughGas) {
            return res.status(400).json({
                success: false,
                message: 'Insufficient gas prepaid balance'
            });
        }

        const result = await eip7702Service.executeSponsoredOnchainClaim(
            userAddress, 
            projectId, 
            claimSignature, 
            authorization
        );

        res.json({
            success: true,
            data: result,
            message: 'Sponsored onchain claim executed successfully'
        });

    } catch (error) {
        console.error('Failed to execute sponsored onchain claim:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to execute sponsored onchain claim'
        });
    }
});

/**
 * Execute sponsored offchain claim
 * POST /api/eip7702/execute-sponsored-offchain-claim
 */
router.post('/execute-sponsored-offchain-claim', async (req, res) => {
    try {
        const { userAddress, projectId, amount, merkleProof, claimSignature, authorization } = req.body;

        if (!userAddress || projectId === undefined || !amount || !merkleProof || !claimSignature || !authorization) {
            return res.status(400).json({
                success: false,
                message: 'All parameters are required'
            });
        }

        // Check if project supports gas sponsorship
        const gasSponsorInfo = await eip7702Service.checkGasSponsorSupport(projectId);
        if (!gasSponsorInfo.sponsorGas || !gasSponsorInfo.hasEnoughGas) {
            return res.status(400).json({
                success: false,
                message: 'Project does not support gas sponsorship or insufficient balance'
            });
        }

        const result = await eip7702Service.executeSponsoredOffchainClaim(
            userAddress, 
            projectId, 
            amount, 
            merkleProof, 
            claimSignature, 
            authorization
        );

        res.json({
            success: true,
            data: result,
            message: 'Sponsored offchain claim executed successfully'
        });

    } catch (error) {
        console.error('Failed to execute sponsored offchain claim:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to execute sponsored offchain claim'
        });
    }
});

/**
 * Execute sponsored batch claim
 * POST /api/eip7702/execute-sponsored-batch-claim
 */
router.post('/execute-sponsored-batch-claim', async (req, res) => {
    try {
        const { userAddress, batchData, claimSignature, authorization } = req.body;

        if (!userAddress || !batchData || !claimSignature || !authorization) {
            return res.status(400).json({
                success: false,
                message: 'All parameters are required'
            });
        }

        // Validate batch data format
        if (!batchData.airdropContracts || !batchData.projectIds || !batchData.amounts || 
            !batchData.merkleProofs || !batchData.isOffchain) {
            return res.status(400).json({
                success: false,
                message: 'Incorrect batch data format'
            });
        }

        // Check gas sponsorship support for all projects
        for (const projectId of batchData.projectIds) {
            const gasSponsorInfo = await eip7702Service.checkGasSponsorSupport(projectId);
            if (!gasSponsorInfo.sponsorGas || !gasSponsorInfo.hasEnoughGas) {
                return res.status(400).json({
                    success: false,
                    message: `Project ${projectId} does not support gas sponsorship or insufficient balance`
                });
            }
        }

        const result = await eip7702Service.executeSponsoredBatchClaim(
            userAddress, 
            batchData, 
            claimSignature, 
            authorization
        );

        res.json({
            success: true,
            data: result,
            message: `Sponsored batch claim executed successfully, processed ${result.claimCount} projects`
        });

    } catch (error) {
        console.error('Failed to execute sponsored batch claim:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to execute sponsored batch claim'
        });
    }
});

/**
 * Check project gas sponsorship support
 * GET /api/eip7702/check-gas-sponsor/:projectId
 */
router.get('/check-gas-sponsor/:projectId', async (req, res) => {
    try {
        const { projectId } = req.params;

        if (projectId === undefined) {
            return res.status(400).json({
                success: false,
                message: 'Project ID is required'
            });
        }

        const gasSponsorInfo = await eip7702Service.checkGasSponsorSupport(parseInt(projectId));

        res.json({
            success: true,
            data: gasSponsorInfo,
            message: 'Gas sponsorship information retrieved successfully'
        });

    } catch (error) {
        console.error('Failed to check gas sponsorship support:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to check gas sponsorship support'
        });
    }
});

/**
 * Get user delegate nonce
 * GET /api/eip7702/get-user-nonce/:userAddress
 */
router.get('/get-user-nonce/:userAddress', async (req, res) => {
    try {
        const { userAddress } = req.params;

        if (!userAddress) {
            return res.status(400).json({
                success: false,
                message: 'User address is required'
            });
        }

        const nonce = await eip7702Service.getUserDelegateNonce(userAddress);

        res.json({
            success: true,
            data: { nonce },
            message: 'User nonce retrieved successfully'
        });

    } catch (error) {
        console.error('Failed to get user nonce:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to get user nonce'
        });
    }
});

/**
 * Estimate sponsored transaction gas cost
 * POST /api/eip7702/estimate-gas-cost
 */
router.post('/estimate-gas-cost', async (req, res) => {
    try {
        const { userAddress, transactionData } = req.body;

        if (!userAddress || !transactionData) {
            return res.status(400).json({
                success: false,
                message: 'User address and transaction data are required'
            });
        }

        const gasCost = await eip7702Service.estimateGasCost(userAddress, transactionData);

        res.json({
            success: true,
            data: gasCost,
            message: 'Gas cost estimated successfully'
        });

    } catch (error) {
        console.error('Failed to estimate gas cost:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to estimate gas cost'
        });
    }
});

module.exports = router; 