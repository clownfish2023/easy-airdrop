# Easy Airdrop - Simple Airdrop Platform

## Project Overview

Easy Airdrop is a comprehensive ERC20 token airdrop solution that supports creating, managing, and distributing token airdrops. The platform provides a user-friendly interface and powerful backend services, allowing token issuers to easily conduct airdrop activities.

## ✨ Key Features

### 🔐 Smart Contract Features
- **Dual Record Methods**: Supports both onchain direct recording and offchain Merkle tree airdrop methods
- **Secure and Reliable**: Uses OpenZeppelin contract library with reentrancy attack protection
- **Flexible Management**: Project creators and contract administrators can manage airdrop projects
- **Batch Operations**: Supports batch setting of user airdrop amounts

### 💻 Frontend Features
- **Modern UI**: Modern interface based on React + Tailwind CSS
- **Wallet Connection**: Integrates Web3Modal, supports multiple wallet connections
- **Real-time Data**: Uses React Query for data management and caching
- **Responsive Design**: Perfect adaptation to various device screens

### ⚡ Backend Services
- **RESTful API**: Provides complete API interfaces
- **Data Persistence**: Uses MongoDB to store project data
- **Security Protection**: Integrates Helmet and rate limiting protection
- **Scheduled Tasks**: Supports scheduled task processing
- **File Upload**: Supports project logo and other file uploads

## 🛠 Technology Stack

### Smart Contracts
- **Solidity**: ^0.8.20
- **Hardhat**: Development, testing, and deployment framework
- **OpenZeppelin**: Secure smart contract library
- **Ethers.js**: Ethereum interaction library

### Frontend
- **React**: ^18.2.0
- **TypeScript**: Type safety
- **Tailwind CSS**: Styling framework
- **Web3Modal**: Wallet connection
- **Wagmi**: React Hooks for Ethereum
- **React Query**: Data state management
- **React Router**: Route management

### Backend
- **Node.js**: Runtime environment
- **Express**: Web framework
- **MongoDB**: Database
- **Mongoose**: ODM
- **JWT**: Authentication
- **Multer**: File upload

## 📦 Project Structure

```
easy-airdrop/
├── contracts/          # Smart contracts
│   ├── contracts/      # Solidity contract files
│   ├── scripts/        # Deployment scripts
│   └── test/          # Contract tests
├── backend/           # Backend services
│   ├── routes/        # API routes
│   ├── models/        # Data models
│   ├── services/      # Business logic
│   └── server.js      # Server entry point
├── frontend/          # Frontend application
│   ├── src/           # Source code
│   ├── public/        # Static assets
│   └── build/         # Build output
└── package.json       # Project configuration
```

## 🚀 Quick Start

### Environment Requirements

- Node.js >= 16.0.0
- npm >= 8.0.0
- MongoDB >= 4.4.0
- MetaMask or other Web3 wallets

### Installation Steps

1. **Clone the project**
```bash
git clone https://github.com/your-username/easy-airdrop.git
cd easy-airdrop
```

2. **Install all dependencies**
```bash
npm run install:all
```

3. **Environment Configuration**

Create environment variable files:

**Smart Contract Environment** (`contracts/.env`):
```env
PRIVATE_KEY=your_private_key
INFURA_API_KEY=your_infura_api_key
ETHERSCAN_API_KEY=your_etherscan_api_key
```

**Backend Environment** (`backend/.env`):
```env
PORT=3001
MONGODB_URI=mongodb://localhost:27017/easy-airdrop
JWT_SECRET=your_jwt_secret
```

**Frontend Environment** (`frontend/.env`):
```env
REACT_APP_API_URL=http://localhost:3001
REACT_APP_WALLETCONNECT_PROJECT_ID=your_project_id
```

4. **Start the database**
```bash
# Ensure MongoDB is running
mongod
```

5. **Compile and deploy smart contracts**
```bash
npm run build:contracts
npm run deploy:contracts
```

6. **Start development servers**
```bash
npm start
```

Services will start on the following ports:
- Frontend: http://localhost:3000
- Backend: http://localhost:3001

## 📖 Usage Guide

### Creating Airdrop Projects

1. Connect wallet to the platform
2. Click the "Create Project" button
3. Fill in project information:
   - Project name and description
   - Project logo and website link
   - Select token contract address
   - Set query deadline
   - Choose record method (onchain/offchain)
   - Set total airdrop amount

### Managing Airdrop Lists

**Onchain Record Method**:
- Can batch set user addresses and corresponding airdrop amounts through interface or API
- Data is stored directly in smart contracts, completely decentralized

**Offchain Record Method**:
- Prepare CSV format airdrop list
- System will automatically generate Merkle tree
- Upload Merkle root to smart contract

### User Claiming Airdrops

1. Users visit the platform and connect wallet
2. View claimable airdrop projects
3. Click "Claim" button
4. Confirm transaction and wait for block confirmation

## 🧪 Testing

### Smart Contract Testing
```bash
cd contracts
npm test
```

### Backend Testing
```bash
cd backend
npm test
```

### Frontend Testing
```bash
cd frontend
npm test
```

## 🏗 Deployment

### Smart Contract Deployment

**Testnet Deployment**:
```bash
npm run deploy:contracts -- --network sepolia
```

**Mainnet Deployment**:
```bash
npm run deploy:contracts -- --network mainnet
```

### Production Environment Deployment

1. **Build frontend**
```bash
cd frontend
npm run build
```

2. **Configure production environment variables**

3. **Deploy to server**
```bash
# Deploy backend
cd backend
npm start

# Deploy frontend (using nginx or other web servers)
# Deploy frontend/build directory content to web server
```

## 🔒 Security Considerations

- Keep private keys and mnemonics secure, do not commit to code repositories
- Use HTTPS in production environment
- Regularly update dependency packages to fix security vulnerabilities
- Thoroughly test smart contracts before deployment
- Recommend security audits for smart contracts

## 🤝 Contributing Guidelines

We welcome community contributions! Please follow these steps:

1. Fork this repository
2. Create feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👥 Team

Easy Airdrop Team

## 📞 Contact Us

- Project Website: [https://easy-airdrop.com](https://easy-airdrop.com)
- Email: contact@easy-airdrop.com
- Twitter: [@EasyAirdrop](https://twitter.com/EasyAirdrop)

## 🔗 Related Links

- [Smart Contract Source Code](./contracts/)
- [API Documentation](./docs/api.md)
- [Frontend Component Documentation](./docs/components.md)
- [Deployment Guide](./docs/deployment.md)

---

**⚠️ Disclaimer**: This project is for learning and research purposes only. Before using in production environment, please ensure thorough testing and security audits. 