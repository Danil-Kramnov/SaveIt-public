import { PlaidApi, Configuration, PlaidEnvironments } from 'plaid';
import dotenv from 'dotenv';

dotenv.config();

const configuration = new Configuration({
  basePath: PlaidEnvironments.sandbox,
  baseOptions: {
    headers: {
      'PLAID-CLIENT-ID': process.env.PLAID_CLIENT_ID,
      'PLAID-SECRET': process.env.PLAID_SECRET,
    },
  },
});

const plaidClient = new PlaidApi(configuration);

async function testPlaidConnection() {
  try {
    console.log('Testing Plaid connection...');
    console.log('Client ID:', process.env.PLAID_CLIENT_ID ? '✓ Set' : '✗ Missing');
    console.log('Secret:', process.env.PLAID_SECRET ? '✓ Set' : '✗ Missing');
    
    const request = {
      user: { client_user_id: 'test-user-123' },
      client_name: 'SaveIt',
      products: ['transactions'],
      country_codes: ['IE', 'GB'],
      language: 'en',
    };

    const response = await plaidClient.linkTokenCreate(request);
    console.log('✅ Plaid connection successful!');
    console.log('Link token created:', response.data.link_token.substring(0, 20) + '...');
    process.exit(0);
  } catch (error) {
    console.error('❌ Plaid connection failed:');
    console.error(error.response?.data || error.message);
    process.exit(1);
  }
}

testPlaidConnection();
