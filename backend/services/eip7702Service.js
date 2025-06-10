const { createWalletClient, createPublicClient, http, parseEther, encodeFunctionData, keccak256, encodePacked } = require('viem');
const { anvil, sepolia } = require('viem/chains');
const { privateKeyToAccount } = require('viem/accounts');

class EIP7702Service {
    constructor() {
        this.rpcUrl = process.env.RPC_URL || 'http://127.0.0.1:8545';
        this.chain = process.env.NETWORK === 'sepolia' ? sepolia : anvil;
        this.airdropContractAddress = process.env.AIRDROP_CONTRACT_ADDRESS;
        this.delegateContractAddress = process.env.DELEGATE_CONTRACT_ADDRESS;
        this.sponsorPrivateKey = process.env.SPONSOR_PRIVATE_KEY;
        
        // Create clients
        this.publicClient = createPublicClient({
            chain: this.chain,
            transport: http(this.rpcUrl),
        });
        
        if (this.sponsorPrivateKey) {
            this.sponsorAccount = privateKeyToAccount(this.sponsorPrivateKey);
            this.sponsorClient = createWalletClient({
                account: this.sponsorAccount,
                chain: this.chain,
                transport: http(this.rpcUrl),
            });
        }
    }

    /**
     * Generate EIP-7702 authorization message hash
     */
    async generateAuthorizationHash(userAddress, nonce) {
        try {
            // Get user's current nonce
            const currentNonce = nonce || await this.publicClient.getTransactionCount({
                address: userAddress
            });

            return {
                contractAddress: this.delegateContractAddress,
                chainId: this.chain.id,
                nonce: currentNonce,
                messageHash: keccak256(
                    encodePacked(
                        ['address', 'uint256', 'uint256'],
                        [this.delegateContractAddress, this.chain.id, currentNonce]
                    )
                )
            };
        } catch (error) {
            console.error('Failed to generate authorization hash:', error);
            throw new Error('Failed to generate authorization hash');
        }
    }

    /**
     * Generate onchain claim message hash
     */
    async generateOnchainClaimHash(userAddress, projectId, userNonce = 0) {
        try {
            // Get user's nonce in delegate contract
            const delegateNonce = await this.getUserDelegateNonce(userAddress);
            
            const messageHash = keccak256(
                encodePacked(
                    ['string', 'address', 'uint256', 'uint256', 'uint256'],
                    [
                        'AIRDROP_CLAIM',
                        this.airdropContractAddress,
                        projectId,
                        userNonce || delegateNonce,
                        this.chain.id
                    ]
                )
            );

            const ethSignedMessageHash = keccak256(
                encodePacked(
                    ['string', 'bytes32'],
                    ['\x19Ethereum Signed Message:\n32', messageHash]
                )
            );

            return {
                messageHash: ethSignedMessageHash,
                nonce: userNonce || delegateNonce,
                projectId
            };
        } catch (error) {
            console.error('Failed to generate onchain claim hash:', error);
            throw new Error('Failed to generate onchain claim hash');
        }
    }

    /**
     * Generate offchain claim message hash
     */
    async generateOffchainClaimHash(userAddress, projectId, amount, userNonce = 0) {
        try {
            const delegateNonce = await this.getUserDelegateNonce(userAddress);
            
            const messageHash = keccak256(
                encodePacked(
                    ['string', 'address', 'uint256', 'uint256', 'uint256', 'uint256'],
                    [
                        'AIRDROP_CLAIM_OFFCHAIN',
                        this.airdropContractAddress,
                        projectId,
                        amount,
                        userNonce || delegateNonce,
                        this.chain.id
                    ]
                )
            );

            const ethSignedMessageHash = keccak256(
                encodePacked(
                    ['string', 'bytes32'],
                    ['\x19Ethereum Signed Message:\n32', messageHash]
                )
            );

            return {
                messageHash: ethSignedMessageHash,
                nonce: userNonce || delegateNonce,
                projectId,
                amount
            };
        } catch (error) {
            console.error('Failed to generate offchain claim hash:', error);
            throw new Error('Failed to generate offchain claim hash');
        }
    }

    /**
     * Generate batch claim message hash
     */
    async generateBatchClaimHash(userAddress, airdropContracts, projectIds, amounts, userNonce = 0) {
        try {
            const delegateNonce = await this.getUserDelegateNonce(userAddress);
            
            const messageHash = keccak256(
                encodePacked(
                    ['string', 'bytes32', 'uint256', 'uint256'],
                    [
                        'BATCH_AIRDROP_CLAIM',
                        keccak256(
                            encodePacked(
                                ['address[]', 'uint256[]', 'uint256[]'],
                                [airdropContracts, projectIds, amounts]
                            )
                        ),
                        userNonce || delegateNonce,
                        this.chain.id
                    ]
                )
            );

            const ethSignedMessageHash = keccak256(
                encodePacked(
                    ['string', 'bytes32'],
                    ['\x19Ethereum Signed Message:\n32', messageHash]
                )
            );

            return {
                messageHash: ethSignedMessageHash,
                nonce: userNonce || delegateNonce,
                airdropContracts,
                projectIds,
                amounts
            };
        } catch (error) {
            console.error('Failed to generate batch claim hash:', error);
            throw new Error('Failed to generate batch claim hash');
        }
    }

    /**
     * Execute sponsored onchain claim
     */
    async executeSponsoredOnchainClaim(userAddress, projectId, claimSignature, authorization) {
        try {
            if (!this.sponsorClient) {
                throw new Error('Sponsor wallet not configured');
            }

            // Get user nonce
            const userNonce = await this.getUserDelegateNonce(userAddress);

            // Build transaction data
            const claimData = encodeFunctionData({
                abi: [
                    {
                        name: 'claimOnchainDelegated',
                        type: 'function',
                        inputs: [
                            { name: '_airdropContract', type: 'address' },
                            { name: '_projectId', type: 'uint256' },
                            { name: '_nonce', type: 'uint256' },
                            { name: '_signature', type: 'bytes' }
                        ]
                    }
                ],
                functionName: 'claimOnchainDelegated',
                args: [
                    this.airdropContractAddress,
                    projectId,
                    userNonce,
                    claimSignature
                ]
            });

            // Send EIP-7702 transaction
            const txHash = await this.sponsorClient.sendTransaction({
                to: userAddress,
                data: claimData,
                authorizationList: [authorization],
                value: 0n,
            });

            // Wait for transaction confirmation
            const receipt = await this.publicClient.waitForTransactionReceipt({
                hash: txHash,
                timeout: 60000
            });

            return {
                success: true,
                txHash,
                receipt,
                gasUsed: receipt.gasUsed.toString()
            };

        } catch (error) {
            console.error('Failed to execute sponsored onchain claim:', error);
            throw new Error(`Sponsored claim failed: ${error.message}`);
        }
    }

    /**
     * Execute sponsored offchain claim
     */
    async executeSponsoredOffchainClaim(userAddress, projectId, amount, merkleProof, claimSignature, authorization) {
        try {
            if (!this.sponsorClient) {
                throw new Error('Sponsor wallet not configured');
            }

            const userNonce = await this.getUserDelegateNonce(userAddress);

            const claimData = encodeFunctionData({
                abi: [
                    {
                        name: 'claimOffchainDelegated',
                        type: 'function',
                        inputs: [
                            { name: '_airdropContract', type: 'address' },
                            { name: '_projectId', type: 'uint256' },
                            { name: '_amount', type: 'uint256' },
                            { name: '_merkleProof', type: 'bytes32[]' },
                            { name: '_nonce', type: 'uint256' },
                            { name: '_signature', type: 'bytes' }
                        ]
                    }
                ],
                functionName: 'claimOffchainDelegated',
                args: [
                    this.airdropContractAddress,
                    projectId,
                    amount,
                    merkleProof,
                    userNonce,
                    claimSignature
                ]
            });

            const txHash = await this.sponsorClient.sendTransaction({
                to: userAddress,
                data: claimData,
                authorizationList: [authorization],
                value: 0n,
            });

            const receipt = await this.publicClient.waitForTransactionReceipt({
                hash: txHash,
                timeout: 60000
            });

            return {
                success: true,
                txHash,
                receipt,
                gasUsed: receipt.gasUsed.toString()
            };

        } catch (error) {
            console.error('Failed to execute sponsored offchain claim:', error);
            throw new Error(`Sponsored claim failed: ${error.message}`);
        }
    }

    /**
     * Execute sponsored batch claim
     */
    async executeSponsoredBatchClaim(userAddress, batchData, claimSignature, authorization) {
        try {
            if (!this.sponsorClient) {
                throw new Error('Sponsor wallet not configured');
            }

            const userNonce = await this.getUserDelegateNonce(userAddress);

            const batchClaimData = encodeFunctionData({
                abi: [
                    {
                        name: 'batchClaim',
                        type: 'function',
                        inputs: [
                            { name: '_airdropContracts', type: 'address[]' },
                            { name: '_projectIds', type: 'uint256[]' },
                            { name: '_amounts', type: 'uint256[]' },
                            { name: '_merkleProofs', type: 'bytes32[][]' },
                            { name: '_isOffchain', type: 'bool[]' },
                            { name: '_nonce', type: 'uint256' },
                            { name: '_signature', type: 'bytes' }
                        ]
                    }
                ],
                functionName: 'batchClaim',
                args: [
                    batchData.airdropContracts,
                    batchData.projectIds,
                    batchData.amounts,
                    batchData.merkleProofs,
                    batchData.isOffchain,
                    userNonce,
                    claimSignature
                ]
            });

            const txHash = await this.sponsorClient.sendTransaction({
                to: userAddress,
                data: batchClaimData,
                authorizationList: [authorization],
                value: 0n,
            });

            const receipt = await this.publicClient.waitForTransactionReceipt({
                hash: txHash,
                timeout: 60000
            });

            return {
                success: true,
                txHash,
                receipt,
                gasUsed: receipt.gasUsed.toString(),
                claimCount: batchData.projectIds.length
            };

        } catch (error) {
            console.error('Failed to execute sponsored batch claim:', error);
            throw new Error(`Sponsored batch claim failed: ${error.message}`);
        }
    }

    /**
     * Get user's nonce in delegate contract
     */
    async getUserDelegateNonce(userAddress) {
        try {
            const nonce = await this.publicClient.readContract({
                address: this.delegateContractAddress,
                abi: [
                    {
                        name: 'getNonce',
                        type: 'function',
                        inputs: [{ name: '_user', type: 'address' }],
                        outputs: [{ name: '', type: 'uint256' }]
                    }
                ],
                functionName: 'getNonce',
                args: [userAddress]
            });

            return Number(nonce);
        } catch (error) {
            console.error('Failed to get user nonce:', error);
            return 0;
        }
    }

    /**
     * Check if project supports gas sponsorship
     */
    async checkGasSponsorSupport(projectId) {
        try {
            const result = await this.publicClient.readContract({
                address: this.airdropContractAddress,
                abi: [
                    {
                        name: 'getGasSponsorInfo',
                        type: 'function',
                        inputs: [{ name: '_projectId', type: 'uint256' }],
                        outputs: [
                            { name: 'sponsorGas', type: 'bool' },
                            { name: 'gasDeposit', type: 'uint256' }
                        ]
                    }
                ],
                functionName: 'getGasSponsorInfo',
                args: [projectId]
            });

            return {
                sponsorGas: result[0],
                gasDeposit: result[1].toString(),
                hasEnoughGas: result[1] > 0n
            };
        } catch (error) {
            console.error('Failed to check gas sponsor support:', error);
            return {
                sponsorGas: false,
                gasDeposit: '0',
                hasEnoughGas: false
            };
        }
    }

    /**
     * Estimate gas cost for sponsored transaction
     */
    async estimateGasCost(userAddress, transactionData) {
        try {
            const gasPrice = await this.publicClient.getGasPrice();
            const gasEstimate = await this.publicClient.estimateGas({
                to: userAddress,
                data: transactionData,
                account: this.sponsorAccount?.address
            });

            const gasCost = gasPrice * gasEstimate;

            return {
                gasEstimate: gasEstimate.toString(),
                gasPrice: gasPrice.toString(),
                gasCost: gasCost.toString(),
                gasCostInEth: (Number(gasCost) / 1e18).toFixed(6)
            };
        } catch (error) {
            console.error('Failed to estimate gas cost:', error);
            throw new Error('Failed to estimate gas cost');
        }
    }
}

module.exports = EIP7702Service; 