import { useState, useCallback, useContext } from 'react';
import { useAccount, useSignMessage, useWalletClient, usePublicClient } from 'wagmi';
import { encodeFunctionData, keccak256, encodePacked } from 'viem';
import { Web3Context } from '../contexts/Web3Context';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

export const useEIP7702 = () => {
    const { address } = useAccount();
    const { data: walletClient } = useWalletClient();
    const publicClient = usePublicClient();
    const { signMessageAsync } = useSignMessage();
    const { web3 } = useContext(Web3Context);
    
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    // 获取EIP-7702授权数据
    const generateAuthorizationData = useCallback(async (userAddress, nonce) => {
        try {
            setLoading(true);
            setError(null);

            const response = await fetch(`${API_BASE_URL}/eip7702/generate-authorization`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    userAddress: userAddress || address,
                    nonce
                })
            });

            const result = await response.json();
            if (!result.success) {
                throw new Error(result.message);
            }

            return result.data;
        } catch (err) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    }, [address]);

    // 签署EIP-7702授权
    const signAuthorization = useCallback(async (authData) => {
        try {
            if (!walletClient || !walletClient.signAuthorization) {
                throw new Error('Wallet does not support EIP-7702 authorization signing');
            }

            setLoading(true);
            setError(null);

            const authorization = await walletClient.signAuthorization({
                contractAddress: authData.contractAddress,
                chainId: authData.chainId,
                nonce: authData.nonce,
            });

            return authorization;
        } catch (err) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    }, [walletClient]);

    // 生成链上领取签名数据
    const generateOnchainClaimHash = useCallback(async (projectId, userNonce) => {
        try {
            setLoading(true);
            setError(null);

            const response = await fetch(`${API_BASE_URL}/eip7702/generate-onchain-claim-hash`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    userAddress: address,
                    projectId,
                    userNonce
                })
            });

            const result = await response.json();
            if (!result.success) {
                throw new Error(result.message);
            }

            return result.data;
        } catch (err) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    }, [address]);

    // 检查项目gas代付支持
    const checkGasSponsorSupport = useCallback(async (projectId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/eip7702/check-gas-sponsor/${projectId}`);
            const result = await response.json();
            
            if (!result.success) {
                throw new Error(result.message);
            }

            return result.data;
        } catch (err) {
            console.error('检查gas代付支持失败:', err);
            return {
                sponsorGas: false,
                gasDeposit: '0',
                hasEnoughGas: false
            };
        }
    }, []);

    // 完整的EIP-7702代付流程
    const performSponsoredClaim = useCallback(async (claimData) => {
        try {
            setLoading(true);
            setError(null);

            const { projectId, amount, merkleProof, isOffchain } = claimData;

            // 1. 生成EIP-7702授权数据
            const authData = await generateAuthorizationData();
            
            // 2. 用户签署EIP-7702授权
            const authorization = await signAuthorization(authData);

            // 3. 生成领取签名数据
            let claimHashData;
            if (isOffchain) {
                const response = await fetch(`${API_BASE_URL}/eip7702/generate-offchain-claim-hash`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        userAddress: address,
                        projectId,
                        amount
                    })
                });
                claimHashData = (await response.json()).data;
            } else {
                claimHashData = await generateOnchainClaimHash(projectId);
            }

            // 4. 用户签署领取消息
            const claimSignature = await signMessageAsync({
                message: { raw: claimHashData.messageHash }
            });

            // 5. 执行代付领取
            let result;
            if (isOffchain) {
                const response = await fetch(`${API_BASE_URL}/eip7702/execute-sponsored-offchain-claim`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        userAddress: address,
                        projectId,
                        amount,
                        merkleProof,
                        claimSignature,
                        authorization
                    })
                });
                result = (await response.json()).data;
            } else {
                const response = await fetch(`${API_BASE_URL}/eip7702/execute-sponsored-onchain-claim`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        userAddress: address,
                        projectId,
                        claimSignature,
                        authorization
                    })
                });
                result = (await response.json()).data;
            }

            return result;
        } catch (err) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    }, [address, generateAuthorizationData, signAuthorization, generateOnchainClaimHash, signMessageAsync]);

    return {
        loading,
        error,
        generateAuthorizationData,
        signAuthorization,
        generateOnchainClaimHash,
        checkGasSponsorSupport,
        performSponsoredClaim
    };
}; 