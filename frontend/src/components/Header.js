import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useWeb3 } from '../contexts/Web3Context';
import { 
  Bars3Icon, 
  XMarkIcon,
  WalletIcon,
  ChevronDownIcon,
  ArrowTopRightOnSquareIcon
} from '@heroicons/react/24/outline';
import { Menu, Transition } from '@headlessui/react';

const Header = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const { 
    account, 
    balance, 
    isConnected, 
    isConnecting, 
    connectWallet, 
    disconnectWallet,
    formatAddress,
    formatBalance,
    chainId
  } = useWeb3();

  const navigation = [
    { name: 'Home', href: '/', current: location.pathname === '/' },
    { name: 'Explore', href: '/explore', current: location.pathname === '/explore' },
    { name: 'My Projects', href: '/my-projects', current: location.pathname === '/my-projects' },
    { name: 'Create', href: '/create', current: location.pathname === '/create' },
  ];

  const getChainName = (chainId) => {
    const chainNames = {
      1: 'Ethereum',
      3: 'Ropsten',
      4: 'Rinkeby',
      5: 'Goerli',
      42: 'Kovan',
      137: 'Polygon',
      1337: 'Localhost'
    };
    return chainNames[chainId] || `Chain ${chainId}`;
  };

  return (
    <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex items-center">
            <Link to="/" className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">EA</span>
              </div>
              <span className="text-xl font-bold text-gray-900">Easy Airdrop</span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex space-x-8">
            {navigation.map((item) => (
              <Link
                key={item.name}
                to={item.href}
                className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  item.current
                    ? 'bg-blue-100 text-blue-700'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                {item.name}
              </Link>
            ))}
          </nav>

          {/* Wallet Connection */}
          <div className="flex items-center space-x-4">
            {/* Chain Indicator */}
            {isConnected && chainId && (
              <div className="hidden sm:flex items-center px-3 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                {getChainName(chainId)}
              </div>
            )}

            {/* Wallet Button */}
            {!isConnected ? (
              <button
                onClick={connectWallet}
                disabled={isConnecting}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isConnecting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Connecting...
                  </>
                ) : (
                  <>
                    <WalletIcon className="h-4 w-4 mr-2" />
                    Connect Wallet
                  </>
                )}
              </button>
            ) : (
              <Menu as="div" className="relative">
                <Menu.Button className="flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500">
                  <WalletIcon className="h-4 w-4 mr-2" />
                  <div className="text-left">
                    <div className="text-xs text-gray-500">
                      {formatBalance(balance)} ETH
                    </div>
                    <div className="text-sm">
                      {formatAddress(account)}
                    </div>
                  </div>
                  <ChevronDownIcon className="h-4 w-4 ml-2" />
                </Menu.Button>

                <Transition
                  enter="transition ease-out duration-100"
                  enterFrom="transform opacity-0 scale-95"
                  enterTo="transform opacity-100 scale-100"
                  leave="transition ease-in duration-75"
                  leaveFrom="transform opacity-100 scale-100"
                  leaveTo="transform opacity-0 scale-95"
                >
                  <Menu.Items className="absolute right-0 mt-2 w-64 bg-white rounded-md shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none z-50">
                    <div className="p-4 border-b border-gray-100">
                      <div className="text-sm font-medium text-gray-900">Account Info</div>
                      <div className="text-xs text-gray-500 mt-1 break-all">{account}</div>
                      <div className="text-xs text-gray-500 mt-1">
                        Balance: {formatBalance(balance, 6)} ETH
                      </div>
                      {chainId && (
                        <div className="text-xs text-gray-500 mt-1">
                          Network: {getChainName(chainId)}
                        </div>
                      )}
                    </div>
                    
                    <div className="p-2">
                      <Menu.Item>
                        {({ active }) => (
                          <button
                            onClick={() => navigator.clipboard.writeText(account)}
                            className={`${
                              active ? 'bg-gray-100' : ''
                            } w-full text-left px-3 py-2 text-sm text-gray-700 rounded-md transition-colors`}
                          >
                            Copy Address
                          </button>
                        )}
                      </Menu.Item>
                      
                      <Menu.Item>
                        {({ active }) => (
                          <a
                            href={`https://etherscan.io/address/${account}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`${
                              active ? 'bg-gray-100' : ''
                            } w-full flex items-center px-3 py-2 text-sm text-gray-700 rounded-md transition-colors`}
                          >
                            View on Etherscan
                            <ArrowTopRightOnSquareIcon className="h-4 w-4 ml-1" />
                          </a>
                        )}
                      </Menu.Item>
                      
                      <Menu.Item>
                        {({ active }) => (
                          <button
                            onClick={disconnectWallet}
                            className={`${
                              active ? 'bg-red-50 text-red-700' : 'text-red-600'
                            } w-full text-left px-3 py-2 text-sm rounded-md transition-colors`}
                          >
                            Disconnect
                          </button>
                        )}
                      </Menu.Item>
                    </div>
                  </Menu.Items>
                </Transition>
              </Menu>
            )}

            {/* Mobile menu button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100"
            >
              {mobileMenuOpen ? (
                <XMarkIcon className="h-6 w-6" />
              ) : (
                <Bars3Icon className="h-6 w-6" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-gray-200 py-4">
            <div className="space-y-1">
              {navigation.map((item) => (
                <Link
                  key={item.name}
                  to={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block px-3 py-2 rounded-md text-base font-medium ${
                    item.current
                      ? 'bg-blue-100 text-blue-700'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  {item.name}
                </Link>
              ))}
            </div>
            
            {/* Mobile Chain Indicator */}
            {isConnected && chainId && (
              <div className="mt-4 px-3">
                <div className="flex items-center px-3 py-2 bg-green-100 text-green-800 rounded-md text-sm font-medium">
                  <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                  Connected to {getChainName(chainId)}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
};

export default Header; 