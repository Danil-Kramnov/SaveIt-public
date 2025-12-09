# SaveIt - Setup Guide

## Prerequisites
- Node.js v16+
- PostgreSQL 14+
- Git

## Installation

### 1. Clone Repository
\`\`\`bash
git clone https://github.com/YOUR_USERNAME/SaveIt.git
cd SaveIt
\`\`\`

### 2. Backend Setup
\`\`\`bash
cd server
npm install
cp .env.example .env
# Edit .env with your credentials
npm run migrate
npm run dev
\`\`\`

### 3. Frontend Setup
\`\`\`bash
cd client
npm install
cp .env.example .env
npm run dev
\`\`\`

### 4. Plaid Setup
1. Sign up at https://dashboard.plaid.com
2. Get your API keys
3. Add them to server/.env

## Testing
- Backend: http://localhost:3001/health
- Frontend: http://localhost:5173

## Default Login
- Email: demo@saveit.com
- Password: demo123 (create after implementing auth)
