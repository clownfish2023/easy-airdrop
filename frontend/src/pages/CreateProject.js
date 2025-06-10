import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWeb3 } from '../contexts/Web3Context';
import { useMutation } from 'react-query';
import toast from 'react-hot-toast';
import {
  PlusIcon,
  XMarkIcon,
  CalendarDaysIcon,
  CurrencyDollarIcon,
  LinkIcon
} from '@heroicons/react/24/outline';

const CreateProject = () => {
  const navigate = useNavigate();
  const { account, isConnected, createProject: createProjectOnChain, createToken: createTokenOnChain, getTokenInfo } = useWeb3();
  const [loading, setLoading] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    logoUrl: '',
    websiteUrl: '',
    socialMediaUrls: ['', '', ''], // Twitter, Telegram, Discord
    tokenAddress: '',
    queryDeadline: '',
    recordType: 'ONCHAIN',
    totalAmount: '',
    apiUrl: '',
    createNewToken: false,
    tokenName: '',
    tokenSymbol: '',
    tokenDecimals: 18,
    sponsorGas: false,
    creatorPrivateKey: ''
  });

  const socialMediaLabels = ['Twitter Link', 'Telegram Link', 'Discord Link'];

  // Create project (frontend contract interaction + backend database storage)
  const handleCreateProject = async (projectData) => {
    try {
      setLoading(true);

      // Check wallet connection status
      if (!isConnected || !account) {
        toast.error('Please connect wallet first');
        return;
      }

      // Check if contract service is available
      if (!createProjectOnChain || !createTokenOnChain) {
        toast.error('Contract service not ready, please try again later');
        return;
      }

      let finalTokenAddress = projectData.tokenAddress;

      // If need to create new token, create token first
      if (projectData.createNewToken) {
        toast.loading('Creating token...', { id: 'create-process' });
        
        const tokenResult = await createTokenOnChain({
          name: projectData.tokenName,
          symbol: projectData.tokenSymbol,
          decimals: projectData.tokenDecimals,
          totalSupply: projectData.totalAmount, // Use project total amount as token total supply
          owner: account
        });

        finalTokenAddress = tokenResult.address;
        toast.success('Token created successfully!', { id: 'create-process' });
      }

      // Validate token address validity
      if (!projectData.createNewToken) {
        toast.loading('Validating token address...', { id: 'create-process' });
        try {
          await getTokenInfo(finalTokenAddress);
        } catch (error) {
          throw new Error(`Token address validation failed: ${error.message}`);
        }
      }

      // Create blockchain project
      toast.loading('Creating project...', { id: 'create-process' });
      
      const blockchainResult = await createProjectOnChain({
        name: projectData.name,
        description: projectData.description,
        logoUrl: projectData.logoUrl,
        websiteUrl: projectData.websiteUrl,
        socialMediaUrls: projectData.socialMediaUrls,
        tokenAddress: finalTokenAddress,
        queryDeadline: projectData.queryDeadline,
        recordType: projectData.recordType,
        totalAmount: projectData.totalAmount,
        sponsorGas: projectData.sponsorGas
      });

      // Store project information to backend database
      toast.loading('Saving project information...', { id: 'create-process' });
      
      const response = await fetch(`${process.env.REACT_APP_API_URL}/api/projects`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...projectData,
          tokenAddress: finalTokenAddress,
          creator: account,
          contractId: blockchainResult.contractProjectId,
          txHash: blockchainResult.txHash,
          createNewToken: projectData.createNewToken,
          // If new token is created, include token information
          ...(projectData.createNewToken && {
            tokenName: projectData.tokenName,
            tokenSymbol: projectData.tokenSymbol,
            tokenDecimals: projectData.tokenDecimals
          })
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to save project information');
      }

      const savedProject = await response.json();

      toast.success('Project created successfully!', { id: 'create-process' });
      navigate(`/project/${savedProject.id}`);

    } catch (error) {
      console.error('Failed to create project:', error);
      toast.error(error.message || 'Failed to create project', { id: 'create-process' });
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // 处理表单输入
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  // 处理社交媒体链接输入
  const handleSocialMediaChange = (index, value) => {
    const newSocialMediaUrls = [...formData.socialMediaUrls];
    newSocialMediaUrls[index] = value;
    setFormData(prev => ({
      ...prev,
      socialMediaUrls: newSocialMediaUrls
    }));
  };

  // 添加社交媒体链接
  const addSocialMediaUrl = () => {
    setFormData(prev => ({
      ...prev,
      socialMediaUrls: [...prev.socialMediaUrls, '']
    }));
  };

  // 删除社交媒体链接
  const removeSocialMediaUrl = (index) => {
    if (formData.socialMediaUrls.length > 1) {
      const newSocialMediaUrls = formData.socialMediaUrls.filter((_, i) => i !== index);
      setFormData(prev => ({
        ...prev,
        socialMediaUrls: newSocialMediaUrls
      }));
    }
  };

  // 表单提交
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!isConnected) {
      toast.error('请先连接钱包');
      return;
    }

    // 验证必填字段
    if (!formData.name || !formData.description || !formData.queryDeadline || 
        !formData.totalAmount || !formData.apiUrl) {
      toast.error('请填写所有必填字段');
      return;
    }

    // 验证代币地址或创建新代币的字段
    if (!formData.createNewToken && !formData.tokenAddress) {
      toast.error('请提供代币地址或选择创建新代币');
      return;
    }

    if (formData.createNewToken && (!formData.tokenName || !formData.tokenSymbol)) {
      toast.error('创建新代币需要提供代币名称和符号');
      return;
    }

    // 验证链上记录项目的私钥
    if (formData.recordType === 'ONCHAIN' && !formData.creatorPrivateKey) {
      toast.error('链上记录项目需要提供创建者私钥');
      return;
    }

    if (formData.creatorPrivateKey && !formData.creatorPrivateKey.startsWith('0x')) {
      toast.error('私钥格式错误，应以0x开头');
      return;
    }

    // 过滤掉空的社交媒体链接
    const filteredSocialMediaUrls = formData.socialMediaUrls.filter(url => url.trim() !== '');

    handleCreateProject({
      ...formData,
      socialMediaUrls: filteredSocialMediaUrls,
      queryDeadline: new Date(formData.queryDeadline).toISOString()
    });
  };

  if (!isConnected) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Please connect your wallet first</h2>
          <p className="text-gray-600">You need to connect a Web3 wallet to create airdrop projects</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white shadow-sm rounded-lg">
          <div className="px-6 py-8">
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-gray-900">Create Airdrop Project</h1>
              <p className="mt-2 text-gray-600">
                Fill in project information to create your airdrop distribution project
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* 项目基本信息 */}
              <div className="border-b border-gray-200 pb-6">
                <h2 className="text-lg font-medium text-gray-900 mb-4">项目基本信息</h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      项目名称 *
                    </label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="输入项目名称"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Logo链接
                    </label>
                    <input
                      type="url"
                      name="logoUrl"
                      value={formData.logoUrl}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="https://example.com/logo.png"
                    />
                  </div>
                </div>

                <div className="mt-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    项目描述 *
                  </label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    required
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="描述您的项目和空投活动"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      官网链接
                    </label>
                    <input
                      type="url"
                      name="websiteUrl"
                      value={formData.websiteUrl}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="https://example.com"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      API接口地址 *
                    </label>
                    <input
                      type="url"
                      name="apiUrl"
                      value={formData.apiUrl}
                      onChange={handleInputChange}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="https://api.example.com/airdrop"
                    />
                  </div>
                </div>
              </div>

              {/* 社交媒体链接 */}
              <div className="border-b border-gray-200 pb-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-medium text-gray-900">社交媒体链接</h2>
                  <button
                    type="button"
                    onClick={addSocialMediaUrl}
                    className="inline-flex items-center px-3 py-1 border border-transparent text-sm font-medium rounded-md text-blue-700 bg-blue-100 hover:bg-blue-200"
                  >
                    <PlusIcon className="h-4 w-4 mr-1" />
                    添加链接
                  </button>
                </div>

                <div className="space-y-4">
                  {formData.socialMediaUrls.map((url, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <div className="flex-1">
                        <input
                          type="url"
                          value={url}
                          onChange={(e) => handleSocialMediaChange(index, e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder={socialMediaLabels[index] || '社交媒体链接'}
                        />
                      </div>
                      {formData.socialMediaUrls.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeSocialMediaUrl(index)}
                          className="p-2 text-red-600 hover:text-red-800"
                        >
                          <XMarkIcon className="h-5 w-5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* 代币配置 */}
              <div className="border-b border-gray-200 pb-6">
                <h2 className="text-lg font-medium text-gray-900 mb-4">代币配置</h2>

                <div className="mb-4">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      name="createNewToken"
                      checked={formData.createNewToken}
                      onChange={handleInputChange}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="ml-2 text-sm text-gray-700">创建新代币</span>
                  </label>
                </div>

                {formData.createNewToken ? (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        代币名称 *
                      </label>
                      <input
                        type="text"
                        name="tokenName"
                        value={formData.tokenName}
                        onChange={handleInputChange}
                        required={formData.createNewToken}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="My Token"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        代币符号 *
                      </label>
                      <input
                        type="text"
                        name="tokenSymbol"
                        value={formData.tokenSymbol}
                        onChange={handleInputChange}
                        required={formData.createNewToken}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="MTK"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        小数位数
                      </label>
                      <input
                        type="number"
                        name="tokenDecimals"
                        value={formData.tokenDecimals}
                        onChange={handleInputChange}
                        min="0"
                        max="18"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      代币合约地址 *
                    </label>
                    <input
                      type="text"
                      name="tokenAddress"
                      value={formData.tokenAddress}
                      onChange={handleInputChange}
                      required={!formData.createNewToken}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="0x..."
                    />
                  </div>
                )}
              </div>

              {/* 空投配置 */}
              <div className="border-b border-gray-200 pb-6">
                <h2 className="text-lg font-medium text-gray-900 mb-4">空投配置</h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      总空投数量 *
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        name="totalAmount"
                        value={formData.totalAmount}
                        onChange={handleInputChange}
                        required
                        step="0.000001"
                        min="0"
                        className="w-full px-3 py-2 pl-10 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="1000"
                      />
                      <CurrencyDollarIcon className="h-5 w-5 text-gray-400 absolute left-3 top-2.5" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      查询截止时间 *
                    </label>
                    <div className="relative">
                      <input
                        type="datetime-local"
                        name="queryDeadline"
                        value={formData.queryDeadline}
                        onChange={handleInputChange}
                        required
                        className="w-full px-3 py-2 pl-10 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <CalendarDaysIcon className="h-5 w-5 text-gray-400 absolute left-3 top-2.5" />
                    </div>
                  </div>
                </div>

                <div className="mt-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    记录方式 *
                  </label>
                  <div className="space-y-2">
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="recordType"
                        value="ONCHAIN"
                        checked={formData.recordType === 'ONCHAIN'}
                        onChange={handleInputChange}
                        className="text-blue-600 focus:ring-blue-500"
                      />
                      <span className="ml-2 text-sm text-gray-700">
                        链上记录 - 直接在合约中存储用户空投数据
                      </span>
                    </label>
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="recordType"
                        value="OFFCHAIN"
                        checked={formData.recordType === 'OFFCHAIN'}
                        onChange={handleInputChange}
                        className="text-blue-600 focus:ring-blue-500"
                      />
                      <span className="ml-2 text-sm text-gray-700">
                        链下记录 - 使用Merkle树证明，节省gas费用
                      </span>
                    </label>
                  </div>
                </div>

                {/* Creator Private Key for Onchain Record */}
                {formData.recordType === 'ONCHAIN' && (
                  <div className="mt-6">
                    <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4 mb-4">
                      <div className="flex">
                        <div className="flex-shrink-0">
                          <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                          </svg>
                        </div>
                        <div className="ml-3">
                          <h3 className="text-sm font-medium text-yellow-800">
                            Security Notice for Onchain Record
                          </h3>
                          <div className="mt-2 text-sm text-yellow-700">
                            <p>
                              For onchain record projects, we need to store your private key securely to record user airdrop amounts on blockchain. 
                              Your private key will be encrypted and stored safely on our servers. Only use this for dedicated project wallets, not your main wallet.
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Creator Private Key * (Required for Onchain Record)
                      </label>
                      <input
                        type="password"
                        name="creatorPrivateKey"
                        value={formData.creatorPrivateKey}
                        onChange={handleInputChange}
                        required={formData.recordType === 'ONCHAIN'}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="0x..."
                      />
                      <p className="mt-1 text-sm text-gray-500">
                        Private key of the project creator wallet for recording user amounts onchain
                      </p>
                    </div>
                  </div>
                )}

                <div className="mt-6">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      name="sponsorGas"
                      checked={formData.sponsorGas}
                      onChange={handleInputChange}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="ml-2 text-sm text-gray-700">
                      启用Gas代付 - 为用户支付领取时的gas费用（需要预存ETH）
                    </span>
                  </label>
                </div>
              </div>

              {/* API配置 */}
              <div className="border-b border-gray-200 pb-6">
                <h2 className="text-lg font-medium text-gray-900 mb-4">API配置</h2>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    API地址 *
                  </label>
                  <div className="relative">
                    <input
                      type="url"
                      name="apiUrl"
                      value={formData.apiUrl}
                      onChange={handleInputChange}
                      required
                      className="w-full px-3 py-2 pl-10 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="https://api.example.com/users"
                    />
                    <LinkIcon className="h-5 w-5 text-gray-400 absolute left-3 top-2.5" />
                  </div>
                  <p className="mt-1 text-sm text-gray-500">
                    用于查询用户空投数量的API接口
                  </p>
                </div>
              </div>

              {/* 提交按钮 */}
              <div className="flex justify-end space-x-4">
                <button
                  type="button"
                  onClick={() => navigate('/my-projects')}
                  className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? '创建中...' : '创建项目'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateProject; 