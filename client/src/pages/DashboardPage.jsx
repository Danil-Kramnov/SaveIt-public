import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { budgetAPI, transactionAPI, categoryAPI } from '../services/api';
import { 
  LogOut, PlusCircle, TrendingUp, TrendingDown, 
  DollarSign, Calendar, Target, AlertTriangle, 
  RefreshCw, Trash2,
  Home, Zap, Wifi, ShoppingCart, Coffee, Car, 
  Heart, Package, Shirt, Plane, BookOpen, User, 
  Gift, CreditCard, PiggyBank, TrendingDown as Income
} from 'lucide-react';
import Header from '../components/Header';
import Analytics from '../components/Analytics';
import { formatCurrency } from '../utils/currency';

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
  const userCurrency = user?.currency || 'EUR';
  const navigate = useNavigate();

  const [notification, setNotification] = useState(null);
  const [budgets, setBudgets] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  // Search and filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterDateRange, setFilterDateRange] = useState('all');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  // New transaction form state
  const [newTransaction, setNewTransaction] = useState({
    amount: '',
    description: '',
    category: 'Food',
    type: 'expense',
    date: new Date().toISOString().split('T')[0]
  });

  const [categories, setCategories] = useState([]);

  // Fetch budgets and transactions
  useEffect(() => {
    fetchData();
    fetchCategories();
  }, []);

  // Pull to refresh functionality
  useEffect(() => {
    let startY = 0;
    let pulling = false;

    const handleTouchStart = (e) => {
      if (window.scrollY === 0) {
        startY = e.touches[0].pageY;
        pulling = true;
      }
    };

    const handleTouchMove = (e) => {
      if (!pulling) return;
      
      const currentY = e.touches[0].pageY;
      const pullDistance = currentY - startY;
      
      if (pullDistance > 100) {
        pulling = false;
        fetchData(); // Refresh data
      }
    };

    const handleTouchEnd = () => {
      pulling = false;
    };

    // Only on mobile
    if (window.innerWidth < 768) {
      document.addEventListener('touchstart', handleTouchStart);
      document.addEventListener('touchmove', handleTouchMove);
      document.addEventListener('touchend', handleTouchEnd);
    }

    return () => {
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleTouchEnd);
    };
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

  const fetchCategories = async () => {
    try {
      const response = await categoryAPI.getAll();
      setCategories(response.data.map(c => c.name));
    } catch (err) {
      console.error('Error fetching categories:', err);
    }
  };

  const handleAddTransaction = async (e) => {
    e.preventDefault();
    
    try {
      const amount = newTransaction.type === 'expense' 
        ? -Math.abs(parseFloat(newTransaction.amount))
        : Math.abs(parseFloat(newTransaction.amount));

      // Step 1: Create transaction
      await transactionAPI.create({
        amount,
        description: newTransaction.description,
        category: newTransaction.category,
        date: newTransaction.date
      });

      // Step 2: Refresh data
      await fetchData();

      // Step 3: Try to recalculate budgets (don't fail if this errors)
      try {
        await budgetAPI.recalculate();
      } catch (recalcError) {
        console.warn('Budget recalculation failed:', recalcError);
        // Continue anyway - transaction was added successfully
      }

      // Step 4: Reset form
      setNewTransaction({
        amount: '',
        description: '',
        category: 'Food', // ← Fixed category name
        type: 'expense',
        date: new Date().toISOString().split('T')[0]
      });

      // Step 5: Show success notification
      setNotification({
        type: 'success',
        message: 'Transaction added successfully!'
      });

      // Step 6: Switch to Overview tab
      setActiveTab('overview');

      // Step 7: Hide notification after 3 seconds
      setTimeout(() => setNotification(null), 3000);

    } catch (err) {
      console.error('Error adding transaction:', err);
      
      // Show error notification
      setNotification({
        type: 'error',
        message: err.response?.data?.error || 'Failed to add transaction. Please try again.'
      });
      
      setTimeout(() => setNotification(null), 3000);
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

  // Filter transactions
  const filteredTransactions = transactions.filter(transaction => {
    // Search filter
    if (searchTerm && !transaction.description.toLowerCase().includes(searchTerm.toLowerCase())) {
      return false;
    }
    
    // Category filter
    if (filterCategory !== 'all' && transaction.category !== filterCategory) {
      return false;
    }
    
    // Date range filter
    if (filterDateRange !== 'all') {
      const transDate = new Date(transaction.date);
      const today = new Date();
      
      if (filterDateRange === 'week') {
        const weekAgo = new Date(today);
        weekAgo.setDate(weekAgo.getDate() - 7);
        if (transDate < weekAgo) return false;
      }
      
      if (filterDateRange === 'month') {
        const monthAgo = new Date(today);
        monthAgo.setMonth(monthAgo.getMonth() - 1);
        if (transDate < monthAgo) return false;
      }
      
      if (filterDateRange === 'custom' && customStartDate && customEndDate) {
        const start = new Date(customStartDate);
        const end = new Date(customEndDate);
        if (transDate < start || transDate > end) return false;
      }
    }
    
    return true;
  });

  // Use imported formatCurrency with user's currency
  const formatAmount = (amount) => formatCurrency(amount, userCurrency);

  const getBudgetStatus = (budget) => {
    // If budget is 0 and there's spending, it's over budget
    if (budget.amount === 0 && budget.spent > 0) return 'danger';
    const percentage = budget.percentage;
    if (percentage > 100) return 'danger';
    if (percentage >= 75) return 'warning';
    return 'good';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="animate-spin h-12 w-12 text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400">Loading your data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      
      <Header />

      {/* Toast Notification */}
      {notification && (
        <div className="fixed top-20 right-6 z-50 animate-slide-in">
          <div className={`rounded-lg shadow-lg p-4 flex items-center gap-3 ${
            notification.type === 'success'
              ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700 text-green-800 dark:text-green-300'
              : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 text-red-800 dark:text-red-300'
          }`}>
            {notification.type === 'success' ? (
              <svg className="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            ) : (
              <svg className="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            )}
            <span className="font-medium">{notification.message}</span>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto p-6">
        {/* Balance Overview */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-xl border border-green-200 dark:border-green-700">
              <div className="flex items-center gap-3">
                <TrendingUp className="text-green-600" size={24} />
                <div>
                  <p className="text-green-800 dark:text-green-300 text-sm font-medium">Total Income</p>
                  <p className="text-green-900 dark:text-green-200 text-xl font-bold">{formatAmount(totalIncome)}</p>
                </div>
              </div>
            </div>

            <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-xl border border-red-200 dark:border-red-700">
              <div className="flex items-center gap-3">
                <TrendingDown className="text-red-600" size={24} />
                <div>
                  <p className="text-red-800 dark:text-red-300 text-sm font-medium">Total Expenses</p>
                  <p className="text-red-900 dark:text-red-200 text-xl font-bold">{formatAmount(totalExpenses)}</p>
                </div>
              </div>
            </div>

            <div className={`p-4 rounded-xl border ${balance >= 0 ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-700' : 'bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-700'}`}>
              <div className="flex items-center gap-3">
                <DollarSign className={balance >= 0 ? 'text-blue-600' : 'text-orange-600'} size={24} />
                <div>
                  <p className={`text-sm font-medium ${balance >= 0 ? 'text-blue-800 dark:text-blue-300' : 'text-orange-800 dark:text-orange-300'}`}>Current Balance</p>
                  <p className={`text-xl font-bold ${balance >= 0 ? 'text-blue-900 dark:text-blue-200' : 'text-orange-900 dark:text-orange-200'}`}>{formatAmount(balance)}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl mb-6">
          <div className="flex border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
            {['overview', 'history', 'add', 'charts'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-3 font-medium transition-colors ${
                  activeTab === tab
                    ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50 dark:bg-blue-900/20'
                    : 'text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-gray-100'
                }`}
              >
                {tab === 'overview' ? 'Overview' :
                tab === 'history' ? 'History' :
                tab === 'add' ? 'Add' :
                tab === 'charts' ? 'Charts' : tab}
              </button>
            ))}
          </div>
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Budget Overview */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
                  <Target size={20} />
                  Budget Overview
                </h2>
                {/* Refresh Button */}
                <button
                  onClick={async () => {
                    setRefreshing(true);
                    await fetchData();
                    setRefreshing(false);
                  }}
                  disabled={refreshing}
                  className="flex items-center gap-2 px-3 py-2 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors disabled:opacity-50"
                  title="Refresh budgets"
                >
                  <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
                  <span className="hidden sm:inline">Refresh</span>
                </button>
              </div>

              {budgets.length === 0 ? (
                <p className="text-gray-500 dark:text-gray-400 text-center py-8">No budgets yet. They were created with your account!</p>
              ) : (
                <div className="space-y-4">
                  {budgets.map((budget) => {
                    const status = getBudgetStatus(budget);
                    
                    // Handle zero budget case
                    let displayPercentage;
                    let progressWidth;
                    
                    if (budget.amount === 0) {
                      // Zero budget means no spending allowed
                      displayPercentage = budget.spent > 0 ? '∞' : '0.0';
                      progressWidth = budget.spent > 0 ? 100 : 0;
                    } else {
                      displayPercentage = (budget.percentage || 0).toFixed(1);
                      progressWidth = Math.min(budget.percentage || 0, 100);
                    }
                    
                    return (
                      <div key={budget.id} className="bg-gray-50 dark:bg-gray-700 rounded-xl shadow-md p-4">
                        <div className="flex items-center gap-3 mb-3 flex-shrink-0">
                          {getCategoryIcon(budget.category)}
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-gray-800 dark:text-gray-100">{budget.category}</h3>
                            <span className={`text-xs px-2 py-1 rounded-full ${
                              status === 'danger' ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300' :
                              status === 'warning' ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300' :
                              'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
                            }`}>
                              {status === 'danger' ? 'Over Budget' :
                              status === 'warning' ? 'Warning' : 'On Track'}
                            </span>
                          </div>
                        </div>

                        {/* Amount display */}
                        <div className="mb-2">
                          <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                            {formatAmount(budget.spent)} of {formatAmount(budget.amount)}
                          </span>
                        </div>

                        {/* Progress bar */}
                        <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2 mb-3">
                          <div
                            className={`h-2 rounded-full transition-all ${
                              status === 'danger' ? 'bg-red-500' :
                              status === 'warning' ? 'bg-yellow-500' : 'bg-green-500'
                            }`}
                            style={{ width: `${progressWidth}%` }}
                          />
                        </div>

                        {/* Stats row */}
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <div>
                            <p className="text-gray-500 dark:text-gray-400 text-xs">Used</p>
                            <p className="font-semibold text-gray-900 dark:text-gray-100">{displayPercentage}%</p>
                          </div>
                          <div className="text-right">
                            <p className="text-gray-500 dark:text-gray-400 text-xs">Remaining</p>
                            <p className={`font-semibold ${budget.remaining < 0 ? 'text-red-600' : 'text-green-600'}`}>
                              {formatAmount(budget.remaining)}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Recent Transactions */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6">
              <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-4 flex items-center gap-2">
                <Calendar size={20} />
                Recent Transactions
              </h2>
              {transactions.length === 0 ? (
                <p className="text-gray-500 dark:text-gray-400 text-center py-8">No transactions yet. Add your first transaction!</p>
              ) : (
                <div className="space-y-3">
                  {transactions.slice(0, 10).map((transaction) => (
                    <div key={transaction.id} className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">
                      <div className="flex justify-between items-start mb-2">
                        <p className="font-medium text-gray-800 dark:text-gray-100 flex-1 pr-2">{transaction.description}</p>
                        <div className='w-[18px] flex-shrink-0'>
                          {!transaction.automated && (
                            <button
                              onClick={() => handleDeleteTransaction(transaction.id)}
                              className="text-gray-400 dark:text-gray-500 hover:text-red-600 transition-colors"
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                        {transaction.category}
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                          {new Date(transaction.date).toLocaleDateString('en-IE')}
                          {transaction.automated && ' • Auto-synced'}
                        </span>
                        <span className={`font-semibold text-base ${transaction.amount > 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {formatAmount(transaction.amount)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}


        {/* History Tab */}
        {activeTab === 'history' && (
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6">
            <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-4">All Transactions</h2>

            {/* Filters */}
            <div className="mb-6 space-y-4">
              <input
                type="text"
                placeholder="Search transactions..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-4 py-3 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 rounded-lg"
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="px-4 py-3 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 rounded-lg"
                >
                  <option value="all">All Categories</option>
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>

                <select
                  value={filterDateRange}
                  onChange={(e) => setFilterDateRange(e.target.value)}
                  className="px-4 py-3 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 rounded-lg"
                >
                  <option value="all">All Time</option>
                  <option value="week">Last 7 Days</option>
                  <option value="month">Last 30 Days</option>
                  <option value="custom">Custom Range</option>
                </select>
              </div>

              {filterDateRange === 'custom' && (
                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="date"
                    value={customStartDate}
                    onChange={(e) => setCustomStartDate(e.target.value)}
                    className="px-4 py-3 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 rounded-lg"
                  />
                  <input
                    type="date"
                    value={customEndDate}
                    onChange={(e) => setCustomEndDate(e.target.value)}
                    className="px-4 py-3 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 rounded-lg"
                  />
                </div>
              )}
            </div>

            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              Showing {filteredTransactions.length} of {transactions.length} transactions
            </p>

            {filteredTransactions.length === 0 ? (
              <p className="text-gray-500 dark:text-gray-400 text-center py-8">No transactions found</p>
            ) : (
              <div className="space-y-2">
                {filteredTransactions.map((transaction) => (
                  <div key={transaction.id} className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">
                    <div className="flex justify-between items-start mb-2">
                      <p className="font-medium text-gray-800 dark:text-gray-100 flex-1 pr-2">{transaction.description}</p>
                      <div className='w-[18px] flex-shrink-0'>
                        {!transaction.automated && (
                          <button
                            onClick={() => handleDeleteTransaction(transaction.id)}
                            className="text-gray-400 dark:text-gray-500 hover:text-red-600 transition-colors"
                          >
                            <Trash2 size={18} />
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                      {transaction.category}
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500 dark:text-gray-400">
                        {new Date(transaction.date).toLocaleDateString('en-IE')}
                        {transaction.automated && ' • Auto-synced'}
                      </span>
                      <span className={`font-semibold text-base ${transaction.amount > 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {formatAmount(transaction.amount)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Add Transaction Tab */}
        {activeTab === 'add' && (
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6">
            <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-6 flex items-center gap-2">
              <PlusCircle size={20} />
              Add New Transaction
            </h2>
            <form onSubmit={handleAddTransaction} className="max-w-md mx-auto space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Amount (€)</label>
                <input
                  type="number"
                  inputMode="decimal"
                  pattern="[0-9]*"
                  step="0.01"
                  min="0.01"
                  max="999999999.99"
                  value={newTransaction.amount}
                  onChange={(e) => {
                    const value = e.target.value;
                    // Prevent values that exceed max length (9 digits + 2 decimals)
                    if (value === '' || (parseFloat(value) <= 999999999.99 && parseFloat(value) >= 0)) {
                      setNewTransaction({...newTransaction, amount: value});
                    }
                  }}
                  className="w-full px-4 py-3 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  style={{ fontSize: '16px' }}
                  placeholder="0.00"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Description</label>
                <input
                  type="text"
                  value={newTransaction.description}
                  onChange={(e) => setNewTransaction({...newTransaction, description: e.target.value})}
                  className="w-full px-4 py-3 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  placeholder="What was this for?"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Category</label>
                <select
                  value={newTransaction.category}
                  onChange={(e) => setNewTransaction({...newTransaction, category: e.target.value})}
                  className="w-full px-4 py-3 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                >
                  {categories.filter(c => c !== 'Savings').map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Date</label>
                <input
                  type="date"
                  value={newTransaction.date}
                  onChange={(e) => setNewTransaction({...newTransaction, date: e.target.value})}
                  className="w-full px-4 py-3 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Type</label>

                <div className="flex gap-3">
                  <label className={`flex-1 flex items-center justify-center px-4 py-3 border-2 rounded-lg cursor-pointer transition-all ${
                    newTransaction.type === 'expense'
                      ? 'border-red-500 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300'
                      : 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:border-red-300'
                  }`}>
                    <input
                      type="radio"
                      name="type"
                      value="expense"
                      checked={newTransaction.type === 'expense'}
                      onChange={(e) => setNewTransaction({...newTransaction, type: e.target.value})}
                      className="sr-only"
                    />
                    <span className="font-medium">💸 Expense</span>
                  </label>

                  <label className={`flex-1 flex items-center justify-center px-4 py-3 border-2 rounded-lg cursor-pointer transition-all ${
                    newTransaction.type === 'income'
                      ? 'border-green-500 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300'
                      : 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:border-green-300'
                  }`}>
                    <input
                      type="radio"
                      name="type"
                      value="income"
                      checked={newTransaction.type === 'income'}
                      onChange={(e) => setNewTransaction({...newTransaction, type: e.target.value})}
                      className="sr-only"
                    />
                    <span className="font-medium">💰 Income</span>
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

        {/* Analytics Tab */}
        {activeTab === 'charts' && (
          <Analytics transactions={transactions} budgets={budgets} />
        )}

      </div>
    </div>
  );
};

export default DashboardPage;
