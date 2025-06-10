const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const UserClaim = sequelize.define('UserClaim', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  
  // Project information
  project_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'projects',
      key: 'id'
    }
  },
  
  contract_project_id: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  
  // User information
  user_address: {
    type: DataTypes.STRING(42),
    allowNull: false,
    validate: {
      len: [42, 42],
      isEthereumAddress(value) {
        if (!/^0x[a-fA-F0-9]{40}$/.test(value)) {
          throw new Error('Invalid Ethereum address');
        }
      }
    }
  },
  
  // Claim information
  amount: {
    type: DataTypes.STRING, // Use string to store large numbers
    allowNull: false,
    defaultValue: '0'
  },
  
  claimed: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  
  claim_tx_hash: {
    type: DataTypes.STRING(66),
    allowNull: true
  },
  
  claim_timestamp: {
    type: DataTypes.DATE,
    allowNull: true
  },
  
  // Merkle proof (for off-chain recording)
  merkle_proof: {
    type: DataTypes.JSON,
    allowNull: true
  },
  
  // Query information
  query_timestamp: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  
  query_response: {
    type: DataTypes.TEXT, // Raw API response data
    allowNull: true
  }
}, {
  tableName: 'user_claims',
  timestamps: true,
  underscored: true,
  indexes: [
    {
      unique: true,
      fields: ['project_id', 'user_address']
    },
    {
      fields: ['user_address']
    },
    {
      fields: ['claimed']
    },
    {
      fields: ['amount']
    }
  ]
});

module.exports = UserClaim; 