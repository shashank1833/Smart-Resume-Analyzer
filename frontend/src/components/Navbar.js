import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Logo } from './Logo';
import { Button } from './ui/button';
import { LogOut, User } from 'lucide-react';

export const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="bg-gray-950 border-b border-gray-800 sticky top-0 z-50 backdrop-blur-xl bg-gray-950/95">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link to={user ? "/dashboard" : "/"} className="flex items-center space-x-3 group" data-testid="nav-logo">
            <Logo className="w-10 h-10 transform group-hover:scale-110 transition-transform duration-300" />
            <span className="text-2xl font-heading font-bold gradient-text">
              ResumeAI
            </span>
          </Link>

          <div className="flex items-center space-x-4">
            {user ? (
              <>
                <Link to="/dashboard" data-testid="nav-dashboard">
                  <Button variant="ghost" className="text-gray-300 hover:text-white hover:bg-gray-800">
                    Dashboard
                  </Button>
                </Link>
                <Link to="/jobs" data-testid="nav-jobs">
                  <Button variant="ghost" className="text-gray-300 hover:text-white hover:bg-gray-800">
                    Jobs
                  </Button>
                </Link>
                <div className="flex items-center space-x-2">
                  <div className="flex items-center space-x-2 px-3 py-2 rounded-lg bg-gray-800 border border-gray-700">
                    <User className="w-4 h-4 text-indigo-400" />
                    <span className="text-sm font-medium text-gray-300">{user.name}</span>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    onClick={handleLogout} 
                    data-testid="nav-logout"
                    className="text-gray-400 hover:text-red-500 hover:bg-gray-800"
                  >
                    <LogOut className="w-4 h-4" />
                  </Button>
                </div>
              </>
            ) : (
              <Link to="/auth" data-testid="nav-login">
                <Button className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white shadow-lg shadow-indigo-500/30">
                  Get Started
                </Button>
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};