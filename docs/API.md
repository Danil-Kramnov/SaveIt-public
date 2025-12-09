# SaveIt API Documentation

## Base URL
\`http://localhost:3001/api\`

## Authentication
All endpoints (except /auth/login and /auth/register) require JWT token:
\`\`\`
Authorization: Bearer <token>
\`\`\`

## Endpoints

### Authentication
- POST /auth/register - Register new user
- POST /auth/login - Login user
- GET /auth/me - Get current user

### Transactions
- GET /transactions - Get all transactions
- GET /transactions/:id - Get single transaction
- POST /transactions - Create manual transaction
- DELETE /transactions/:id - Delete transaction

### Budgets
- GET /budgets - Get all budgets
- POST /budgets - Create budget
- PUT /budgets/:id - Update budget
- DELETE /budgets/:id - Delete budget

### Banks
- POST /banks/link-token - Get Plaid link token
- POST /banks/connect - Connect bank account
- GET /banks - Get connected banks
- POST /banks/sync - Manual sync
- DELETE /banks/:id - Disconnect bank

### Statistics
- GET /statistics/monthly - Get monthly statistics
- GET /statistics/categories - Get spending by category
