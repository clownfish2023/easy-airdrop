import React, { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { useEIP7702 } from '../hooks/useEIP7702';

const EIP7702ClaimButton = ({ 
    project, 
    userClaimInfo, 
    onClaimSuccess, 
    onClaimError 
}) => {
    const { address, isConnected } = useAccount();
    const {
        loading,
        error,
        checkGasSponsorSupport,
        performSponsoredClaim
    } = useEIP7702();
    
    const [gasSponsorInfo, setGasSponsorInfo] = useState(null);
    const [isCheckingSupport, setIsCheckingSupport] = useState(false);
    const [showSponsorOption, setShowSponsorOption] = useState(false);

    // 检查项目是否支持gas代付
    useEffect(() => {
        const checkSupport = async () => {
            if (!project?.id) return;
            
            setIsCheckingSupport(true);
            try {
                const sponsorInfo = await checkGasSponsorSupport(project.id);
                setGasSponsorInfo(sponsorInfo);
                setShowSponsorOption(sponsorInfo.sponsorGas && sponsorInfo.hasEnoughGas);
            } catch (err) {
                console.error('检查gas代付支持失败:', err);
            } finally {
                setIsCheckingSupport(false);
            }
        };

        checkSupport();
    }, [project?.id, checkGasSponsorSupport]);

    // 处理EIP-7702代付领取
    const handleSponsoredClaim = async () => {
        if (!isConnected || !address || !userClaimInfo) {
            onClaimError?.('请先连接钱包');
            return;
        }

        if (!gasSponsorInfo?.sponsorGas) {
            onClaimError?.('该项目不支持gas代付');
            return;
        }

        if (!gasSponsorInfo?.hasEnoughGas) {
            onClaimError?.('项目gas预存余额不足');
            return;
        }

        try {
            const claimData = {
                projectId: project.id,
                amount: userClaimInfo.amount,
                merkleProof: userClaimInfo.merkleProof || [],
                isOffchain: project.recordType === 'OFFCHAIN'
            };

            const result = await performSponsoredClaim(claimData);

            onClaimSuccess?.({
                txHash: result.txHash,
                amount: userClaimInfo.amount,
                gasUsed: result.gasUsed,
                sponsored: true
            });

        } catch (err) {
            console.error('EIP-7702代付领取失败:', err);
            onClaimError?.(err.message || '代付领取失败');
        }
    };

    // 传统自付gas领取（备用方案）
    const handleRegularClaim = async () => {
        // 这里可以调用原有的领取逻辑
        onClaimError?.('传统领取功能需要实现');
    };

    if (!isConnected) {
        return (
            <button 
                disabled 
                className="w-full px-4 py-2 bg-gray-300 text-gray-500 rounded-lg cursor-not-allowed"
            >
                请先连接钱包
            </button>
        );
    }

    if (!userClaimInfo || userClaimInfo.amount === '0') {
        return (
            <button 
                disabled 
                className="w-full px-4 py-2 bg-gray-300 text-gray-500 rounded-lg cursor-not-allowed"
            >
                无可领取代币
            </button>
        );
    }

    if (userClaimInfo.claimed) {
        return (
            <button 
                disabled 
                className="w-full px-4 py-2 bg-gray-300 text-gray-500 rounded-lg cursor-not-allowed"
            >
                已领取
            </button>
        );
    }

    if (isCheckingSupport) {
        return (
            <div className="w-full px-4 py-2 bg-gray-100 text-gray-600 rounded-lg text-center">
                检查gas代付支持中...
            </div>
        );
    }

    return (
        <div className="space-y-3">
            {/* 错误显示 */}
            {error && (
                <div className="px-3 py-2 bg-red-100 border border-red-300 text-red-700 rounded-lg text-sm">
                    {error}
                </div>
            )}

            {/* Gas代付信息 */}
            {gasSponsorInfo && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm">
                    <div className="flex items-center space-x-2 mb-2">
                        <span className="font-medium text-blue-800">⛽ Gas代付状态</span>
                    </div>
                    <div className="space-y-1 text-blue-700">
                        <div>支持代付: {gasSponsorInfo.sponsorGas ? '✅ 是' : '❌ 否'}</div>
                        <div>预存余额: {(parseFloat(gasSponsorInfo.gasDeposit) / 1e18).toFixed(4)} ETH</div>
                        <div>余额充足: {gasSponsorInfo.hasEnoughGas ? '✅ 是' : '❌ 否'}</div>
                    </div>
                </div>
            )}

            {/* 代付领取按钮 */}
            {showSponsorOption && (
                <button
                    onClick={handleSponsoredClaim}
                    disabled={loading}
                    className="w-full px-4 py-3 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 disabled:from-gray-400 disabled:to-gray-500 text-white font-medium rounded-lg transition-all duration-200 transform hover:scale-105 disabled:scale-100 disabled:cursor-not-allowed shadow-lg"
                >
                    {loading ? (
                        <div className="flex items-center justify-center space-x-2">
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            <span>代付领取中...</span>
                        </div>
                    ) : (
                        <div className="flex items-center justify-center space-x-2">
                            <span>🚀</span>
                            <span>免Gas费领取 (EIP-7702)</span>
                        </div>
                    )}
                </button>
            )}

            {/* 传统领取按钮（备用） */}
            <button
                onClick={handleRegularClaim}
                disabled={loading}
                className={`w-full px-4 py-2 font-medium rounded-lg transition-all duration-200 ${
                    showSponsorOption 
                        ? 'bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-300' 
                        : 'bg-blue-600 hover:bg-blue-700 text-white shadow-lg'
                } disabled:bg-gray-400 disabled:cursor-not-allowed`}
            >
                {showSponsorOption ? '传统领取 (需要Gas)' : '领取代币'}
            </button>

            {/* 提示信息 */}
            {showSponsorOption && (
                <div className="text-xs text-gray-600 text-center">
                    💡 推荐使用免Gas费领取，由项目方代付交易费用
                </div>
            )}
        </div>
    );
};

export default EIP7702ClaimButton; 