const { initializeDatabase } = require('../models');
require('dotenv').config();

/**
 * Database migration script
 * For migrating data from MongoDB to PostgreSQL
 * 
 * Usage:
 * 1. Ensure PostgreSQL database is installed and running
 * 2. Update database configuration in .env file
 * 3. Run: node migrations/migrate-to-postgres.js
 */

async function migrateToPostgreSQL() {
  try {
    console.log('Starting database migration...');
    
    // Initialize PostgreSQL database
    await initializeDatabase();
    
    console.log('✅ PostgreSQL database initialization completed');
    console.log('📋 Please note the following field name changes:');
    console.log('');
    console.log('Projects table field changes:');
    console.log('  - logoUrl -> logo_url');
    console.log('  - websiteUrl -> website_url');
    console.log('  - socialMediaUrls -> social_media_urls');
    console.log('  - tokenAddress -> token_address');
    console.log('  - tokenName -> token_name');
    console.log('  - tokenSymbol -> token_symbol');
    console.log('  - tokenDecimals -> token_decimals');
    console.log('  - queryDeadline -> query_deadline');
    console.log('  - recordType -> record_type');
    console.log('  - totalAmount -> total_amount');
    console.log('  - claimedAmount -> claimed_amount');
    console.log('  - apiUrl -> api_url');
    console.log('  - contractId -> contract_id');
    console.log('  - merkleRoot -> merkle_root');
    console.log('  - participantCount -> participant_count');
    console.log('  - claimCount -> claim_count');
    console.log('  - creatorPrivateKey -> creator_private_key');
    console.log('');
    console.log('UserClaims table field changes:');
    console.log('  - projectId -> project_id');
    console.log('  - contractProjectId -> contract_project_id');
    console.log('  - userAddress -> user_address');
    console.log('  - claimTxHash -> claim_tx_hash');
    console.log('  - claimTimestamp -> claim_timestamp');
    console.log('  - merkleProof -> merkle_proof');
    console.log('  - queryTimestamp -> query_timestamp');
    console.log('  - queryResponse -> query_response');
    console.log('');
    console.log('🔄 If you have existing MongoDB data to migrate,');
    console.log('   please manually write data migration scripts or use data import tools.');
    console.log('');
    console.log('✅ Database migration completed!');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Database migration failed:', error);
    process.exit(1);
  }
}

// If running this script directly
if (require.main === module) {
  migrateToPostgreSQL();
}

module.exports = { migrateToPostgreSQL }; 