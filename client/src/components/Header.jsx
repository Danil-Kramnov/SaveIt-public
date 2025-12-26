import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogOut, Home, CreditCard, Target, Tags } from 'lucide-react';
import { Menu, X } from 'lucide-react';
import { useState } from 'react';

const Header = () => {
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleNavClick = (path) => {
    // Haptic feedback on mobile
    if (window.navigator.vibrate) {
      window.navigator.vibrate(10);
    }
    navigate(path);
  };

  // Use in button onClick
  <button onClick={() => handleNavClick(path)}></button>

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: Home },
    { path: '/banks', label: 'Banks', icon: CreditCard },
    { path: '/budgets', label: 'Budgets', icon: Target },
    { path: '/categories', label: 'Categories', icon: Tags },
  ];

  return (
    <div className="bg-white border-b border-gray-200 px-4 py-3 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto">
        {/* Mobile: Hamburger Menu */}
        <div className="md:hidden flex justify-between items-center">
          <div>
            <h1 className="text-lg font-bold text-gray-800">SaveIt</h1>
            <p className="text-xs text-gray-600">Hi, {user?.firstName}</p>
          </div>
          
          <button
            onClick={() => setShowMobileMenu(!showMobileMenu)}
            className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg"
          >
            {showMobileMenu ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile Menu Dropdown */}
        {showMobileMenu && (
          <div className="md:hidden mt-3 pb-3 space-y-1">
            {navItems.map(({ path, label, icon: Icon }) => (
              <button
                key={path}
                onClick={() => {
                  navigate(path);
                  setShowMobileMenu(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  location.pathname === path
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Icon size={20} />
                {label}
              </button>
            ))}
            
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-3 text-red-600 hover:bg-red-50 rounded-lg"
            >
              <LogOut size={20} />
              Logout
            </button>
          </div>
        )}
        
        {/* Desktop: Horizontal Menu */}
        <div className="hidden md:flex justify-between items-center">
          <div>
            <h1 className="text-xl font-bold text-gray-800">SaveIt</h1>
            <p className="text-sm text-gray-600">Welcome, {user?.firstName}</p>
          </div>
          
          <div className="flex items-center gap-2">
            <nav className="flex items-center gap-2">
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
            </nav>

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
    </div>
  );
};

export default Header;
