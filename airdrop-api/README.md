# Independent Airdrop API Service

## Introduction
This is an independent airdrop token calculation API service that randomly generates airdrop token amounts within the range of **100,000-200,000** based on user Ethereum addresses.

## Features
- 🎲 Deterministic random number generation based on addresses
- 🔒 Ethereum address format validation  
- 📊 Airdrop record statistics
- 🚫 Anti-duplicate airdrop mechanism
- 🔄 Support for both GET and POST request methods

## Quick Start

### Install Dependencies
```bash
npm install
```

### Start Service
```bash
npm start
```
The service will start on port 3002.

### Run Tests
```bash
npm test
```

## API Endpoints

### 1. Calculate Airdrop Amount (GET Method)
```
GET /airdrop/:address
```

**Example:**
```bash
curl http://localhost:3002/airdrop/0x742D35Cc6634C0532925a3b8D8E43E4D3e9AE48b
```

**Response:**
```json
{
  "success": true,
  "data": {
    "address": "0x742D35Cc6634C0532925a3b8D8E43E4D3e9AE48b",
    "amount": 156789,
    "calculatedAt": "2024-01-15T10:30:00.000Z",
    "isFirstTime": true
  }
}
```

### 2. Calculate Airdrop Amount (POST Method)
```
POST /airdrop
```

**Request Body:**
```json
{
  "address": "0x742D35Cc6634C0532925a3b8D8E43E4D3e9AE48b"
}
```

### 3. Get All Records
```
GET /records
```

### 4. Get Statistics
```
GET /statistics
```

### 5. Reset Records (For Testing)
```
DELETE /reset
```

### 6. Health Check
```
GET /health
```

## Usage Examples

### JavaScript
```javascript
const axios = require('axios');

// Calculate airdrop
async function getAirdrop(address) {
  try {
    const response = await axios.get(`http://localhost:3002/airdrop/${address}`);
    console.log(`Address ${address} can receive ${response.data.data.amount} tokens`);
    return response.data.data;
  } catch (error) {
    console.error('Calculation failed:', error.response?.data?.error);
  }
}

getAirdrop('0x742D35Cc6634C0532925a3b8D8E43E4D3e9AE48b');
```

### Python
```python
import requests

def get_airdrop(address):
    try:
        response = requests.get(f'http://localhost:3002/airdrop/{address}')
        data = response.json()
        if data['success']:
            print(f"Address {address} can receive {data['data']['amount']} tokens")
            return data['data']
        else:
            print(f"Error: {data['error']}")
    except Exception as e:
        print(f"Request failed: {e}")

get_airdrop('0x742D35Cc6634C0532925a3b8D8E43E4D3e9AE48b')
```

## Algorithm Description
1. Use SHA256 to hash the address
2. Take the first 8 digits of the hash value as the seed
3. Generate a value within the range of 100,000-200,000 based on the seed
4. Ensure the same address always gets the same result

## Port Configuration
- Default port: 3002
- Can be modified through the `PORT` environment variable

## Notes
- Data is stored in memory and will be lost when the service restarts
- It is recommended to use a database for record storage in production environments
- Includes basic rate limiting and security protection 