import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { budgetAPI, transactionAPI } from '../services/api';
import { 
  LogOut, PlusCircle, TrendingUp, TrendingDown, 
  DollarSign, Calendar, Target, AlertTriangle, 
  RefreshCw, Trash2,
  Home, Zap, Wifi, ShoppingCart, Coffee, Car, 
  Heart, Package, Shirt, Plane, BookOpen, User, 
  Gift, CreditCard, PiggyBank, TrendingDown as Income
} from 'lucide-react';

const getCategoryIcon = (category) => {
  const iconProps = { size: 20, className: "text-blue-600" };
  
  const icons = {
    'Rent': <Home {...iconProps} />,
    'Utilities': <Zap {...iconProps} />,
    'Subscriptions': <Wifi {...iconProps} />,
    'Food': <ShoppingCart {...iconProps} />,
    'Dining out': <Coffee {...iconProps} />,
    'Transportation': <Car {...iconProps} />,
    'Health/medical': <Heart {...iconProps} />,
    'Household': <Package {...iconProps} />,
    'Clothes': <Shirt {...iconProps} />,
    'Travel': <Plane {...iconProps} />,
    'Books': <BookOpen {...iconProps} />,
    'Personal': <User {...iconProps} />,
    'Gifts': <Gift {...iconProps} />,
    'Debt repayments': <CreditCard {...iconProps} />,
    'Savings': <PiggyBank {...iconProps} />,
    'Income': <TrendingUp {...iconProps} />
  };
  
  return icons[category] || <Target {...iconProps} />;
};

const DashboardPage = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [budgets, setBudgets] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('dashboard');

  // New transaction form state
  const [newTransaction, setNewTransaction] = useState({
    amount: '',
    description: '',
    category: 'Food & Dining',
    type: 'expense',
    date: new Date().toISOString().split('T')[0]
  });

  const categories = [
   'Rent',
   'Utilities',
   'Subscriptions',
   'Food',
   'Dining out',
   'Transportation',
   'Health/medical',
   'Household',
   'Clothes',
   'Travel',
   'Books',
   'Personal',
   'Gifts',
   'Debt repayments',
   'Savings',
   'Income'
  ];
  // Fetch budgets and transactions on mount
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');

      const [budgetsResponse, transactionsResponse] = await Promise.all([
        budgetAPI.getAll(),
        transactionAPI.getAll({ limit: 50 })
      ]);

      setBudgets(budgetsResponse.data);
      setTransactions(transactionsResponse.data);
    } catch (err) {
      console.error('Error fetching data:', err);
      setError('Failed to load data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleAddTransaction = async (e) => {
    e.preventDefault();
    
    try {
      const amount = newTransaction.type === 'expense' 
        ? -Math.abs(parseFloat(newTransaction.amount))
        : Math.abs(parseFloat(newTransaction.amount));

      await transactionAPI.create({
        amount,
        description: newTransaction.description,
        category: newTransaction.category,
        date: newTransaction.date
      });

      // Reset form
      setNewTransaction({
        amount: '',
        description: '',
        category: 'Food & Dining',
        type: 'expense',
        date: new Date().toISOString().split('T')[0]
      });

      // Refresh data
      await fetchData();
      
      // Switch to dashboard tab to see the new transaction
      setActiveTab('dashboard');
    } catch (err) {
      console.error('Error adding transaction:', err);
      setError('Failed to add transaction');
    }
  };

  const handleDeleteTransaction = async (id) => {
    if (!window.confirm('Are you sure you want to delete this transaction?')) {
      return;
    }

    try {
      await transactionAPI.delete(id);
      await fetchData(); // Refresh data
    } catch (err) {
      console.error('Error deleting transaction:', err);
      setError('Failed to delete transaction');
    }
  };

  // Calculate totals
  const totalIncome = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  
  const totalExpenses = Math.abs(transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0));
  
  const balance = totalIncome - totalExpenses;

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IE', { 
      style: 'currency', 
      currency: 'EUR' 
    }).format(amount);
  };

  const getBudgetStatus = (budget) => {
    const percentage = budget.percentage;
    if (percentage >= 90) return 'danger';
    if (percentage >= 75) return 'warning';
    return 'good';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="animate-spin h-12 w-12 text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading your data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-xl font-bold text-gray-800">SaveIt Dashboard</h1>
            <p className="text-sm text-gray-600">
              Welcome back, {user?.firstName} {user?.lastName}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={fetchData}
              className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <RefreshCw size={18} />
              <span>Refresh</span>
            </button>

            <button
              onClick={() => navigate('/banks')}
              className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg"
            >
              <CreditCard size={18} />
              Banks
            </button>
            
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <LogOut size={18} />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="max-w-7xl mx-auto px-6 pt-6">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-2 text-red-800">
            <AlertTriangle size={20} />
            <span>{error}</span>
          </div>
        </div>
      )}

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

        {/* Navigation Tabs */}
        <div className="bg-white rounded-2xl shadow-xl mb-6">
          <div className="flex border-b border-gray-200">
            {['dashboard', 'transactions', 'add'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-6 py-4 font-medium capitalize transition-colors ${
                  activeTab === tab 
                    ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50' 
                    : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                {tab === 'add' ? 'Add Transaction' : tab}
              </button>
            ))}
          </div>
        </div>

        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Budget Overview */}
            <div className="bg-white rounded-2xl shadow-xl p-6">
              <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <Target size={20} />
                Budget Overview
              </h2>
              {budgets.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No budgets yet. They were created with your account!</p>
              ) : (
                <div className="space-y-4">
                  {budgets.map((budget) => {
                    const status = getBudgetStatus(budget);
                    return (
                      <div key={budget.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                        {/* Category name as header */}
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            {getCategoryIcon(budget.category)}
                            <h3 className="font-bold text-gray-900 text-lg">{budget.category}</h3>
                          </div>
                          <span className={`text-xs font-semibold px-2 py-1 rounded ${
                            status === 'danger' ? 'bg-red-100 text-red-800' : 
                            status === 'warning' ? 'bg-yellow-100 text-yellow-800' : 
                            'bg-green-100 text-green-800'
                          }`}>
                            {status === 'danger' ? 'Over Budget' : 
                            status === 'warning' ? 'Close to Limit' : 
                            'On Track'}
                          </span>
                        </div>
                        
                        {/* Amount details */}
                        <div className="flex justify-between items-center mb-3">
                          <span className="text-sm text-gray-600">Spent</span>
                          <span className="text-sm font-semibold text-gray-900">
                            {formatCurrency(budget.spent)} of {formatCurrency(budget.amount)}
                          </span>
                        </div>

                        {/* Progress bar */}
                        <div className="w-full bg-gray-200 rounded-full h-2 mb-3">
                          <div 
                            className={`h-2 rounded-full transition-all ${
                              status === 'danger' ? 'bg-red-500' : 
                              status === 'warning' ? 'bg-yellow-500' : 'bg-green-500'
                            }`}
                            style={{ width: `${Math.min(budget.percentage || 0, 100)}%` }}
                          />
                        </div>
                        
                        {/* Stats row */}
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <div>
                            <p className="text-gray-500 text-xs">Used</p>
                            <p className="font-semibold text-gray-900">{(budget.percentage || 0).toFixed(1)}%</p>
                          </div>
                          <div className="text-right">
                            <p className="text-gray-500 text-xs">Remaining</p>
                            <p className="font-semibold text-green-600">{formatCurrency(budget.remaining)}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Recent Transactions */}
            <div className="bg-white rounded-2xl shadow-xl p-6">
              <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <Calendar size={20} />
                Recent Transactions
              </h2>
              {transactions.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No transactions yet. Add your first transaction!</p>
              ) : (
                <div className="space-y-3">
                  {transactions.slice(0, 10).map((transaction) => (
                    <div key={transaction.id} className="flex justify-between items-center p-3 border border-gray-100 rounded-lg hover:bg-gray-50">
                      <div className="flex-1">
                        <p className="font-medium text-gray-800">{transaction.description}</p>
                        <p className="text-sm text-gray-500">
                          {transaction.category} • {new Date(transaction.date).toLocaleDateString('en-IE')}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`font-bold ${transaction.amount > 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {formatCurrency(transaction.amount)}
                        </span>
                        {!transaction.automated && (
                          <button
                            onClick={() => handleDeleteTransaction(transaction.id)}
                            className="text-gray-400 hover:text-red-600 transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Transactions Tab */}
        {activeTab === 'transactions' && (
          <div className="bg-white rounded-2xl shadow-xl p-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4">All Transactions</h2>
            {transactions.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No transactions yet</p>
            ) : (
              <div className="space-y-2">
                {transactions.map((transaction) => (
                  <div key={transaction.id} className="flex justify-between items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50">
                    <div className="flex-1">
                      <p className="font-medium text-gray-800">{transaction.description}</p>
                      <p className="text-sm text-gray-500">
                        {transaction.category} • {new Date(transaction.date).toLocaleDateString('en-IE')}
                        {transaction.automated && ' • Auto-synced'}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`font-bold text-lg ${transaction.amount > 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {formatCurrency(transaction.amount)}
                      </span>
                      {!transaction.automated && (
                        <button
                          onClick={() => handleDeleteTransaction(transaction.id)}
                          className="text-gray-400 hover:text-red-600 transition-colors"
                        >
                          <Trash2 size={18} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Add Transaction Tab */}
        {activeTab === 'add' && (
          <div className="bg-white rounded-2xl shadow-xl p-6">
            <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
              <PlusCircle size={20} />
              Add New Transaction
            </h2>
            <form onSubmit={handleAddTransaction} className="max-w-md mx-auto space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Amount (€)</label>
                <input
                  type="number"
                  step="0.01"
                  value={newTransaction.amount}
                  onChange={(e) => setNewTransaction({...newTransaction, amount: e.target.value})}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  placeholder="0.00"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                <input
                  type="text"
                  value={newTransaction.description}
                  onChange={(e) => setNewTransaction({...newTransaction, description: e.target.value})}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  placeholder="What was this for?"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                <select
                  value={newTransaction.category}
                  onChange={(e) => setNewTransaction({...newTransaction, category: e.target.value})}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                >
                  {categories.filter(c => c !== 'Savings').map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Date</label>
                <input
                  type="date"
                  value={newTransaction.date}
                  onChange={(e) => setNewTransaction({...newTransaction, date: e.target.value})}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Type</label>
                <div className="flex gap-4">
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="radio"
                      value="expense"
                      checked={newTransaction.type === 'expense'}
                      onChange={(e) => setNewTransaction({...newTransaction, type: e.target.value})}
                      className="mr-2"
                    />
                    Expense
                  </label>
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="radio"
                      value="income"
                      checked={newTransaction.type === 'income'}
                      onChange={(e) => setNewTransaction({...newTransaction, type: e.target.value, category: 'Income'})}
                      className="mr-2"
                    />
                    Income
                  </label>
                </div>
              </div>
              
              <button
                type="submit"
                className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
              >
                <PlusCircle size={20} />
                Add Transaction
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default DashboardPage;
