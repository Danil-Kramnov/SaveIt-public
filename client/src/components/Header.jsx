import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogOut, Home, CreditCard, Target, Tags } from 'lucide-react';

const Header = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: Home },
    { path: '/banks', label: 'Banks', icon: CreditCard },
    { path: '/budgets', label: 'Budgets', icon: Target },
    { path: '/categories', label: 'Categories', icon: Tags },
  ];

  return (
    <div className="bg-white border-b border-gray-200 px-6 py-4">
      <div className="max-w-7xl mx-auto flex justify-between items-center">
        {/* Left side - Logo and Welcome */}
        <div>
          <h1 className="text-xl font-bold text-gray-800">SaveIt</h1>
          <p className="text-sm text-gray-600">
            Welcome, {user?.firstName}
          </p>
        </div>
        
        {/* Right side - Navigation + Logout */}
        <div className="flex items-center gap-2">
          {navItems.map(({ path, label, icon: Icon }) => (
            <button
              key={path}
              onClick={() => navigate(path)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                location.pathname === path
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
          
          <div className="w-px h-8 bg-gray-300 mx-2" />
          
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
  );
};

export default Header;
