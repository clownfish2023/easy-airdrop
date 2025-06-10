import React, { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { useEIP7702 } from '../hooks/useEIP7702';

const BatchClaimModal = ({ isOpen, onClose, availableClaims = [] }) => {
    const { address, isConnected } = useAccount();
    const {
        loading,
        error,
        checkGasSponsorSupport
    } = useEIP7702();
    
    const [selectedClaims, setSelectedClaims] = useState([]);
    const [supportDetails, setSupportDetails] = useState({});
    const [isCheckingSupport, setIsCheckingSupport] = useState(false);

    // 检查所有项目的gas代付支持
    useEffect(() => {
        const checkAllSupport = async () => {
            if (!isOpen || availableClaims.length === 0) return;
            
            setIsCheckingSupport(true);
            const details = {};
            
            try {
                await Promise.all(
                    availableClaims.map(async (claim) => {
                        try {
                            const supportInfo = await checkGasSponsorSupport(claim.projectId);
                            details[claim.projectId] = supportInfo;
                        } catch (err) {
                            console.error(`检查项目${claim.projectId}失败:`, err);
                            details[claim.projectId] = {
                                sponsorGas: false,
                                gasDeposit: '0',
                                hasEnoughGas: false
                            };
                        }
                    })
                );
                
                setSupportDetails(details);
            } catch (err) {
                console.error('批量检查支持失败:', err);
            } finally {
                setIsCheckingSupport(false);
            }
        };

        checkAllSupport();
    }, [isOpen, availableClaims, checkGasSponsorSupport]);

    // 切换选择的领取项目
    const toggleClaimSelection = (claim) => {
        setSelectedClaims(prev => {
            const isSelected = prev.some(c => c.projectId === claim.projectId);
            if (isSelected) {
                return prev.filter(c => c.projectId !== claim.projectId);
            } else {
                return [...prev, claim];
            }
        });
    };

    const eligibleCount = availableClaims.filter(claim => 
        supportDetails[claim.projectId]?.sponsorGas && 
        supportDetails[claim.projectId]?.hasEnoughGas
    ).length;

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden">
                {/* 头部 */}
                <div className="px-6 py-4 border-b border-gray-200">
                    <div className="flex justify-between items-center">
                        <h2 className="text-xl font-semibold text-gray-900">
                            批量免Gas费领取 (EIP-7702)
                        </h2>
                        <button
                            onClick={onClose}
                            className="text-gray-400 hover:text-gray-600 text-2xl"
                        >
                            ×
                        </button>
                    </div>
                </div>

                {/* 内容区域 */}
                <div className="p-6">
                    {isCheckingSupport ? (
                        <div className="text-center py-8">
                            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                            <p className="text-gray-600">检查项目gas代付支持中...</p>
                        </div>
                    ) : (
                        <>
                            {/* 统计信息 */}
                            <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-4 mb-6">
                                <div className="grid grid-cols-3 gap-4 text-center">
                                    <div>
                                        <div className="text-2xl font-bold text-blue-600">{availableClaims.length}</div>
                                        <div className="text-sm text-gray-600">总项目数</div>
                                    </div>
                                    <div>
                                        <div className="text-2xl font-bold text-green-600">{eligibleCount}</div>
                                        <div className="text-sm text-gray-600">支持代付</div>
                                    </div>
                                    <div>
                                        <div className="text-2xl font-bold text-purple-600">{selectedClaims.length}</div>
                                        <div className="text-sm text-gray-600">已选择</div>
                                    </div>
                                </div>
                            </div>

                            {/* 项目列表 */}
                            <div className="space-y-3 max-h-60 overflow-y-auto">
                                {availableClaims.map((claim) => {
                                    const support = supportDetails[claim.projectId];
                                    const isEligible = support?.sponsorGas && support?.hasEnoughGas;
                                    const isSelected = selectedClaims.some(c => c.projectId === claim.projectId);
                                    
                                    return (
                                        <div
                                            key={claim.projectId}
                                            className={`border rounded-lg p-4 transition-all ${
                                                isEligible 
                                                    ? 'border-green-200 bg-green-50' 
                                                    : 'border-gray-200 bg-gray-50'
                                            } ${isSelected ? 'ring-2 ring-blue-500' : ''}`}
                                        >
                                            <div className="flex items-center justify-between">
                                                <div className="flex-1">
                                                    <div className="flex items-center space-x-3">
                                                        <input
                                                            type="checkbox"
                                                            checked={isSelected}
                                                            onChange={() => toggleClaimSelection(claim)}
                                                            disabled={!isEligible}
                                                            className="w-4 h-4 text-blue-600 rounded"
                                                        />
                                                        <div>
                                                            <h4 className="font-medium text-gray-900">
                                                                {claim.projectName || `项目 ${claim.projectId}`}
                                                            </h4>
                                                            <p className="text-sm text-gray-600">
                                                                可领取: {claim.amount} 代币
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                                
                                                <div className="text-right">
                                                    {support ? (
                                                        <div className={`text-xs px-2 py-1 rounded ${
                                                            isEligible 
                                                                ? 'bg-green-100 text-green-700' 
                                                                : 'bg-red-100 text-red-700'
                                                        }`}>
                                                            {isEligible ? '✅ 支持代付' : '❌ 不支持'}
                                                        </div>
                                                    ) : (
                                                        <div className="text-xs text-gray-400">检查中...</div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </>
                    )}
                </div>

                {/* 底部按钮 */}
                <div className="px-6 py-4 border-t border-gray-200 flex justify-end space-x-3">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg"
                    >
                        取消
                    </button>
                    <button
                        disabled={selectedClaims.length === 0 || loading}
                        className="px-6 py-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-medium rounded-lg disabled:from-gray-400 disabled:to-gray-500"
                    >
                        批量领取 ({selectedClaims.length})
                    </button>
                </div>
            </div>
        </div>
    );
};

export default BatchClaimModal; 