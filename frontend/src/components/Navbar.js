import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Logo } from './Logo';
import { Button } from './ui/button';
import { Switch } from './ui/switch';
import { LogOut, User, Settings, Moon, Sun } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';

export const Navbar = () => {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className={`border-b sticky top-0 z-50 backdrop-blur-xl transition-colors duration-300 ${
      isDark 
        ? 'bg-black/95 border-gray-900' 
        : 'bg-white/95 border-gray-200'
    }`}>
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
                  <Button variant="ghost" className={`${
                    isDark 
                      ? 'text-gray-500 hover:text-white hover:bg-gray-900' 
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`}>
                    Dashboard
                  </Button>
                </Link>
                <Link to="/jobs" data-testid="nav-jobs">
                  <Button variant="ghost" className={`${
                    isDark 
                      ? 'text-gray-500 hover:text-white hover:bg-gray-900' 
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`}>
                    Jobs
                  </Button>
                </Link>
                
                {/* Settings Dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button 
                      variant="ghost" 
                      size="icon"
                      className={`${
                        isDark 
                          ? 'text-gray-400 hover:text-white hover:bg-gray-800' 
                          : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                      }`}
                      data-testid="settings-dropdown-trigger"
                    >
                      <Settings className="w-5 h-5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent 
                    align="end" 
                    className={`w-56 ${
                      isDark 
                        ? 'bg-gray-900 border-gray-800' 
                        : 'bg-white border-gray-200'
                    }`}
                  >
                    <DropdownMenuLabel className={isDark ? 'text-gray-300' : 'text-gray-700'}>
                      Settings
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator className={isDark ? 'bg-gray-800' : 'bg-gray-200'} />
                    
                    {/* Theme Toggle */}
                    <div className={`flex items-center justify-between px-2 py-2 rounded-md ${
                      isDark ? 'hover:bg-gray-800' : 'hover:bg-gray-100'
                    }`}>
                      <div className="flex items-center gap-2">
                        {isDark ? (
                          <Moon className="w-4 h-4 text-indigo-400" />
                        ) : (
                          <Sun className="w-4 h-4 text-amber-500" />
                        )}
                        <span className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                          Dark Mode
                        </span>
                      </div>
                      <Switch
                        checked={isDark}
                        onCheckedChange={toggleTheme}
                        data-testid="theme-toggle-switch"
                      />
                    </div>
                    
                    <DropdownMenuSeparator className={isDark ? 'bg-gray-800' : 'bg-gray-200'} />
                    
                    <DropdownMenuItem 
                      onClick={() => navigate('/analytics')}
                      className={`cursor-pointer ${
                        isDark ? 'text-gray-300 hover:bg-gray-800' : 'text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      Analytics
                    </DropdownMenuItem>
                    <DropdownMenuItem 
                      onClick={() => navigate('/versions')}
                      className={`cursor-pointer ${
                        isDark ? 'text-gray-300 hover:bg-gray-800' : 'text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      Version History
                    </DropdownMenuItem>
                    <DropdownMenuItem 
                      onClick={() => navigate('/audit')}
                      className={`cursor-pointer ${
                        isDark ? 'text-gray-300 hover:bg-gray-800' : 'text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      Audit Trail
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                <div className="flex items-center space-x-2">
                  <div className={`flex items-center space-x-2 px-3 py-2 rounded-lg border ${
                    isDark 
                      ? 'bg-black border-gray-800' 
                      : 'bg-gray-50 border-gray-200'
                  }`}>
                    <User className="w-4 h-4 text-indigo-400" />
                    <span className={`text-sm font-medium ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      {user.name}
                    </span>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    onClick={handleLogout} 
                    data-testid="nav-logout"
                    className={`${
                      isDark 
                        ? 'text-gray-400 hover:text-red-500 hover:bg-gray-800' 
                        : 'text-gray-500 hover:text-red-500 hover:bg-red-50'
                    }`}
                  >
                    <LogOut className="w-4 h-4" />
                  </Button>
                </div>
              </>
            ) : (
              <>
                {/* Theme Toggle for non-logged in users */}
                <Button 
                  variant="ghost" 
                  size="icon"
                  onClick={toggleTheme}
                  className={`${
                    isDark 
                      ? 'text-gray-400 hover:text-white hover:bg-gray-800' 
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                  data-testid="theme-toggle-btn"
                >
                  {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                </Button>
                
                <Link to="/auth" data-testid="nav-login">
                  <Button className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white shadow-lg shadow-indigo-500/30">
                    Get Started
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};
