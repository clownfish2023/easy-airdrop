const axios = require('axios');

// API Base URL
const API_BASE = 'http://localhost:3002';

/**
 * Simple usage example
 */
async function main() {
  console.log('🎮 Airdrop API Usage Example\n');
  
  try {
    // Test address
    const testAddress = '0x742D35Cc6634C0532925a3b8D8E43E4D3e9AE48b';
    
    // 1. Calculate airdrop amount
    console.log('💰 Calculate airdrop amount:');
    const response = await axios.get(`${API_BASE}/airdrop/${testAddress}`);
    const data = response.data.data;
    
    console.log(`Address: ${data.address}`);
    console.log(`Airdrop amount: ${data.amount.toLocaleString()} tokens`);
    console.log(`Calculated at: ${new Date(data.calculatedAt).toLocaleString('en-US')}`);
    console.log(`First time: ${data.isFirstTime ? 'Yes' : 'No'}`);
    
    // 2. Using POST method
    console.log('\n📮 Using POST method:');
    const postResponse = await axios.post(`${API_BASE}/airdrop`, {
      address: '0x1234567890123456789012345678901234567890'
    });
    console.log(`POST result: ${postResponse.data.data.amount.toLocaleString()} tokens`);
    
    // 3. Get statistics
    console.log('\n📊 Statistics:');
    const statsResponse = await axios.get(`${API_BASE}/statistics`);
    const stats = statsResponse.data.data;
    console.log(`Total addresses: ${stats.totalAddresses}`);
    console.log(`Total tokens: ${stats.totalAmount.toLocaleString()}`);
    console.log(`Average amount: ${stats.averageAmount.toLocaleString()}`);
    
  } catch (error) {
    console.error('❌ Error:', error.response?.data?.error || error.message);
  }
}

// Run example
main(); 