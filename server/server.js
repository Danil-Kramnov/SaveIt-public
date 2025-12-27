import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';
import authRoutes from './src/routes/auth.js';
import transactionRoutes from './src/routes/transactions.js';
import budgetRoutes from './src/routes/budgets.js';
import bankRoutes from './src/routes/banks.js';
import categoryRoutes from './src/routes/categories.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
app.set('trust proxy', 1);

// CORS configuration
const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, Postman, etc.)
    if (!origin) return callback(null, true);
    
    // Production: only allow configured frontend URL
    if (process.env.NODE_ENV === 'production') {
      const allowedOrigins = [
        process.env.CLIENT_URL,
        'https://saveit-frontend-production.up.railway.app'
      ].filter(Boolean); // Remove undefined values

      console.log('🔍 Request origin:', origin);
      console.log('✅ Allowed origins:', allowedOrigins);
      
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      
      console.log('❌ CORS blocked origin:', origin);
      return callback(new Error('Not allowed by CORS'));
    }
    
    // Development: allow localhost and local network IPs
    const localhostPattern = /^http:\/\/localhost:\d+$/;
    const localIP10Pattern = /^http:\/\/10\.\d+\.\d+\.\d+:\d+$/;
    const localIP192Pattern = /^http:\/\/192\.168\.\d+\.\d+:\d+$/;
    
    if (localhostPattern.test(origin) || 
        localIP10Pattern.test(origin) || 
        localIP192Pattern.test(origin)) {
      return callback(null, true);
    }
    
    console.log('❌ CORS blocked origin:', origin);
    callback(new Error('Not allowed by CORS'));
  },
  credentials: true
};

// Security middleware
app.use(helmet());
app.use(cors(corsOptions));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});
app.use('/api/', limiter);

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV 
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/budgets', budgetRoutes);
app.use('/api/banks', bankRoutes);
app.use('/api/categories', categoryRoutes);

// Error handling
app.use((err, req, res, next) => {
  console.error('Error:', err.stack);
  res.status(err.status || 500).json({
    error: {
      message: process.env.NODE_ENV === 'production' 
        ? 'Internal Server Error' 
        : err.message,
      status: err.status || 500
    }
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ 
    error: 'Route not found',
    path: req.path 
  });
});

app.listen(PORT, () => {
  console.log(`🚀 SaveIt server running on http://localhost:${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🗄️  Database: ${process.env.DB_NAME}`);
  console.log(`🌐 CORS: ${process.env.NODE_ENV === 'production' ? 'Production mode' : 'Development mode (localhost + local network)'}`);
});

export default app;