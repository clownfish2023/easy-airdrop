const crypto = require('crypto');

// Create a 32-byte key from the provided key
const keyString = process.env.ENCRYPTION_KEY || 'your-32-char-secret-key-here!!!';
const ENCRYPTION_KEY = crypto.createHash('sha256').update(keyString).digest();
const ALGORITHM = 'aes-256-cbc';

/**
 * Encrypt private key for secure storage
 */
function encryptPrivateKey(privateKey) {
  try {
    // Generate random IV
    const iv = crypto.randomBytes(16);
    
    // Create cipher with key and IV  
    const cipher = crypto.createCipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
    
    // Encrypt the private key
    let encrypted = cipher.update(privateKey, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    // Combine IV and encrypted data
    const result = iv.toString('hex') + ':' + encrypted;
    
    return result;
  } catch (error) {
    console.error('Failed to encrypt private key:', error);
    throw new Error('Encryption failed');
  }
}

/**
 * Decrypt private key for use
 */
function decryptPrivateKey(encryptedData) {
  try {
    // Split the encrypted data
    const parts = encryptedData.split(':');
    if (parts.length !== 2) {
      throw new Error('Invalid encrypted data format');
    }
    
    const iv = Buffer.from(parts[0], 'hex');
    const encrypted = parts[1];
    
    // Create decipher with key and IV
    const decipher = crypto.createDecipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
    
    // Decrypt
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  } catch (error) {
    console.error('Failed to decrypt private key:', error);
    throw new Error('Decryption failed');
  }
}

/**
 * Validate private key format
 */
function validatePrivateKey(privateKey) {
  if (!privateKey || typeof privateKey !== 'string') {
    return false;
  }
  
  // Remove 0x prefix if present
  const cleanKey = privateKey.startsWith('0x') ? privateKey.slice(2) : privateKey;
  
  // Check if it's a valid 64-character hex string
  if (cleanKey.length !== 64) {
    return false;
  }
  
  // Check if it's valid hex
  if (!/^[0-9a-fA-F]+$/.test(cleanKey)) {
    return false;
  }
  
  return true;
}

module.exports = {
  encryptPrivateKey,
  decryptPrivateKey,
  validatePrivateKey
}; 