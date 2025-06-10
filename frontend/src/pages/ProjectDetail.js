import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useWeb3 } from '../contexts/Web3Context';
import toast from 'react-hot-toast';

function ProjectDetail() {
  const { id } = useParams();
  const { account, isConnected } = useWeb3();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState(false);
  const [airdropAmount, setAirdropAmount] = useState('');
  const [queryingAirdrop, setQueryingAirdrop] = useState(false);

  useEffect(() => {
    loadProject();
  }, [id]);

  const loadProject = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${process.env.REACT_APP_API_URL}/api/projects/${id}`);
      if (!response.ok) {
        throw new Error('Project not found');
      }
      const projectData = await response.json();
      setProject(projectData);
    } catch (error) {
      console.error('Failed to load project:', error);
      toast.error('Failed to load project information');
    } finally {
      setLoading(false);
    }
  };

  const claimAirdrop = async () => {
    if (!isConnected || !account) {
      toast.error('Please connect wallet first');
      return;
    }

    try {
      setClaiming(true);
      
      if (project.record_type === 'ONCHAIN') {
        // Use contract service for onchain claiming
        // Need to implement specific onchain claiming logic here
        toast.info('Onchain claiming feature is under development...');
      } else {
        // Offchain record method
        const response = await fetch(`${process.env.REACT_APP_API_URL}/api/projects/${id}/claim`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            userAddress: account
          })
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.message || 'Claim failed');
        }

        toast.success('Claimed successfully!');
        loadProject(); // Reload project information
      }
    } catch (error) {
      console.error('Claim failed:', error);
      toast.error(error.message || 'Claim failed');
    } finally {
      setClaiming(false);
    }
  };

  const queryAirdropAmount = async () => {
    if (!isConnected || !account) {
      toast.error('Please connect wallet first');
      return;
    }

    try {
      setQueryingAirdrop(true);
      
      // Call backend query-eligibility API instead of calling external API directly
      const response = await fetch(`${process.env.REACT_APP_API_URL}/api/projects/${id}/query-eligibility`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userAddress: account
        })
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Query failed');
      }
      
      const data = await response.json();
      const amount = data.amount || '0';
      
      setAirdropAmount(amount);
      
      // Show success message with recording status
      const recordTypeText = data.record_type === 'ONCHAIN' ? 'onchain' : 'offchain';
      const statusText = data.isFirstTime ? 'recorded' : 'already recorded';
      
      if (data.isFirstTime && data.record_type === 'ONCHAIN') {
        if (data.onchainRecorded) {
          toast.success(`Query successful! Amount: ${amount} tokens (recorded onchain)${data.onchainTxHash ? ` - TX: ${data.onchainTxHash.slice(0, 10)}...` : ''}`);
        } else {
          toast.warning(`Query successful! Amount: ${amount} tokens (failed to record onchain, but saved in database)`);
        }
      } else {
        toast.success(`Query successful! Amount: ${amount} tokens (${statusText} ${recordTypeText})`);
      }
      
    } catch (error) {
      console.error('Failed to query airdrop amount:', error);
      toast.error(`Query failed: ${error.message}`);
      setAirdropAmount('');
    } finally {
      setQueryingAirdrop(false);
    }
  };



  const formatAddress = (address) => {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleString('zh-CN');
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-300 rounded w-1/2 mb-4"></div>
          <div className="h-4 bg-gray-300 rounded w-full mb-2"></div>
          <div className="h-4 bg-gray-300 rounded w-3/4 mb-4"></div>
          <div className="h-32 bg-gray-300 rounded w-full"></div>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8 text-center">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">Project Not Found</h1>
        <p className="text-gray-600 mb-8">The project you are looking for does not exist or has been deleted.</p>
        <Link 
          to="/explore" 
          className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded-lg transition-colors"
        >
          Browse Other Projects
        </Link>
      </div>
    );
  }

  const deadline = new Date(project.query_deadline);
  const isExpired = deadline < new Date();
  const isOwner = account && account.toLowerCase() === project.creator.toLowerCase();

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Breadcrumb navigation */}
      <nav className="flex items-center space-x-2 text-sm text-gray-500 mb-6">
        <Link to="/" className="hover:text-blue-600">Home</Link>
        <span>/</span>
        <Link to="/explore" className="hover:text-blue-600">Explore Projects</Link>
        <span>/</span>
        <span className="text-gray-900">{project.name}</span>
      </nav>

      <div className="bg-white rounded-lg shadow-lg overflow-hidden">
        {/* Project header */}
        <div className="bg-gradient-to-r from-blue-500 to-purple-600 text-white p-8">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-4">
              {project.logo_url ? (
                <img
                  src={project.logo_url}
                  alt={project.name}
                  className="w-16 h-16 rounded-lg object-cover border-2 border-white/20"
                />
              ) : (
                <div className="w-16 h-16 bg-white/20 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-2xl">
                    {project.name.charAt(0).toUpperCase()}
                  </span>
                </div>
              )}
              <div>
                <h1 className="text-3xl font-bold mb-2">{project.name}</h1>
                <div className="flex items-center space-x-4 text-sm">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    project.status === 'ACTIVE' 
                      ? 'bg-green-500/20 text-green-100 border border-green-400'
                      : project.status === 'COMPLETED'
                      ? 'bg-gray-500/20 text-gray-100 border border-gray-400'
                      : project.status === 'PAUSED'
                      ? 'bg-yellow-500/20 text-yellow-100 border border-yellow-400'
                      : 'bg-blue-500/20 text-blue-100 border border-blue-400'
                  }`}>
                    {project.status === 'ACTIVE' ? 'Active' : 
                     project.status === 'COMPLETED' ? 'Completed' : 
                     project.status === 'PAUSED' ? 'Paused' : 'Draft'}
                  </span>
                  <span className="px-3 py-1 rounded-full text-xs font-medium bg-white/20 text-white border border-white/30">
                    {project.record_type === 'ONCHAIN' ? 'Onchain Record' : 'Offchain Record'}
                  </span>
                </div>
              </div>
            </div>
            
            {project.website_url && (
              <a
                href={project.website_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-white hover:text-white/80 text-sm border border-white/30 px-4 py-2 rounded-lg"
              >
                Visit Website
              </a>
            )}
          </div>
          
          <div className="mt-6 flex items-center space-x-6 text-sm">
            <div>
              <span className="opacity-80">Creator:</span>
              <span className="ml-1 font-mono">{formatAddress(project.creator)}</span>
            </div>
            <div>
              <span className="opacity-80">Created:</span>
              <span className="ml-1">{formatDate(project.createdAt)}</span>
            </div>
            <div>
              <span className="opacity-80">Query Deadline:</span>
              <span className={`ml-1 ${isExpired ? 'text-red-200' : ''}`}>
                {formatDate(project.query_deadline)}
              </span>
            </div>
          </div>
        </div>

        {/* Project content */}
        <div className="p-8">
          {/* Project description */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Project Description</h2>
            <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
              {project.description || 'No description available'}
            </p>
          </div>

          {/* Token information */}
          {project.token_address && (
            <div className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Token Information</h2>
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <span className="text-sm text-gray-500">Token Address:</span>
                    <div className="font-mono text-sm">{project.token_address}</div>
                  </div>
                  {project.token_name && (
                    <div>
                      <span className="text-sm text-gray-500">Token Name:</span>
                      <div className="text-sm">{project.token_name}</div>
                    </div>
                  )}
                  {project.token_symbol && (
                    <div>
                      <span className="text-sm text-gray-500">Token Symbol:</span>
                      <div className="text-sm">{project.token_symbol}</div>
                    </div>
                  )}
                  {project.token_decimals && (
                    <div>
                      <span className="text-sm text-gray-500">Decimals:</span>
                      <div className="text-sm">{project.token_decimals}</div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* API Information */}
          {project.api_url && (
            <div className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Airdrop API Information</h2>
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <span className="text-sm text-gray-500">API URL:</span>
                    <div className="font-mono text-sm break-all">{project.api_url}</div>
                    <p className="text-xs text-gray-500 mt-2">
                      API endpoint for querying user airdrop eligibility
                    </p>
                  </div>
                  <button
                    onClick={queryAirdropAmount}
                    disabled={queryingAirdrop || !isConnected}
                    className={`ml-4 px-3 py-1 text-xs rounded transition-colors ${
                      queryingAirdrop || !isConnected
                        ? 'bg-gray-400 text-white cursor-not-allowed'
                        : 'bg-blue-500 text-white hover:bg-blue-600'
                    }`}
                  >
                    {queryingAirdrop ? 'Querying...' : 'Query Airdrop'}
                  </button>
                </div>
                
                {/* Airdrop Amount Display */}
                <div className="mt-4">
                  <label className="text-sm text-gray-500 block mb-2">Your Airdrop Amount:</label>
                  <input
                    type="text"
                    value={airdropAmount}
                    readOnly
                    placeholder={isConnected ? "Click 'Query Airdrop' to check your amount" : "Connect wallet to query"}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  {airdropAmount && (
                    <p className="text-xs text-gray-500 mt-1">
                      Record type: {project.record_type === 'ONCHAIN' ? 'Onchain' : 'Offchain'}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Project Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-gray-50 p-6 rounded-lg text-center">
              <div className="text-2xl font-bold text-blue-600 mb-2">
                {parseFloat(project.total_amount).toLocaleString()}
              </div>
              <div className="text-sm text-gray-600">Total Airdrop Amount</div>
            </div>
            <div className="bg-gray-50 p-6 rounded-lg text-center">
              <div className="text-2xl font-bold text-green-600 mb-2">
                {parseFloat(project.claimed_amount || 0).toLocaleString()}
              </div>
              <div className="text-sm text-gray-600">Claimed Amount</div>
            </div>
            <div className="bg-gray-50 p-6 rounded-lg text-center">
              <div className="text-2xl font-bold text-purple-600 mb-2">
                {project.participant_count || 0}
              </div>
              <div className="text-sm text-gray-600">Participants</div>
            </div>
          </div>

          {/* Social Media Links */}
          {project.social_media_urls && project.social_media_urls.length > 0 && (
            <div className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Social Media</h2>
              <div className="flex items-center space-x-4">
                {project.social_media_urls.map((url, index) => (
                  <a
                    key={index}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-800 text-sm"
                  >
                    {url.includes('twitter') || url.includes('x.com') ? 'Twitter' :
                     url.includes('telegram') || url.includes('t.me') ? 'Telegram' :
                     url.includes('discord') ? 'Discord' : 'Social Media'}
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="text-center">
            {!isConnected ? (
              <div>
                <p className="text-gray-600 mb-4">Please connect your wallet to see more features</p>
              </div>
            ) : isOwner ? (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-blue-800 mb-4">This is your project</p>
                <Link
                  to={`/project/${project.id}/edit`}
                  className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Edit Project
                </Link>
              </div>
            ) : project.status === 'ACTIVE' && !isExpired ? (
              <button
                onClick={claimAirdrop}
                disabled={claiming}
                className={`px-8 py-3 rounded-lg font-semibold transition-colors ${
                  claiming
                    ? 'bg-gray-400 cursor-not-allowed text-white'
                    : 'bg-blue-500 hover:bg-blue-600 text-white'
                }`}
              >
                {claiming ? 'Claiming...' : 'Claim Airdrop'}
              </button>
            ) : (
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <p className="text-gray-600">
                  {isExpired ? 'This project has expired' : 'This project is currently not claimable'}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProjectDetail; 