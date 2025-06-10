import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useWeb3 } from '../contexts/Web3Context';
import toast from 'react-hot-toast';
import {
  XMarkIcon,
  CalendarDaysIcon,
  CurrencyDollarIcon,
  LinkIcon
} from '@heroicons/react/24/outline';

const EditProject = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { account, isConnected } = useWeb3();
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  // 表单状态
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    logo_url: '',
    website_url: '',
    social_media_urls: ['', '', ''], // Twitter, Telegram, Discord
    token_address: '',
    query_deadline: '',
    record_type: 'ONCHAIN',
    total_amount: '',
    api_url: '',
    status: 'DRAFT'
  });

  const socialMediaLabels = ['Twitter链接', 'Telegram链接', 'Discord链接'];

  // 加载项目数据
  useEffect(() => {
    loadProject();
  }, [id]);

  const loadProject = async () => {
    try {
      setInitialLoading(true);
      const response = await fetch(`${process.env.REACT_APP_API_URL}/api/projects/${id}`);
      if (!response.ok) {
        throw new Error('项目未找到');
      }
      const project = await response.json();
      
      // 检查是否是项目创建者
      if (!account || account.toLowerCase() !== project.creator.toLowerCase()) {
        toast.error('You do not have permission to edit this project');
        navigate('/my-projects');
        return;
      }
      
      // 填充表单数据，确保有默认值
      const socialUrls = project.social_media_urls || [];
      while (socialUrls.length < 3) {
        socialUrls.push('');
      }
      
      setFormData({
        name: project.name || '',
        description: project.description || '',
        logo_url: project.logo_url || '',
        website_url: project.website_url || '',
        social_media_urls: socialUrls,
        token_address: project.token_address || '',
        query_deadline: project.query_deadline ? new Date(project.query_deadline).toISOString().slice(0, 16) : '',
        record_type: project.record_type || 'ONCHAIN',
        total_amount: project.total_amount || '',
        api_url: project.api_url || '',
        status: project.status || 'DRAFT'
      });
    } catch (error) {
      console.error('加载项目失败:', error);
              toast.error('Failed to load project information');
      navigate('/my-projects');
    } finally {
      setInitialLoading(false);
    }
  };

  // 更新项目
  const handleUpdateProject = async (projectData) => {
    try {
      setLoading(true);

      // 检查钱包连接状态
      if (!isConnected || !account) {
        toast.error('请先连接钱包');
        return;
      }

      toast.loading('正在更新项目...', { id: 'update-process' });
      
      const response = await fetch(`${process.env.REACT_APP_API_URL}/api/projects/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...projectData,
          creator: account
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || '更新项目失败');
      }

      const updatedProject = await response.json();

      toast.success('项目更新成功！', { id: 'update-process' });
      navigate(`/project/${updatedProject.id}`);

    } catch (error) {
      console.error('更新项目失败:', error);
      toast.error(error.message || '更新项目失败', { id: 'update-process' });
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
    const newSocialMediaUrls = [...formData.social_media_urls];
    newSocialMediaUrls[index] = value;
    setFormData(prev => ({
      ...prev,
      social_media_urls: newSocialMediaUrls
    }));
  };

  // 添加社交媒体链接
  const addSocialMediaUrl = () => {
    setFormData(prev => ({
      ...prev,
      social_media_urls: [...prev.social_media_urls, '']
    }));
  };

  // 删除社交媒体链接
  const removeSocialMediaUrl = (index) => {
    if (formData.social_media_urls.length > 1) {
      const newSocialMediaUrls = formData.social_media_urls.filter((_, i) => i !== index);
      setFormData(prev => ({
        ...prev,
        social_media_urls: newSocialMediaUrls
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
    if (!formData.name || !formData.description || !formData.query_deadline || 
        !formData.total_amount || !formData.api_url) {
      toast.error('请填写所有必填字段');
      return;
    }

    // 验证代币地址
    if (!formData.token_address) {
      toast.error('代币地址不能为空');
      return;
    }

    // 验证总量
    if (parseFloat(formData.total_amount) <= 0) {
      toast.error('总空投量必须大于0');
      return;
    }

    // 验证截止时间
    const deadline = new Date(formData.query_deadline);
    if (deadline <= new Date()) {
      toast.error('查询截止时间必须晚于当前时间');
      return;
    }

    try {
      await handleUpdateProject(formData);
    } catch (error) {
      // 错误已在 handleUpdateProject 中处理
    }
  };

  if (initialLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">加载项目信息中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* 页面头部 */}
        <div className="mb-8">
          <nav className="flex items-center space-x-2 text-sm text-gray-500 mb-4">
            <button onClick={() => navigate('/')} className="hover:text-blue-600">首页</button>
            <span>/</span>
            <button onClick={() => navigate('/my-projects')} className="hover:text-blue-600">我的项目</button>
            <span>/</span>
            <span className="text-gray-900">编辑项目</span>
          </nav>
          
          <h1 className="text-3xl font-bold text-gray-900">编辑项目</h1>
          <p className="text-gray-600 mt-2">修改您的空投项目信息</p>
        </div>

        {/* 表单 */}
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* 基本信息 */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">基本信息</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  项目名称 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="输入项目名称"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  项目LOGO URL
                </label>
                <input
                  type="url"
                  name="logo_url"
                  value={formData.logo_url}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="https://example.com/logo.png"
                />
              </div>
            </div>

            <div className="mt-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                项目描述 <span className="text-red-500">*</span>
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="详细描述您的项目..."
                required
              />
            </div>

            <div className="mt-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                官网链接
              </label>
              <input
                type="url"
                name="website_url"
                value={formData.website_url}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="https://yourproject.com"
              />
            </div>
          </div>

          {/* 社交媒体链接 */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">社交媒体链接</h2>
            
            <div className="space-y-4">
              {formData.social_media_urls.map((url, index) => (
                <div key={index} className="flex items-center space-x-3">
                  <LinkIcon className="w-5 h-5 text-gray-400" />
                  <input
                    type="url"
                    value={url}
                    onChange={(e) => handleSocialMediaChange(index, e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder={socialMediaLabels[index] || `社交媒体链接 ${index + 1}`}
                  />
                  {formData.social_media_urls.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeSocialMediaUrl(index)}
                      className="p-2 text-red-500 hover:text-red-700"
                    >
                      <XMarkIcon className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
              
              <button
                type="button"
                onClick={addSocialMediaUrl}
                className="flex items-center text-blue-600 hover:text-blue-700 text-sm"
              >
                <LinkIcon className="w-4 h-4 mr-1" />
                添加更多链接
              </button>
            </div>
          </div>

          {/* 空投配置 */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">空投配置</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  代币地址 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="token_address"
                  value={formData.token_address}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
                  placeholder="0x..."
                  required
                  readOnly
                  title="代币地址创建后不可修改"
                />
                <p className="text-xs text-gray-500 mt-1">代币地址创建后不可修改</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  总空投数量 <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <CurrencyDollarIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="number"
                    name="total_amount"
                    value={formData.total_amount}
                    onChange={handleInputChange}
                    className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="0"
                    min="0"
                    step="any"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  查询截止时间 <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <CalendarDaysIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="datetime-local"
                    name="query_deadline"
                    value={formData.query_deadline}
                    onChange={handleInputChange}
                    className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  记录方式 <span className="text-red-500">*</span>
                </label>
                <select
                  name="record_type"
                  value={formData.record_type}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                  disabled
                  title="记录方式创建后不可修改"
                >
                  <option value="ONCHAIN">链上记录</option>
                  <option value="OFFCHAIN">链下记录</option>
                </select>
                <p className="text-xs text-gray-500 mt-1">记录方式创建后不可修改</p>
              </div>
            </div>

            <div className="mt-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                API接口地址 <span className="text-red-500">*</span>
              </label>
              <input
                type="url"
                name="api_url"
                value={formData.api_url}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="http://your-api.com/airdrop"
                required
              />
              <p className="text-xs text-gray-500 mt-1">
                用户查询空投资格的API接口地址
              </p>
            </div>

            <div className="mt-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                项目状态
              </label>
              <select
                name="status"
                value={formData.status}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="DRAFT">草稿</option>
                <option value="ACTIVE">进行中</option>
                <option value="PAUSED">已暂停</option>
                <option value="COMPLETED">已结束</option>
              </select>
            </div>
          </div>

          {/* 操作按钮 */}
          <div className="flex items-center justify-between pt-6">
            <button
              type="button"
              onClick={() => navigate('/my-projects')}
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
            >
              取消
            </button>
            
            <button
              type="submit"
              disabled={loading || !isConnected}
              className={`px-6 py-2 rounded-md font-medium transition-colors ${
                loading || !isConnected
                  ? 'bg-gray-400 cursor-not-allowed text-white'
                  : 'bg-blue-600 hover:bg-blue-700 text-white'
              }`}
            >
              {loading ? '更新中...' : '更新项目'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditProject; 