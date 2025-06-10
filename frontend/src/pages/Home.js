import React from 'react';
import { Link } from 'react-router-dom';
import { useWeb3 } from '../contexts/Web3Context';
import { 
  SparklesIcon, 
  ShieldCheckIcon, 
  CubeTransparentIcon,
  ArrowRightIcon,
  RocketLaunchIcon
} from '@heroicons/react/24/outline';

const Home = () => {
  const { isConnected, connectWallet } = useWeb3();

  const features = [
    {
      icon: <CubeTransparentIcon className="h-6 w-6" />,
      title: 'Multiple Recording Methods',
      description: 'Support both onchain direct recording and offchain Merkle tree airdrop recording methods to meet different project needs'
    },
    {
      icon: <ShieldCheckIcon className="h-6 w-6" />,
      title: 'Secure & Reliable',
      description: 'Built on smart contracts with open-source transparent code and guaranteed fund security'
    },
    {
      icon: <SparklesIcon className="h-6 w-6" />,
      title: 'Simple Operation',
      description: 'User-friendly interface design, complete airdrop project creation and token claiming in just a few steps'
    },
    {
      icon: <RocketLaunchIcon className="h-6 w-6" />,
      title: 'Efficient Deployment',
      description: 'Automated deployment process with one-click token and airdrop project creation'
    }
  ];

  const steps = [
    {
      step: '1',
      title: 'Connect Wallet',
      description: 'Connect to the platform using MetaMask or other Web3 wallets'
    },
    {
      step: '2',
      title: 'Create Project',
      description: 'Fill in project information, set airdrop rules and API endpoints'
    },
    {
      step: '3',
      title: 'User Query',
      description: 'Users query airdrop eligibility through wallet address'
    },
    {
      step: '4',
      title: 'Claim Tokens',
      description: 'Eligible users claim airdrop tokens with one click'
    }
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-r from-blue-600 to-purple-700">
        <div className="absolute inset-0 bg-black opacity-10"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 sm:py-32">
          <div className="text-center">
            <h1 className="text-4xl sm:text-6xl font-extrabold text-white mb-6">
              Easy Airdrop
            </h1>
            <p className="text-xl sm:text-2xl text-blue-100 mb-8 max-w-3xl mx-auto">
              Simple, secure, and efficient ERC20 token airdrop platform
            </p>
            <p className="text-lg text-blue-200 mb-12 max-w-2xl mx-auto">
              Supporting both onchain and offchain recording methods to make airdrops simpler.
              Project teams can easily create airdrop campaigns, and users can conveniently claim token rewards.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {!isConnected ? (
                <button
                  onClick={connectWallet}
                  className="inline-flex items-center px-8 py-4 border border-transparent text-lg font-medium rounded-md text-blue-700 bg-white hover:bg-blue-50 transition-colors"
                >
                  Connect Wallet to Start
                  <ArrowRightIcon className="ml-2 h-5 w-5" />
                </button>
              ) : (
                <>
                  <Link
                    to="/explore"
                    className="inline-flex items-center px-8 py-4 border border-transparent text-lg font-medium rounded-md text-blue-700 bg-white hover:bg-blue-50 transition-colors"
                  >
                    Explore Projects
                    <ArrowRightIcon className="ml-2 h-5 w-5" />
                  </Link>
                  <Link
                    to="/create"
                    className="inline-flex items-center px-8 py-4 border border-white text-lg font-medium rounded-md text-white hover:bg-white hover:text-blue-700 transition-colors"
                  >
                    Create Project
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              Why Choose Easy Airdrop?
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              We are committed to providing the simplest and most secure airdrop solutions for Web3 projects
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <div key={index} className="bg-white p-6 rounded-lg shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center justify-center w-12 h-12 bg-blue-100 text-blue-600 rounded-lg mb-4">
                  {feature.icon}
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-600">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              How to Use?
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Four simple steps to easily complete airdrop project creation and token claiming
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((step, index) => (
              <div key={index} className="text-center">
                <div className="flex items-center justify-center w-16 h-16 bg-blue-600 text-white rounded-full text-xl font-bold mx-auto mb-4">
                  {step.step}
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {step.title}
                </h3>
                <p className="text-gray-600">
                  {step.description}
                </p>
                {index < steps.length - 1 && (
                  <div className="hidden lg:block absolute top-8 left-full w-full">
                    <ArrowRightIcon className="h-6 w-6 text-gray-300 mx-auto" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-blue-600 to-purple-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
            Ready to Get Started?
          </h2>
          <p className="text-xl text-blue-100 mb-8 max-w-3xl mx-auto">
            Create your first airdrop project now, or explore existing airdrop opportunities
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/create"
              className="inline-flex items-center px-8 py-4 border border-transparent text-lg font-medium rounded-md text-blue-700 bg-white hover:bg-blue-50 transition-colors"
            >
              Create Airdrop Project
              <RocketLaunchIcon className="ml-2 h-5 w-5" />
            </Link>
            <Link
              to="/explore"
              className="inline-flex items-center px-8 py-4 border border-white text-lg font-medium rounded-md text-white hover:bg-white hover:text-blue-700 transition-colors"
            >
              Explore Airdrop Opportunities
              <SparklesIcon className="ml-2 h-5 w-5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            <div>
              <div className="text-4xl font-bold text-blue-600 mb-2">100+</div>
              <div className="text-gray-600">Airdrop Projects</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-blue-600 mb-2">10K+</div>
              <div className="text-gray-600">Active Users</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-blue-600 mb-2">1M+</div>
              <div className="text-gray-600">Tokens Distributed</div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home; 