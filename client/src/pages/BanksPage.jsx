import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PlaidLinkComponent from '../components/PlaidLink';
import axios from 'axios';
import { 
  LogOut, PlusCircle, RefreshCw, Trash2, 
  Wifi, CreditCard, AlertTriangle, Building2
} from 'lucide-react';

const BanksPage = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [banks, setBanks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [showPlaidLink, setShowPlaidLink] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

  useEffect(() => {
    fetchBanks();
  }, []);

  const fetchBanks = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('authToken');
      const response = await axios.get(`${API_URL}/banks`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setBanks(response.data);
    } catch (err) {
      console.error('Error fetching banks:', err);
      setError('Failed to load banks');
    } finally {
      setLoading(false);
    }
  };

  const handlePlaidSuccess = async (publicToken, metadata) => {
    try {
      const token = localStorage.getItem('authToken');
      const response = await axios.post(
        `${API_URL}/banks/connect`,
        { public_token: publicToken },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setSuccess(`${response.data.bank} connected successfully!`);
      setShowPlaidLink(false);
      await fetchBanks();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error('Error connecting bank:', err);
      setError('Failed to connect bank');
      setShowPlaidLink(false);
    }
  };

  const handlePlaidExit = () => {
    setShowPlaidLink(false);
  };

  const handleSync = async () => {
    try {
      setSyncing(true);
      setError('');
      const token = localStorage.getItem('authToken');
      const response = await axios.post(
        `${API_URL}/banks/sync`, {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSuccess(`Synced ${response.data.transactionsSynced} transactions!`);
      await fetchBanks();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error('Error syncing:', err);
      setError('Failed to sync banks');
    } finally {
      setSyncing(false);
    }
  };

  const handleDisconnect = async (bankId, bankName) => {
    if (!window.confirm(`Disconnect ${bankName}?`)) return;
    try {
      const token = localStorage.getItem('authToken');
      await axios.delete(`${API_URL}/banks/${bankId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSuccess(`${bankName} disconnected`);
      await fetchBanks();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error('Error disconnecting:', err);
      setError('Failed to disconnect bank');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IE', { 
      style: 'currency', currency: 'EUR' 
    }).format(amount);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IE', {
      day: 'numeric', month: 'short', year: 'numeric'
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-xl font-bold text-gray-800">Bank Connections</h1>
            <p className="text-sm text-gray-600">
              {user?.firstName} {user?.lastName}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/dashboard')}
              className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
            >
              Dashboard
            </button>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
            >
              <LogOut size={18} />
              Logout
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-6">
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-2 text-red-800">
            <AlertTriangle size={20} />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4 text-green-800">
            {success}
          </div>
        )}

        <div className="mb-6 flex gap-4">
          <button
            onClick={() => setShowPlaidLink(true)}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
          >
            <PlusCircle size={20} />
            Connect Bank
          </button>
          <button
            onClick={handleSync}
            disabled={syncing || banks.length === 0}
            className="flex items-center gap-2 px-6 py-3 bg-gray-600 text-white rounded-lg font-medium hover:bg-gray-700 disabled:opacity-50"
          >
            <RefreshCw size={20} className={syncing ? 'animate-spin' : ''} />
            {syncing ? 'Syncing...' : 'Sync All'}
          </button>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-6">Connected Banks</h2>
          
          {loading ? (
            <div className="text-center py-8">
              <RefreshCw className="animate-spin h-8 w-8 text-blue-600 mx-auto mb-2" />
              <p className="text-gray-600">Loading...</p>
            </div>
          ) : banks.length === 0 ? (
            <div className="text-center py-12">
              <Building2 className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-800 mb-2">No banks connected</h3>
              <p className="text-gray-600 mb-4">Connect AIB or Revolut to auto-import transactions</p>
              <button
                onClick={() => setShowPlaidLink(true)}
                className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
              >
                <PlusCircle size={20} />
                Connect Your First Bank
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {banks.map((bank) => (
                <div key={bank.id} className="border border-gray-200 rounded-xl p-6 hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-3 bg-blue-100 rounded-lg">
                        <CreditCard className="h-6 w-6 text-blue-600" />
                      </div>
                      <div>
                        <h3 className="font-bold text-lg text-gray-800">{bank.name}</h3>
                        <p className="text-sm text-gray-600">{bank.accountCount} account{bank.accountCount !== 1 ? 's' : ''}</p>
                      </div>
                    </div>
                    <span className="flex items-center gap-2 text-green-600 text-sm">
                      <Wifi size={16} />
                      Connected
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <div>
                      <p className="text-gray-600 text-sm">Balance</p>
                      <p className="font-bold text-lg">{formatCurrency(bank.totalBalance)}</p>
                    </div>
                    <div>
                      <p className="text-gray-600 text-sm">Last Synced</p>
                      <p className="font-medium text-gray-800">{formatDate(bank.lastSync)}</p>
                    </div>
                    <div>
                      <p className="text-gray-600 text-sm">Connected</p>
                      <p className="font-medium text-gray-800">{formatDate(bank.connectedAt)}</p>
                    </div>
                  </div>
                  
                  <div className="pt-4 border-t border-gray-200">
                    <button
                      onClick={() => handleDisconnect(bank.id, bank.name)}
                      className="flex items-center gap-2 px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg"
                    >
                      <Trash2 size={18} />
                      Disconnect
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {showPlaidLink && (
          <PlaidLinkComponent
            onSuccess={handlePlaidSuccess}
            onExit={handlePlaidExit}
          />
        )}
      </div>
    </div>
  );
};

export default BanksPage;
