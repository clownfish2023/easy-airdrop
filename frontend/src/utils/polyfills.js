/**
 * Browser compatibility polyfills
 * Fix various browser compatibility issues
 */

// crypto.randomUUID polyfill for older browsers
export const initCryptoPolyfills = () => {
  if (!window.crypto) {
    window.crypto = {};
  }
  
  if (!window.crypto.randomUUID) {
    window.crypto.randomUUID = function() {
      return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
      });
    };
  }
  
  // Also add polyfill for global crypto object (for certain libraries)
  if (typeof global !== 'undefined' && global.crypto && !global.crypto.randomUUID) {
    global.crypto.randomUUID = window.crypto.randomUUID;
  }
};

// Web3-related polyfills
export const initWeb3Polyfills = () => {
  // Ensure Buffer is available in browser environment
  if (typeof window !== 'undefined' && !window.Buffer) {
    // If Buffer polyfill is needed, can add it here
    // window.Buffer = require('buffer').Buffer;
  }
  
  // Ensure process object exists
  if (typeof window !== 'undefined' && !window.process) {
    window.process = { env: {} };
  }
};

// Initialize all polyfills
export const initPolyfills = () => {
  initCryptoPolyfills();
  initWeb3Polyfills();
  
  console.log('🔧 Polyfills initialized successfully');
}; 