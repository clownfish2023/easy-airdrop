const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Project = sequelize.define('Project', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  
  // Basic information
  name: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [1, 100]
    }
  },
  
  description: {
    type: DataTypes.TEXT,
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [1, 2000]
    }
  },
  
  logo_url: {
    type: DataTypes.STRING,
    allowNull: true,
    validate: {
      isUrl: true
    }
  },
  
  website_url: {
    type: DataTypes.STRING,
    allowNull: true,
    validate: {
      isUrl: true
    }
  },
  
  social_media_urls: {
    type: DataTypes.JSON,
    defaultValue: []
  },
  
  // Token information
  token_address: {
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
  
  token_name: {
    type: DataTypes.STRING,
    allowNull: true
  },
  
  token_symbol: {
    type: DataTypes.STRING,
    allowNull: true
  },
  
  token_decimals: {
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: 18
  },
  
  // Airdrop configuration
  query_deadline: {
    type: DataTypes.DATE,
    allowNull: false,
    validate: {
      isDate: true,
      isAfter: new Date().toDateString()
    }
  },
  
  record_type: {
    type: DataTypes.ENUM('ONCHAIN', 'OFFCHAIN'),
    allowNull: false
  },
  
  total_amount: {
    type: DataTypes.STRING, // Use string to store large numbers
    allowNull: false,
    validate: {
      notEmpty: true
    }
  },
  
  merkle_root: {
    type: DataTypes.STRING(66),
    allowNull: true
  },
  
  // API configuration
  api_url: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      notEmpty: true,
      isUrl: true
    }
  },
  
  // Blockchain information
  contract_id: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  
  tx_hash: {
    type: DataTypes.STRING(66),
    allowNull: true
  },
  
  // Status
  status: {
    type: DataTypes.ENUM('DRAFT', 'ACTIVE', 'PAUSED', 'COMPLETED'),
    defaultValue: 'DRAFT'
  },
  
  // Creator information
  creator: {
    type: DataTypes.STRING(42),
    allowNull: false,
    validate: {
      len: [42, 42],
      isEthereumAddress(value) {
        if (!/^0x[a-fA-F0-9]{40}$/.test(value)) {
          throw new Error('Invalid Ethereum address');
        }
      }
    },
    set(value) {
      this.setDataValue('creator', value.toLowerCase());
    }
  },
  
  // Creator encrypted private key (only for on-chain recording projects)
  creator_private_key: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  
  // Statistics
  participant_count: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  
  claim_count: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  
  claimed_amount: {
    type: DataTypes.STRING,
    defaultValue: '0'
  }
}, {
  tableName: 'projects',
  timestamps: true,
  underscored: true,
  indexes: [
    {
      fields: ['creator']
    },
    {
      fields: ['status']
    },
    {
      fields: ['record_type']
    },
    {
      fields: ['query_deadline']
    },
    {
      fields: ['contract_id']
    }
  ]
});

module.exports = Project; 