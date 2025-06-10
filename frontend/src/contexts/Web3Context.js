import React, { createContext, useContext, useState, useEffect } from 'react';
import { ethers } from 'ethers';
import toast from 'react-hot-toast';
import { createContractService } from '../services/contractService';

// Network configuration
const SUPPORTED_CHAIN_ID = parseInt(process.env.REACT_APP_CHAIN_ID || '11155111');
const RPC_URL = process.env.REACT_APP_RPC_URL;
const NETWORK_NAME = process.env.REACT_APP_NETWORK || 'sepolia';

const Web3Context = createContext();

export const useWeb3 = () => {
  const context = useContext(Web3Context);
  if (!context) {
    throw new Error('useWeb3 must be used within a Web3Provider');
  }
  return context;
};

export const Web3Provider = ({ children }) => {
  const [account, setAccount] = useState(null);
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [chainId, setChainId] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [balance, setBalance] = useState('0');
  const [contractService, setContractService] = useState(null);

  // 获取只读provider（用于不需要签名的操作）
  const getReadOnlyProvider = () => {
    if (RPC_URL) {
      return new ethers.JsonRpcProvider(RPC_URL);
    }
    return provider;
  };

  // 检查是否已连接
  useEffect(() => {
    checkConnection();
  }, []);

  // 监听账户变更
  useEffect(() => {
    if (window.ethereum) {
      window.ethereum.on('accountsChanged', handleAccountsChanged);
      window.ethereum.on('chainChanged', handleChainChanged);

      return () => {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
        window.ethereum.removeListener('chainChanged', handleChainChanged);
      };
    }
  }, []);

  // 更新余额
  useEffect(() => {
    if (account && provider) {
      updateBalance();
    }
  }, [account, provider]);

  // 更新合约服务
  useEffect(() => {
    const initContractService = async () => {
      if (provider && signer && account) {
        try {
          // 使用配置的RPC URL作为只读provider
          const readOnlyProvider = getReadOnlyProvider();
          const service = createContractService(readOnlyProvider || provider, signer, account);
          await service.init();
          setContractService(service);
        } catch (error) {
          console.error('创建合约服务失败:', error);
          setContractService(null);
        }
      } else {
        setContractService(null);
      }
    };

    initContractService();
  }, [provider, signer, account]);

  const checkConnection = async () => {
    if (window.ethereum) {
      try {
        const web3Provider = new ethers.BrowserProvider(window.ethereum);
        const accounts = await web3Provider.listAccounts();
        
        if (accounts.length > 0) {
          const web3Signer = await web3Provider.getSigner();
          const address = await web3Signer.getAddress();
          const network = await web3Provider.getNetwork();
          
          setProvider(web3Provider);
          setSigner(web3Signer);
          setAccount(address);
          setChainId(Number(network.chainId));
        }
      } catch (error) {
        console.error('检查连接失败:', error);
      }
    }
  };

  const connectWallet = async () => {
    if (!window.ethereum) {
      toast.error('Please install MetaMask wallet');
      return;
    }

    setIsConnecting(true);

    try {
      await window.ethereum.request({ method: 'eth_requestAccounts' });
      
      const web3Provider = new ethers.BrowserProvider(window.ethereum);
      const web3Signer = await web3Provider.getSigner();
      const address = await web3Signer.getAddress();
      const network = await web3Provider.getNetwork();
      
      const currentChainId = Number(network.chainId);

      // 验证网络是否正确
      if (currentChainId !== SUPPORTED_CHAIN_ID) {
        toast.error(`Please switch to ${NETWORK_NAME} network (Chain ID: ${SUPPORTED_CHAIN_ID})`);
        
        // 尝试自动切换网络
        try {
          await switchNetwork(SUPPORTED_CHAIN_ID);
          // 重新获取网络信息
          const updatedNetwork = await web3Provider.getNetwork();
          setChainId(Number(updatedNetwork.chainId));
        } catch (switchError) {
          console.error('自动切换网络失败:', switchError);
          setIsConnecting(false);
          return;
        }
      } else {
        setChainId(currentChainId);
      }

      setProvider(web3Provider);
      setSigner(web3Signer);
      setAccount(address);

      toast.success('Wallet connected successfully');
    } catch (error) {
      console.error('连接钱包失败:', error);
      toast.error('Failed to connect wallet');
    } finally {
      setIsConnecting(false);
    }
  };

  const disconnectWallet = () => {
    setProvider(null);
    setSigner(null);
    setAccount(null);
    setChainId(null);
    setBalance('0');
    toast.success('Wallet disconnected');
  };

  const handleAccountsChanged = (accounts) => {
    if (accounts.length === 0) {
      disconnectWallet();
    } else {
      setAccount(accounts[0]);
    }
  };

  const handleChainChanged = (chainId) => {
    setChainId(parseInt(chainId, 16));
    window.location.reload(); // 刷新页面以确保状态一致
  };

  const updateBalance = async () => {
    if (account && provider) {
      try {
        const balanceWei = await provider.getBalance(account);
        const balanceEth = ethers.formatEther(balanceWei);
        setBalance(balanceEth);
      } catch (error) {
        console.error('获取余额失败:', error);
      }
    }
  };

  // 创建项目（通过前端合约交互）
  const createProject = async (projectConfig) => {
    if (!contractService) {
      throw new Error('合约服务未初始化');
    }
    return await contractService.createProject(projectConfig);
  };

  // 创建代币（通过前端合约交互）
  const createToken = async (tokenConfig) => {
    if (!contractService) {
      throw new Error('合约服务未初始化');
    }
    return await contractService.createToken(tokenConfig);
  };

  // 领取空投（链上记录方式）
  const claimOnchain = async (projectId) => {
    if (!contractService) {
      throw new Error('合约服务未初始化');
    }
    return await contractService.claimOnchain(projectId);
  };

  // 领取空投（链下记录方式）
  const claimOffchain = async (projectId, amount, merkleProof) => {
    if (!contractService) {
      throw new Error('合约服务未初始化');
    }
    return await contractService.claimOffchain(projectId, amount, merkleProof);
  };

  // 获取项目信息
  const getProjectInfo = async (projectId) => {
    if (!contractService) {
      throw new Error('合约服务未初始化');
    }
    return await contractService.getProjectInfo(projectId);
  };

  // 获取用户领取信息
  const getUserClaimInfo = async (projectId, userAddress) => {
    if (!contractService) {
      throw new Error('合约服务未初始化');
    }
    return await contractService.getUserClaimInfo(projectId, userAddress);
  };

  // 获取代币信息
  const getTokenInfo = async (tokenAddress) => {
    if (!contractService) {
      throw new Error('合约服务未初始化');
    }
    return await contractService.getTokenInfo(tokenAddress);
  };

  // 切换网络
  const switchNetwork = async (targetChainId) => {
    if (!window.ethereum) {
      toast.error('请安装 MetaMask 钱包');
      return false;
    }

    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: `0x${targetChainId.toString(16)}` }],
      });
      return true;
    } catch (error) {
      console.error('切换网络失败:', error);
      toast.error('切换网络失败');
      return false;
    }
  };

  // 添加代币到钱包
  const addTokenToWallet = async (tokenAddress, tokenSymbol, tokenDecimals = 18, tokenImage = '') => {
    if (!window.ethereum) {
      toast.error('请安装 MetaMask 钱包');
      return false;
    }

    try {
      await window.ethereum.request({
        method: 'wallet_watchAsset',
        params: {
          type: 'ERC20',
          options: {
            address: tokenAddress,
            symbol: tokenSymbol,
            decimals: tokenDecimals,
            image: tokenImage,
          },
        },
      });
      
      toast.success('代币已添加到钱包');
      return true;
    } catch (error) {
      console.error('添加代币失败:', error);
      toast.error('添加代币失败');
      return false;
    }
  };

  const value = {
    // 状态
    account,
    provider,
    signer,
    chainId,
    balance,
    isConnecting,
    isConnected: !!account,

    // 网络配置
    supportedChainId: SUPPORTED_CHAIN_ID,
    rpcUrl: RPC_URL,
    networkName: NETWORK_NAME,
    isCorrectNetwork: chainId === SUPPORTED_CHAIN_ID,

    // 方法
    connectWallet,
    disconnectWallet,
    updateBalance,
    switchNetwork,
    addTokenToWallet,
    getReadOnlyProvider,

    // 合约交互
    contractService,
    createProject,
    createToken,
    claimOnchain,
    claimOffchain,
    getProjectInfo,
    getUserClaimInfo,
    getTokenInfo,

    // 工具方法
    formatAddress: (address) => {
      if (!address) return '';
      return `${address.slice(0, 6)}...${address.slice(-4)}`;
    },
    
    formatBalance: (balance, decimals = 4) => {
      const num = parseFloat(balance);
      return num.toFixed(decimals);
    }
  };

  return (
    <Web3Context.Provider value={value}>
      {children}
    </Web3Context.Provider>
  );
}; 