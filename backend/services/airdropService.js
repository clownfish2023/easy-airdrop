const axios = require('axios');
const { MerkleTree } = require('merkletreejs');
const keccak256 = require('keccak256');

/**
 * Query user airdrop amount from API
 * @param {string} apiUrl - API endpoint URL
 * @param {string} userAddress - User address
 * @returns {Promise<string>} Amount of tokens user can claim
 */
async function queryUserAmount(apiUrl, userAddress) {
  try {
    // Build API request URL, supports different parameter formats
    let requestUrl = apiUrl;
    
    // If URL contains parameter placeholders, replace them
    if (apiUrl.includes('{address}')) {
      requestUrl = apiUrl.replace('{address}', userAddress);
    } else if (apiUrl.includes('{userAddress}')) {
      requestUrl = apiUrl.replace('{userAddress}', userAddress);
    } else {
      // If no placeholders, add as query parameter
      const separator = apiUrl.includes('?') ? '&' : '?';
      requestUrl = `${apiUrl}${separator}address=${userAddress}`;
    }

    const response = await axios.get(requestUrl, {
      timeout: 10000, // 10 seconds timeout
      headers: {
        'User-Agent': 'Easy-Airdrop/1.0'
      }
    });

    // Parse response data
    const data = response.data;
    
    // Support multiple response formats
    let amount = '0';
    
    if (typeof data === 'string' || typeof data === 'number') {
      // Direct return of number or string
      amount = data.toString();
    } else if (typeof data === 'object') {
      // Object format, try multiple possible field names
      amount = data.amount || data.tokens || data.value || data.eligible || '0';
      amount = amount.toString();
    }

    // Validate if return value is a valid number
    if (!/^\d+(\.\d+)?$/.test(amount)) {
      throw new Error(`Invalid amount format returned by API: ${amount}`);
    }

    return amount;

  } catch (error) {
    console.error(`Failed to query airdrop amount for user ${userAddress}:`, error.message);
    
    if (error.code === 'ECONNABORTED') {
      throw new Error('API request timeout');
    } else if (error.response) {
      throw new Error(`API returned error: ${error.response.status} ${error.response.statusText}`);
    } else if (error.request) {
      throw new Error('Unable to connect to API server');
    } else {
      throw new Error(`Query failed: ${error.message}`);
    }
  }
}

/**
 * Generate Merkle tree
 * @param {Array} userClaims - Array of user claim records
 * @returns {Promise<{merkleRoot: string, merkleProofs: Object}>}
 */
async function generateMerkleTree(userClaims) {
  try {
    // Create leaf nodes
    const leaves = userClaims.map(claim => {
      // Use keccak256(abi.encodePacked(address, amount)) format
      const packed = Buffer.concat([
        Buffer.from(claim.userAddress.slice(2), 'hex'), // Remove 0x prefix
        Buffer.from(claim.amount.padStart(64, '0'), 'hex') // Pad to 32 bytes
      ]);
      return keccak256(packed);
    });

    // Create Merkle tree
    const tree = new MerkleTree(leaves, keccak256, { sortPairs: true });
    const merkleRoot = tree.getHexRoot();

    // Generate Merkle proof for each user
    const merkleProofs = {};
    
    userClaims.forEach((claim, index) => {
      const leaf = leaves[index];
      const proof = tree.getHexProof(leaf);
      merkleProofs[claim.userAddress] = proof;
    });

    return {
      merkleRoot,
      merkleProofs
    };

  } catch (error) {
    console.error('Failed to generate Merkle tree:', error);
    throw new Error(`Failed to generate Merkle tree: ${error.message}`);
  }
}

/**
 * Verify Merkle proof
 * @param {Array} proof - Merkle proof array
 * @param {string} leaf - Leaf node hash
 * @param {string} root - Merkle root
 * @returns {boolean} Verification result
 */
function verifyMerkleProof(proof, leaf, root) {
  try {
    return MerkleTree.verify(proof, leaf, root, keccak256);
  } catch (error) {
    console.error('Failed to verify Merkle proof:', error);
    return false;
  }
}

/**
 * Calculate leaf node hash
 * @param {string} userAddress - User address
 * @param {string} amount - Token amount
 * @returns {string} Leaf node hash
 */
function calculateLeafHash(userAddress, amount) {
  const packed = Buffer.concat([
    Buffer.from(userAddress.slice(2), 'hex'),
    Buffer.from(amount.padStart(64, '0'), 'hex')
  ]);
  return keccak256(packed).toString('hex');
}

/**
 * Batch query user airdrop amounts
 * @param {string} apiUrl - API endpoint URL
 * @param {Array} userAddresses - Array of user addresses
 * @param {number} batchSize - Batch size
 * @returns {Promise<Array>} Array of query results
 */
async function batchQueryUserAmounts(apiUrl, userAddresses, batchSize = 10) {
  const results = [];
  
  for (let i = 0; i < userAddresses.length; i += batchSize) {
    const batch = userAddresses.slice(i, i + batchSize);
    
    const batchPromises = batch.map(async (address) => {
      try {
        const amount = await queryUserAmount(apiUrl, address);
        return { address, amount, success: true };
      } catch (error) {
        return { address, amount: '0', success: false, error: error.message };
      }
    });

    const batchResults = await Promise.all(batchPromises);
    results.push(...batchResults);

    // Add delay to avoid too frequent API calls
    if (i + batchSize < userAddresses.length) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }

  return results;
}

module.exports = {
  queryUserAmount,
  generateMerkleTree,
  verifyMerkleProof,
  calculateLeafHash,
  batchQueryUserAmounts
}; 