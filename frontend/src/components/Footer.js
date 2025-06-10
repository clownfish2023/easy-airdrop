import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="bg-white border-t border-gray-200">
      <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Logo and description */}
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center space-x-2 mb-4">
              <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">EA</span>
              </div>
              <span className="text-xl font-bold text-gray-900">Easy Airdrop</span>
            </div>
            <p className="text-gray-600 text-sm max-w-md">
              Simple and easy-to-use airdrop platform supporting onchain and offchain ERC20 token airdrop distribution.
              Helping project teams easily create airdrop campaigns and users conveniently claim token rewards.
            </p>
          </div>

          {/* Product links */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 tracking-wider uppercase mb-4">
              Product
            </h3>
            <ul className="space-y-2">
              <li>
                <Link to="/explore" className="text-gray-600 hover:text-gray-900 text-sm">
                  Explore Projects
                </Link>
              </li>
              <li>
                <Link to="/create" className="text-gray-600 hover:text-gray-900 text-sm">
                  Create Project
                </Link>
              </li>
              <li>
                <Link to="/my-projects" className="text-gray-600 hover:text-gray-900 text-sm">
                  My Projects
                </Link>
              </li>
            </ul>
          </div>

          {/* Resource links */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 tracking-wider uppercase mb-4">
              Resources
            </h3>
            <ul className="space-y-2">
              <li>
                <a 
                  href="https://github.com/easy-airdrop" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-gray-600 hover:text-gray-900 text-sm"
                >
                  GitHub
                </a>
              </li>
              <li>
                <a 
                  href="#" 
                  className="text-gray-600 hover:text-gray-900 text-sm"
                >
                  Documentation
                </a>
              </li>
              <li>
                <a 
                  href="#" 
                  className="text-gray-600 hover:text-gray-900 text-sm"
                >
                  API
                </a>
              </li>
              <li>
                <a 
                  href="#" 
                  className="text-gray-600 hover:text-gray-900 text-sm"
                >
                  Help Center
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-8 border-t border-gray-200">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <p className="text-gray-500 text-sm">
              © 2024 Easy Airdrop. All rights reserved.
            </p>
            <div className="flex space-x-6 mt-4 md:mt-0">
              <a href="#" className="text-gray-400 hover:text-gray-500">
                <span className="sr-only">Twitter</span>
                <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M6.29 18.251c7.547 0 11.675-6.253 11.675-11.675 0-.178 0-.355-.012-.53A8.348 8.348 0 0020 3.92a8.19 8.19 0 01-2.357.646 4.118 4.118 0 001.804-2.27 8.224 8.224 0 01-2.605.996 4.107 4.107 0 00-6.993 3.743 11.65 11.65 0 01-8.457-4.287 4.106 4.106 0 001.27 5.477A4.073 4.073 0 01.8 7.713v.052a4.105 4.105 0 003.292 4.022 4.095 4.095 0 01-1.853.07 4.108 4.108 0 003.834 2.85A8.233 8.233 0 010 16.407a11.616 11.616 0 006.29 1.84"/>
                </svg>
              </a>
              <a href="#" className="text-gray-400 hover:text-gray-500">
                <span className="sr-only">GitHub</span>
                <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 0C4.477 0 0 4.484 0 10.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0110 4.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.203 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.942.359.31.678.921.678 1.856 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0020 10.017C20 4.484 15.522 0 10 0z" clipRule="evenodd"/>
                </svg>
              </a>
              <a href="#" className="text-gray-400 hover:text-gray-500">
                <span className="sr-only">Discord</span>
                <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M16.942 6.478c-1.395-.631-2.888-1.092-4.445-1.355a.048.048 0 00-.051.024c-.192.34-.405.784-.554 1.132a16.364 16.364 0 00-4.924 0 10.546 10.546 0 00-.563-1.132.05.05 0 00-.051-.024c-1.558.263-3.05.724-4.445 1.355a.045.045 0 00-.021.018C.356 9.301-.213 11.945.066 14.562a.054.054 0 00.021.037c1.734 1.273 3.414 2.044 5.063 2.555a.048.048 0 00.053-.018c.29-.393.548-.808.768-1.242a.048.048 0 00-.026-.067c-.552-.209-1.076-.459-1.573-.732a.049.049 0 01-.005-.082c.105-.079.211-.161.312-.245a.046.046 0 01.049-.007c3.301 1.506 6.875 1.506 10.134 0a.046.046 0 01.049.007c.101.084.207.166.312.245a.049.049 0 01-.005.082c-.497.273-1.021.523-1.573.732a.048.048 0 00-.026.067c.22.434.478.849.768 1.242a.048.048 0 00.053.018c1.654-.511 3.334-1.282 5.063-2.555a.048.048 0 00.021-.037c.331-3.018-.555-5.639-2.349-7.966a.038.038 0 00-.021-.018zM6.678 12.848c-.784 0-1.429-.719-1.429-1.601 0-.883.631-1.601 1.429-1.601.803 0 1.44.723 1.429 1.601 0 .882-.631 1.601-1.429 1.601zm6.644 0c-.784 0-1.429-.719-1.429-1.601 0-.883.631-1.601 1.429-1.601.803 0 1.44.723 1.429 1.601 0 .882-.626 1.601-1.429 1.601z"/>
                </svg>
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer; 