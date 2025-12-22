import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogOut, PlusCircle, TrendingUp, TrendingDown, DollarSign, Calendar, Target, AlertTriangle, BarChart3, RefreshCw } from 'lucide-react';

const DashboardPage = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Sample data - later this will come from API
  const [transactions] = useState([
    { id: 1, date: '2024-12-09', amount: -35.50, description: 'Tesco Groceries', category: 'Food & Dining', type: 'expense' },
    { id: 2, date: '2024-12-08', amount: -120.00, description: 'Electric Ireland', category: 'Bills & Utilities', type: 'expense' },
    { id: 3, date: '2024-12-07', amount: 2500.00, description: 'Salary', category: 'Income', type: 'income' },
  ]);

  const [budgets] = useState([
    { id: 1, category: 'Food & Dining', limit: 400, spent: 275.80 },
    { id: 2, category: 'Transportation', limit: 150, spent: 45.00 },
    { id: 3, category: 'Entertainment', limit: 200, spent: 217.00 },
  ]);

  const totalIncome = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = Math.abs(transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0));
  const balance = totalIncome - totalExpenses;

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' }).format(amount);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header with user info and logout */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-xl font-bold text-gray-800">SaveIt Dashboard</h1>
            <p className="text-sm text-gray-600">
              Welcome back, {user?.firstName} {user?.lastName}
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </div>

      {/* Dashboard Content */}
      <div className="max-w-7xl mx-auto p-6">
        {/* Balance Overview */}
        <div className="bg-white rounded-2xl shadow-xl p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-green-50 p-4 rounded-xl border border-green-200">
              <div className="flex items-center gap-3">
                <TrendingUp className="text-green-600" size={24} />
                <div>
                  <p className="text-green-800 text-sm font-medium">Total Income</p>
                  <p className="text-green-900 text-xl font-bold">{formatCurrency(totalIncome)}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-red-50 p-4 rounded-xl border border-red-200">
              <div className="flex items-center gap-3">
                <TrendingDown className="text-red-600" size={24} />
                <div>
                  <p className="text-red-800 text-sm font-medium">Total Expenses</p>
                  <p className="text-red-900 text-xl font-bold">{formatCurrency(totalExpenses)}</p>
                </div>
              </div>
            </div>
            
            <div className={`p-4 rounded-xl border ${balance >= 0 ? 'bg-blue-50 border-blue-200' : 'bg-orange-50 border-orange-200'}`}>
              <div className="flex items-center gap-3">
                <DollarSign className={balance >= 0 ? 'text-blue-600' : 'text-orange-600'} size={24} />
                <div>
                  <p className={`text-sm font-medium ${balance >= 0 ? 'text-blue-800' : 'text-orange-800'}`}>Current Balance</p>
                  <p className={`text-xl font-bold ${balance >= 0 ? 'text-blue-900' : 'text-orange-900'}`}>{formatCurrency(balance)}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl shadow-xl p-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4">Budget Overview</h2>
            <div className="space-y-4">
              {budgets.map((budget) => {
                const percentage = (budget.spent / budget.limit) * 100;
                return (
                  <div key={budget.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-medium text-gray-800">{budget.category}</span>
                      <span className="text-sm text-gray-600">
                        {formatCurrency(budget.spent)} / {formatCurrency(budget.limit)}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className={`h-2 rounded-full transition-all ${
                          percentage >= 90 ? 'bg-red-500' : 
                          percentage >= 75 ? 'bg-yellow-500' : 'bg-green-500'
                        }`}
                        style={{ width: `${Math.min(percentage, 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-xl p-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4">Recent Transactions</h2>
            <div className="space-y-3">
              {transactions.map((transaction) => (
                <div key={transaction.id} className="flex justify-between items-center p-3 border border-gray-100 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-800">{transaction.description}</p>
                    <p className="text-sm text-gray-500">{transaction.category}</p>
                  </div>
                  <span className={`font-bold ${transaction.amount > 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {formatCurrency(transaction.amount)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
