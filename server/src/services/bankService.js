import { Configuration, PlaidApi, PlaidEnvironments } from 'plaid';
import crypto from 'crypto';
import pool from '../config/database.js';

class BankService {
  constructor() {
    const configuration = new Configuration({
      basePath: PlaidEnvironments[process.env.PLAID_ENV || 'sandbox'],
      baseOptions: {
        headers: {
          'PLAID-CLIENT-ID': process.env.PLAID_CLIENT_ID,
          'PLAID-SECRET': process.env.PLAID_SECRET,
        },
      },
    });
    
    this.plaidClient = new PlaidApi(configuration);
  }

  // Generate link token for bank connection
  async createLinkToken(userId) {
    try {
      const request = {
        user: {
          client_user_id: userId.toString(),
        },
        client_name: 'SaveIt',
        products: ['transactions'],
        country_codes: ['IE', 'GB'],
        language: 'en',
        webhook: process.env.PLAID_WEBHOOK_URL,
      };

      const response = await this.plaidClient.linkTokenCreate(request);
      return response.data.link_token;
    } catch (error) {
      console.error('Error creating link token:', error);
      throw new Error('Failed to create bank connection token');
    }
  }

  // Exchange public token for access token
  async exchangePublicToken(publicToken, userId) {
    try {
      const response = await this.plaidClient.itemPublicTokenExchange({
        public_token: publicToken,
      });

      const accessToken = response.data.access_token;
      const itemId = response.data.item_id;

      // Get institution info
      const itemResponse = await this.plaidClient.itemGet({
        access_token: accessToken,
      });
      
      const institutionId = itemResponse.data.item.institution_id;
      
      const institutionResponse = await this.plaidClient.institutionsGetById({
        institution_id: institutionId,
        country_codes: ['IE', 'GB'],
      });
      
      const bankName = institutionResponse.data.institution.name;

      // Store encrypted access token in database
      await this.storeAccessToken(userId, accessToken, itemId, bankName, institutionId);
      
      return { accessToken, itemId, bankName };
    } catch (error) {
      console.error('Error exchanging public token:', error);
      throw new Error('Failed to connect bank account');
    }
  }

  // Get bank accounts for a user
  async getAccounts(accessToken) {
    try {
      const response = await this.plaidClient.accountsGet({
        access_token: accessToken,
      });

      return response.data.accounts.map(account => ({
        id: account.account_id,
        name: account.name,
        type: account.type,
        subtype: account.subtype,
        balance: account.balances.current,
        currency: account.balances.iso_currency_code || 'EUR',
      }));
    } catch (error) {
      console.error('Error fetching accounts:', error);
      throw new Error('Failed to fetch bank accounts');
    }
  }

  // Fetch transactions with auto-categorization
  async getTransactions(accessToken, startDate, endDate) {
    try {
      const request = {
        access_token: accessToken,
        start_date: startDate,
        end_date: endDate,
      };

      const response = await this.plaidClient.transactionsGet(request);
      let transactions = response.data.transactions;

      // Handle pagination if needed
      while (transactions.length < response.data.total_transactions) {
        const paginatedRequest = {
          ...request,
          offset: transactions.length,
        };
        const paginatedResponse = await this.plaidClient.transactionsGet(paginatedRequest);
        transactions = transactions.concat(paginatedResponse.data.transactions);
      }

      return transactions.map(transaction => ({
        id: transaction.transaction_id,
        accountId: transaction.account_id,
        amount: -transaction.amount, // Plaid uses positive for debits
        description: transaction.name,
        merchant: transaction.merchant_name,
        category: this.categorizeTransaction(transaction),
        date: transaction.date,
        pending: transaction.pending,
      }));
    } catch (error) {
      console.error('Error fetching transactions:', error);
      throw new Error('Failed to fetch transactions');
    }
  }

  // Smart categorization logic
categorizeTransaction(transaction) {
  const description = (transaction.name || '').toLowerCase();
  const merchantName = (transaction.merchant_name || '').toLowerCase();
  const plaidCategory = transaction.category || [];

  // Merchant-specific rules (highest priority)
  const merchantRules = {
    // Irish supermarkets
    'tesco': 'Food',
    'supervalu': 'Food',
    'dunnes stores': 'Food',
    'dunnes': 'Food',
    'spar': 'Food',
    'centra': 'Food',
    'aldi': 'Food',
    'lidl': 'Food',
    
    // Irish dining
    'mcdonald': 'Dining out',
    'kfc': 'Dining out',
    'supermac': 'Dining out',
    'burger king': 'Dining out',
    'starbucks': 'Dining out',
    'costa': 'Dining out',
    'insomnia': 'Dining out',
    'restaurant': 'Dining out',
    'cafe': 'Dining out',
    'coffee': 'Dining out',
    'pub': 'Dining out',
    
    // Irish transport
    'bus eireann': 'Transportation',
    'dublin bus': 'Transportation',
    'luas': 'Transportation',
    'dart': 'Transportation',
    'irish rail': 'Transportation',
    'uber': 'Transportation',
    'bolt': 'Transportation',
    'taxi': 'Transportation',
    'circle k': 'Transportation',
    'topaz': 'Transportation',
    'maxol': 'Transportation',
    'petrol': 'Transportation',
    
    // Irish utilities & subscriptions
    'eir': 'Utilities',
    'electric ireland': 'Utilities',
    'bord gais': 'Utilities',
    'vodafone': 'Subscriptions',
    'three': 'Subscriptions',
    'virgin media': 'Subscriptions',
    'sky': 'Subscriptions',
    'netflix': 'Subscriptions',
    'spotify': 'Subscriptions',
    'amazon prime': 'Subscriptions',
    
    // Irish retail & services
    'penneys': 'Clothes',
    'primark': 'Clothes',
    'zara': 'Clothes',
    'h&m': 'Clothes',
    'boots': 'Health/medical',
    'pharmacy': 'Health/medical',
    'gym': 'Personal',
    'rent': 'Rent',
    
    // Ukrainian merchants
    'атб': 'Food',              // ATB supermarket
    'сільпо': 'Food',           // Silpo
    'fozzy': 'Food',
    'novus': 'Food',
    'ашан': 'Food',             // Auchan
    'метро': 'Food',            // Metro Cash & Carry
    'rozetka': 'Household',     // Electronics/household
    'розетка': 'Household',
    'uklon': 'Transportation',  // Ukrainian ride sharing
    'glovo': 'Dining out',      // Food delivery
    'київстар': 'Utilities',    // Kyivstar mobile
    'vodafone ukraine': 'Utilities',
    'lifecell': 'Utilities',
  };

  // Check merchant-specific rules first
  for (const [merchant, category] of Object.entries(merchantRules)) {
    if (description.includes(merchant) || merchantName.includes(merchant)) {
      return category;
    }
  }

  // Fall back to Plaid category mapping
  const categoryStr = plaidCategory.join(' ').toLowerCase();
  
  // Map Plaid categories to SaveIt categories
  if (categoryStr.includes('food and drink') || categoryStr.includes('restaurants')) {
    if (categoryStr.includes('groceries')) return 'Food';
    return 'Dining out';
  }
  if (categoryStr.includes('transportation') || categoryStr.includes('taxi')) {
    return 'Transportation';
  }
  if (categoryStr.includes('travel') || categoryStr.includes('airlines') || categoryStr.includes('hotels')) {
    return 'Travel';
  }
  if (categoryStr.includes('shops') || categoryStr.includes('retail')) {
    if (categoryStr.includes('clothing')) return 'Clothes';
    if (categoryStr.includes('bookstores')) return 'Books';
    return 'Household';
  }
  if (categoryStr.includes('utilities') || categoryStr.includes('phone') || categoryStr.includes('internet')) {
    return 'Utilities';
  }
  if (categoryStr.includes('rent') || categoryStr.includes('mortgage')) {
    return 'Rent';
  }
  if (categoryStr.includes('healthcare') || categoryStr.includes('pharmacy')) {
    return 'Health/medical';
  }
  if (categoryStr.includes('subscription') || categoryStr.includes('streaming')) {
    return 'Subscriptions';
  }
  if (categoryStr.includes('transfer') && transaction.amount > 0) {
    return 'Income';
  }

  // Default to Personal if no match
  return 'Personal';
}

  // Store encrypted access token
  async storeAccessToken(userId, accessToken, itemId, bankName, institutionId) {
    const encryptedToken = this.encrypt(accessToken);
    
    await pool.query(
      `INSERT INTO user_bank_connections (user_id, access_token, item_id, bank_name, institution_id)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id, item_id) 
       DO UPDATE SET access_token = $2, bank_name = $4, last_sync = NOW()`,
      [userId, encryptedToken, itemId, bankName, institutionId]
    );
  }

  // Encryption utilities
  encrypt(text) {
    const algorithm = 'aes-256-cbc';
    const key = Buffer.from(process.env.ENCRYPTION_KEY, 'hex');
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(algorithm, key, iv);
    
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    return iv.toString('hex') + ':' + encrypted;
  }

  decrypt(encryptedData) {
    const algorithm = 'aes-256-cbc';
    const key = Buffer.from(process.env.ENCRYPTION_KEY, 'hex');
    const parts = encryptedData.split(':');
    const iv = Buffer.from(parts[0], 'hex');
    const encrypted = parts[1];
    
    const decipher = crypto.createDecipheriv(algorithm, key, iv);
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  }
}

export default new BankService();
