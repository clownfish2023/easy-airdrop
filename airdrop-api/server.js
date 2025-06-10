const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3002;

// Trust proxy settings - resolve X-Forwarded-For header issues
app.set('trust proxy', true);

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per 15 minutes
  standardHeaders: true, // Return rate limit info in `RateLimit-*` headers
  legacyHeaders: false, // Disable `X-RateLimit-*` headers
  skipSuccessfulRequests: false,
  // Custom key generator to avoid IP identification issues
  keyGenerator: (req) => {
    return req.ip || req.connection.remoteAddress || 'anonymous';
  }
});
app.use(limiter);

// Store calculated address records
const airdropRecords = new Map();

/**
 * Validate Ethereum address format
 */
function isValidEthereumAddress(address) {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
}

/**
 * Generate pseudo-random number based on address (100000-200000 range)
 * Use address as seed to ensure same address gets same result each time
 */
function generateAirdropAmount(address) {
  // Create hash using address
  const hash = crypto.createHash('sha256').update(address.toLowerCase()).digest('hex');
  // Take first 8 characters of hash as seed
  const seed = parseInt(hash.substring(0, 8), 16);
  
  // Generate value in 100000-200000 range
  const min = 100000;
  const max = 200000;
  const amount = min + (seed % (max - min + 1));
  
  return amount;
}

/**
 * GET /airdrop
 * Calculate airdrop token amount based on address (query parameter)
 */
app.get('/airdrop', (req, res) => {
  try {
    const { address } = req.query;
    
    if (!address) {
      return res.status(400).json({
        success: false,
        error: 'Missing address parameter'
      });
    }
    
    // Validate address format
    if (!isValidEthereumAddress(address)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid Ethereum address format'
      });
    }
    
    // Check if already calculated
    const addressKey = address.toLowerCase();
    if (airdropRecords.has(addressKey)) {
      const record = airdropRecords.get(addressKey);
      
      // Return the amount directly for compatibility with backend
      return res.json(record.amount.toString());
    }
    
    // Calculate airdrop amount
    const amount = generateAirdropAmount(address);
    const calculatedAt = new Date().toISOString();
    
    // Record calculation result
    airdropRecords.set(addressKey, {
      amount,
      calculatedAt
    });
    
    // Return the amount directly for compatibility with backend
    res.json(amount.toString());
    
  } catch (error) {
    console.error('Airdrop amount calculation error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * GET /airdrop/:address
 * Calculate airdrop token amount based on address
 */
app.get('/airdrop/:address', (req, res) => {
  try {
    const { address } = req.params;
    
    // Validate address format
    if (!isValidEthereumAddress(address)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid Ethereum address format'
      });
    }
    
    // Check if already calculated
    const addressKey = address.toLowerCase();
    if (airdropRecords.has(addressKey)) {
      const record = airdropRecords.get(addressKey);
      return res.json({
        success: true,
        data: {
          address: address,
          amount: record.amount,
          calculatedAt: record.calculatedAt,
          isFirstTime: false
        }
      });
    }
    
    // Calculate airdrop amount
    const amount = generateAirdropAmount(address);
    const calculatedAt = new Date().toISOString();
    
    // Record calculation result
    airdropRecords.set(addressKey, {
      amount,
      calculatedAt
    });
    
    res.json({
      success: true,
      data: {
        address: address,
        amount: amount,
        calculatedAt: calculatedAt,
        isFirstTime: true
      }
    });
    
  } catch (error) {
    console.error('Airdrop amount calculation error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * POST /airdrop
 * Calculate airdrop token amount based on address (POST method)
 */
app.post('/airdrop', (req, res) => {
  try {
    const { address } = req.body;
    
    if (!address) {
      return res.status(400).json({
        success: false,
        error: 'Missing address parameter'
      });
    }
    
    // Validate address format
    if (!isValidEthereumAddress(address)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid Ethereum address format'
      });
    }
    
    // Check if already calculated
    const addressKey = address.toLowerCase();
    if (airdropRecords.has(addressKey)) {
      const record = airdropRecords.get(addressKey);
      return res.json({
        success: true,
        data: {
          address: address,
          amount: record.amount,
          calculatedAt: record.calculatedAt,
          isFirstTime: false
        }
      });
    }
    
    // Calculate airdrop amount
    const amount = generateAirdropAmount(address);
    const calculatedAt = new Date().toISOString();
    
    // Record calculation result
    airdropRecords.set(addressKey, {
      amount,
      calculatedAt
    });
    
    res.json({
      success: true,
      data: {
        address: address,
        amount: amount,
        calculatedAt: calculatedAt,
        isFirstTime: true
      }
    });
    
  } catch (error) {
    console.error('Airdrop amount calculation error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * GET /records
 * Get all airdrop records
 */
app.get('/records', (req, res) => {
  try {
    const records = [];
    for (const [address, data] of airdropRecords.entries()) {
      records.push({
        address,
        amount: data.amount,
        calculatedAt: data.calculatedAt
      });
    }
    
    res.json({
      success: true,
      data: {
        total: records.length,
        records: records.sort((a, b) => new Date(b.calculatedAt) - new Date(a.calculatedAt))
      }
    });
    
  } catch (error) {
    console.error('Get airdrop records error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * GET /statistics
 * Get airdrop statistics
 */
app.get('/statistics', (req, res) => {
  try {
    const amounts = Array.from(airdropRecords.values()).map(record => record.amount);
    
    const statistics = {
      totalAddresses: airdropRecords.size,
      totalAmount: amounts.reduce((sum, amount) => sum + amount, 0),
      averageAmount: amounts.length > 0 ? Math.round(amounts.reduce((sum, amount) => sum + amount, 0) / amounts.length) : 0,
      minAmount: amounts.length > 0 ? Math.min(...amounts) : 0,
      maxAmount: amounts.length > 0 ? Math.max(...amounts) : 0
    };
    
    res.json({
      success: true,
      data: statistics
    });
    
  } catch (error) {
    console.error('Get airdrop statistics error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * DELETE /reset
 * Reset all airdrop records (for testing only)
 */
app.delete('/reset', (req, res) => {
  try {
    airdropRecords.clear();
    
    res.json({
      success: true,
      message: 'All airdrop records have been reset'
    });
    
  } catch (error) {
    console.error('Reset airdrop records error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    service: 'airdrop-api',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Server error:', error);
  res.status(500).json({ 
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? error.message : 'Please try again later'
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Airdrop API server running on port ${PORT}`);
  console.log(`📍 Health check: http://localhost:${PORT}/health`);
  console.log(`🎲 Airdrop calculation: http://localhost:${PORT}/airdrop/:address`);
}); 