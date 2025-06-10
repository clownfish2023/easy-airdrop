import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from 'react-query';
import { useWeb3 } from '../contexts/Web3Context';
import {
  PlusIcon,
  EyeIcon,
  PencilIcon,
  CalendarDaysIcon,
  UsersIcon,
  CurrencyDollarIcon,
  LinkIcon,
  PlayIcon,
  PauseIcon,
  StopIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';

const MyProjects = () => {
  const { account, isConnected } = useWeb3();
  const [statusFilter, setStatusFilter] = useState('');

  // Get user's project list
  const { data: projectsData, isLoading, error, refetch } = useQuery(
    ['myProjects', account, statusFilter],
    async () => {
      if (!account) return { projects: [], total: 0 };
      
      const params = new URLSearchParams({
        creator: account,
        limit: 50
      });
      
      if (statusFilter) params.append('status', statusFilter);
      
      const response = await fetch(`${process.env.REACT_APP_API_URL}/api/projects?${params}`);
      if (!response.ok) {
        throw new Error('Failed to fetch project list');
      }
      return response.json();
    },
    {
      enabled: !!account,
      refetchOnWindowFocus: false
    }
  );

  // Update project status
  const updateProjectStatus = async (projectId, newStatus) => {
    try {
      const response = await fetch(`${process.env.REACT_APP_API_URL}/api/projects/${projectId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!response.ok) {
        throw new Error('Failed to update status');
      }

      toast.success('Status updated successfully');
      refetch();
    } catch (error) {
      toast.error(error.message);
    }
  };

  // Render social media links
  const renderSocialMediaLinks = (socialMediaUrls) => {
    if (!socialMediaUrls || socialMediaUrls.length === 0) {
      return <span className="text-gray-400 text-sm">Not set</span>;
    }

    const getSocialMediaIcon = (url) => {
      const lowerUrl = url.toLowerCase();
      if (lowerUrl.includes('twitter.com') || lowerUrl.includes('x.com')) {
        return (
          <span className="text-blue-400" title="Twitter">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.589z"/>
            </svg>
          </span>
        );
      } else if (lowerUrl.includes('telegram') || lowerUrl.includes('t.me')) {
        return (
          <span className="text-blue-500" title="Telegram">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
            </svg>
          </span>
        );
      } else if (lowerUrl.includes('discord')) {
        return (
          <span className="text-indigo-500" title="Discord">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/>
            </svg>
          </span>
        );
      } else {
        return (
          <span className="text-gray-500" title="Social Media">
            <LinkIcon className="w-4 h-4" />
          </span>
        );
      }
    };

    return (
      <div className="flex items-center space-x-2">
        {socialMediaUrls.slice(0, 3).map((url, index) => (
          <a
            key={index}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:opacity-70 transition-opacity"
          >
            {getSocialMediaIcon(url)}
          </a>
        ))}
        {socialMediaUrls.length > 3 && (
          <span className="text-xs text-gray-500">+{socialMediaUrls.length - 3}</span>
        )}
      </div>
    );
  };

  // Project card component
  const ProjectCard = ({ project }) => {
    const deadline = new Date(project.query_deadline);
    const isExpired = deadline < new Date();

    const getStatusAction = (status) => {
      switch (status) {
        case 'DRAFT':
          return {
            action: () => updateProjectStatus(project.id, 'ACTIVE'),
            icon: <PlayIcon className="w-4 h-4" />,
            text: 'Activate',
            color: 'text-green-600 hover:text-green-800'
          };
        case 'ACTIVE':
          return {
            action: () => updateProjectStatus(project.id, 'PAUSED'),
            icon: <PauseIcon className="w-4 h-4" />,
            text: 'Pause',
            color: 'text-yellow-600 hover:text-yellow-800'
          };
        case 'PAUSED':
          return {
            action: () => updateProjectStatus(project.id, 'ACTIVE'),
            icon: <PlayIcon className="w-4 h-4" />,
            text: 'Resume',
            color: 'text-green-600 hover:text-green-800'
          };
        default:
          return null;
      }
    };

    const statusAction = getStatusAction(project.status);

    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
        <div className="p-6">
          {/* Project header */}
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center space-x-3">
              {project.logo_url ? (
                <img
                  src={project.logo_url}
                  alt={project.name}
                  className="w-12 h-12 rounded-lg object-cover"
                />
              ) : (
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-lg">
                    {project.name.charAt(0).toUpperCase()}
                  </span>
                </div>
              )}
              <div>
                <h3 className="text-lg font-semibold text-gray-900">{project.name}</h3>
                <div className="flex items-center space-x-2 mt-1">
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                    project.status === 'ACTIVE' 
                      ? 'bg-green-100 text-green-800'
                      : project.status === 'COMPLETED'
                      ? 'bg-gray-100 text-gray-800'
                      : project.status === 'PAUSED'
                      ? 'bg-yellow-100 text-yellow-800'
                      : 'bg-blue-100 text-blue-800'
                  }`}>
                    {project.status === 'ACTIVE' ? 'Active' : 
                     project.status === 'COMPLETED' ? 'Completed' : 
                     project.status === 'PAUSED' ? 'Paused' : 'Draft'}
                  </span>
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                    project.record_type === 'ONCHAIN'
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-purple-100 text-purple-800'
                  }`}>
                    {project.record_type === 'ONCHAIN' ? 'Onchain Record' : 'Offchain Record'}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              {statusAction && (
                <button
                  onClick={statusAction.action}
                  className={`p-2 rounded-md hover:bg-gray-100 ${statusAction.color}`}
                  title={statusAction.text}
                >
                  {statusAction.icon}
                </button>
              )}
            </div>
          </div>

          {/* Project description */}
          <p className="text-gray-600 text-sm mb-4 line-clamp-2">
            {project.description}
          </p>

          {/* Project statistics */}
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div className="text-center">
              <div className="text-lg font-semibold text-gray-900">
                {parseFloat(project.total_amount).toLocaleString()}
              </div>
              <div className="text-xs text-gray-500">Total Airdrop</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-semibold text-gray-900">
                {project.participant_count || 0}
              </div>
              <div className="text-xs text-gray-500">Participants</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-semibold text-gray-900">
                {project.claim_count || 0}
              </div>
              <div className="text-xs text-gray-500">Claims</div>
            </div>
          </div>

          {/* Deadline */}
          <div className="flex items-center space-x-2 mb-4">
            <CalendarDaysIcon className="w-4 h-4 text-gray-400" />
            <span className={`text-sm ${isExpired ? 'text-red-600' : 'text-gray-600'}`}>
              Query Deadline: {deadline.toLocaleDateString('en-US')} {deadline.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>

          {/* Social media links */}
          <div className="mb-4">
            <div className="text-xs text-gray-500 mb-2">Social Media</div>
            {renderSocialMediaLinks(project.social_media_urls)}
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              {project.website_url && (
                <a
                  href={project.website_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-800 text-sm"
                >
                  Website
                </a>
              )}
            </div>
            <div className="flex items-center space-x-2">
              <Link
                to={`/project/${project.id}`}
                className="inline-flex items-center px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
              >
                <EyeIcon className="w-4 h-4 mr-1" />
                View
              </Link>
              <Link
                to={`/project/${project.id}/edit`}
                className="inline-flex items-center px-3 py-1 text-sm font-medium text-blue-700 bg-blue-100 border border-transparent rounded-md hover:bg-blue-200"
              >
                <PencilIcon className="w-4 h-4 mr-1" />
                Edit
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  };

  if (!isConnected) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Please connect your wallet first</h2>
          <p className="text-gray-600">You need to connect a Web3 wallet to view your projects</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">My Projects</h1>
            <p className="text-gray-600 mt-2">Manage your created airdrop projects</p>
          </div>
          <Link
            to="/create"
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
          >
            <PlusIcon className="w-4 h-4 mr-2" />
            Create Project
          </Link>
        </div>

        {/* Filters */}
        <div className="mb-6">
          <div className="flex space-x-4">
            <button
              onClick={() => setStatusFilter('')}
              className={`px-4 py-2 text-sm font-medium rounded-md ${
                statusFilter === '' 
                  ? 'bg-blue-100 text-blue-700' 
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setStatusFilter('DRAFT')}
              className={`px-4 py-2 text-sm font-medium rounded-md ${
                statusFilter === 'DRAFT' 
                  ? 'bg-blue-100 text-blue-700' 
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Draft
            </button>
            <button
              onClick={() => setStatusFilter('ACTIVE')}
              className={`px-4 py-2 text-sm font-medium rounded-md ${
                statusFilter === 'ACTIVE' 
                  ? 'bg-blue-100 text-blue-700' 
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Active
            </button>
            <button
              onClick={() => setStatusFilter('PAUSED')}
              className={`px-4 py-2 text-sm font-medium rounded-md ${
                statusFilter === 'PAUSED' 
                  ? 'bg-blue-100 text-blue-700' 
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Paused
            </button>
            <button
              onClick={() => setStatusFilter('COMPLETED')}
              className={`px-4 py-2 text-sm font-medium rounded-md ${
                statusFilter === 'COMPLETED' 
                  ? 'bg-blue-100 text-blue-700' 
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Completed
            </button>
          </div>
        </div>

        {/* Project list */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <div className="animate-pulse">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="w-12 h-12 bg-gray-300 rounded-lg"></div>
                    <div>
                      <div className="h-4 bg-gray-300 rounded w-24 mb-2"></div>
                      <div className="h-3 bg-gray-300 rounded w-16"></div>
                    </div>
                  </div>
                  <div className="space-y-2 mb-4">
                    <div className="h-3 bg-gray-300 rounded"></div>
                    <div className="h-3 bg-gray-300 rounded w-2/3"></div>
                  </div>
                  <div className="h-10 bg-gray-300 rounded"></div>
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="text-center py-12">
            <div className="text-red-600 mb-2">Loading failed</div>
            <div className="text-gray-500">{error.message}</div>
          </div>
        ) : projectsData?.projects.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-24 h-24 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
              <PlusIcon className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No projects yet</h3>
            <p className="text-gray-500 mb-6">Create your first airdrop project to get started</p>
            <Link
              to="/create"
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
            >
              <PlusIcon className="w-4 h-4 mr-2" />
              Create Project
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projectsData.projects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyProjects; 