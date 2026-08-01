import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Menu, X, ArrowRight, LayoutDashboard, Briefcase, Sparkles, BarChart3, User, GitCompare, ChevronDown, Map, MessageSquare } from 'lucide-react';

export const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const menuRef = useRef(null);
  const aiRef = useRef(null);

  useEffect(() => {
    const handleEscape = (e) => { if (e.key === 'Escape') { setMenuOpen(false); setAiOpen(false); } };
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
      if (aiRef.current && !aiRef.current.contains(e.target)) setAiOpen(false);
    };
    document.addEventListener('keydown', handleEscape);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  useEffect(() => { setMenuOpen(false); setAiOpen(false); }, [location.pathname]);

  const handleLogout = () => { logout(); navigate('/'); setMenuOpen(false); };

  const isActive = (path) => location.pathname === path;

  const navLink = (path, label, Icon) => (
    <Link
      to={path}
      className={`flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-full transition-colors ${
        isActive(path)
          ? 'text-bark-800 bg-cream-100 font-medium'
          : 'text-bark-500 hover:text-bark-800 hover:bg-cream-100'
      }`}
    >
      {Icon && <Icon className="w-3.5 h-3.5" />}
      {label}
    </Link>
  );

  if (user) {
    return (
      <nav className="fixed top-0 left-0 right-0 z-50 bg-cream-100/80 backdrop-blur-xl border-b border-cream-200/60">
        <div className="max-w-6xl mx-auto flex items-center justify-between px-6 h-14">
          <Link to="/dashboard" className="flex items-center gap-2.5 group">
            <div className="w-7 h-7 bg-bark-800 rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform">
              <span className="text-cream-100 font-semibold text-xs">R</span>
            </div>
            <span className="font-sans font-semibold text-bark-800 text-base tracking-tight">ResumeAI</span>
          </Link>

          <div className="hidden md:flex items-center gap-1">
            {navLink('/dashboard', 'Dashboard', LayoutDashboard)}
            {navLink('/jobs', 'Jobs', Briefcase)}
            {navLink('/compare', 'Compare', GitCompare)}
            {navLink('/analytics', 'Analytics', BarChart3)}

            <div className="relative" ref={aiRef}>
              <button
                onClick={() => setAiOpen(!aiOpen)}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-full transition-colors ${
                  ['/career-advisor', '/roadmap', '/mock-interview'].includes(location.pathname)
                    ? 'text-bark-800 bg-cream-100 font-medium'
                    : 'text-bark-500 hover:text-bark-800 hover:bg-cream-100'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                AI Tools
                <ChevronDown className={`w-3 h-3 transition-transform ${aiOpen ? 'rotate-180' : ''}`} />
              </button>
              {aiOpen && (
                <div className="absolute top-full right-0 mt-2 w-52 bg-white rounded-2xl shadow-soft-lg border border-cream-200/60 p-2 animate-fade-in-down">
                  <Link to="/career-advisor" className="flex items-center gap-2.5 px-3 py-2.5 text-sm text-bark-600 hover:text-bark-800 hover:bg-cream-50 rounded-xl transition-colors">
                    <MessageSquare className="w-4 h-4" /> Career Advisor
                  </Link>
                  <Link to="/roadmap" className="flex items-center gap-2.5 px-3 py-2.5 text-sm text-bark-600 hover:text-bark-800 hover:bg-cream-50 rounded-xl transition-colors">
                    <Map className="w-4 h-4" /> Learning Roadmap
                  </Link>
                  <Link to="/mock-interview" className="flex items-center gap-2.5 px-3 py-2.5 text-sm text-bark-600 hover:text-bark-800 hover:bg-cream-50 rounded-xl transition-colors">
                    <Briefcase className="w-4 h-4" /> Mock Interview
                  </Link>
                </div>
              )}
            </div>
          </div>

          <div className="hidden md:flex items-center gap-3">
            <Link to="/profile" className={`flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-full transition-colors ${
              isActive('/profile') ? 'text-bark-800 bg-cream-100 font-medium' : 'text-bark-500 hover:text-bark-800 hover:bg-cream-100'
            }`}>
              <User className="w-3.5 h-3.5" />
              {user.name}
            </Link>
            <button onClick={handleLogout} className="text-sm text-bark-400 hover:text-bark-800 transition-colors">
              Sign out
            </button>
          </div>

          <button onClick={() => setMenuOpen(!menuOpen)} className="md:hidden p-1.5 rounded-full hover:bg-cream-100 transition-colors" aria-label={menuOpen ? 'Close menu' : 'Open menu'}>
            <div className="relative w-5 h-5">
              <Menu className={`absolute inset-0 w-5 h-5 text-bark-800 transition-all duration-300 ${menuOpen ? 'opacity-0 rotate-90 scale-75' : 'opacity-100 rotate-0 scale-100'}`} />
              <X className={`absolute inset-0 w-5 h-5 text-bark-800 transition-all duration-300 ${menuOpen ? 'opacity-100 rotate-0 scale-100' : 'opacity-0 -rotate-90 scale-75'}`} />
            </div>
          </button>
        </div>

        {menuOpen && (
          <div className="md:hidden border-t border-cream-200/60 bg-white animate-fade-in-down">
            <div className="px-4 py-3 space-y-1">
              {navLink('/dashboard', 'Dashboard', LayoutDashboard)}
              {navLink('/jobs', 'Jobs', Briefcase)}
              {navLink('/compare', 'Compare', GitCompare)}
              {navLink('/analytics', 'Analytics', BarChart3)}
              <div className="h-px bg-cream-200 my-2" />
              <Link to="/career-advisor" className="flex items-center gap-2 px-3 py-2.5 text-sm text-bark-600 hover:text-bark-800 hover:bg-cream-50 rounded-xl transition-colors">
                <MessageSquare className="w-4 h-4" /> Career Advisor
              </Link>
              <Link to="/roadmap" className="flex items-center gap-2 px-3 py-2.5 text-sm text-bark-600 hover:text-bark-800 hover:bg-cream-50 rounded-xl transition-colors">
                <Map className="w-4 h-4" /> Learning Roadmap
              </Link>
              <Link to="/mock-interview" className="flex items-center gap-2 px-3 py-2.5 text-sm text-bark-600 hover:text-bark-800 hover:bg-cream-50 rounded-xl transition-colors">
                <Briefcase className="w-4 h-4" /> Mock Interview
              </Link>
              <div className="h-px bg-cream-200 my-2" />
              {navLink('/profile', 'Profile', User)}
              <button onClick={handleLogout} className="w-full text-left px-3 py-2.5 text-sm text-bark-400 hover:text-bark-800 hover:bg-cream-50 rounded-xl transition-colors">
                Sign out
              </button>
            </div>
          </div>
        )}
      </nav>
    );
  }

  return (
    <div className="fixed top-5 left-0 right-0 z-50 flex justify-center px-4" ref={menuRef}>
      <div className="relative flex items-center bg-white/90 backdrop-blur-xl rounded-full px-5 py-2.5 shadow-soft border border-cream-300/40">
        <Link to="/" className="flex items-center gap-2.5 mr-6">
          <div className="w-7 h-7 bg-bark-800 rounded-lg flex items-center justify-center">
            <span className="text-cream-100 font-semibold text-xs">R</span>
          </div>
          <span className="font-sans font-semibold text-bark-800 text-base tracking-tight">ResumeAI</span>
        </Link>

        <div className="hidden md:flex items-center gap-1">
          <a href="#features" className="px-3 py-1.5 text-sm text-bark-500 hover:text-bark-800 transition-colors rounded-full hover:bg-cream-100">Features</a>
          <a href="#about" className="px-3 py-1.5 text-sm text-bark-500 hover:text-bark-800 transition-colors rounded-full hover:bg-cream-100">About</a>
        </div>

        <div className="ml-4 hidden md:block">
          <Link to="/auth" className="inline-flex items-center gap-1.5 bg-bark-800 text-cream-100 text-sm font-medium px-4 py-2 rounded-full hover:bg-bark-900 transition-all hover:shadow-soft-md active:scale-[0.98]">
            Get Started <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <button onClick={() => setMenuOpen(!menuOpen)} className="ml-3 md:hidden p-1.5 rounded-full hover:bg-cream-100 transition-colors" aria-label={menuOpen ? 'Close menu' : 'Open menu'}>
          <div className="relative w-5 h-5">
            <Menu className={`absolute inset-0 w-5 h-5 text-bark-800 transition-all duration-300 ${menuOpen ? 'opacity-0 rotate-90 scale-75' : 'opacity-100 rotate-0 scale-100'}`} />
            <X className={`absolute inset-0 w-5 h-5 text-bark-800 transition-all duration-300 ${menuOpen ? 'opacity-100 rotate-0 scale-100' : 'opacity-0 -rotate-90 scale-75'}`} />
          </div>
        </button>
      </div>

      {menuOpen && (
        <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-[calc(100%-2rem)] max-w-sm bg-white rounded-2xl shadow-soft-lg border border-cream-300/40 p-4 animate-fade-in-down md:hidden">
          <div className="flex flex-col gap-1">
            <a href="#features" onClick={() => setMenuOpen(false)} className="px-4 py-2.5 text-sm text-bark-500 hover:text-bark-800 hover:bg-cream-50 rounded-xl transition-colors">Features</a>
            <a href="#about" onClick={() => setMenuOpen(false)} className="px-4 py-2.5 text-sm text-bark-500 hover:text-bark-800 hover:bg-cream-50 rounded-xl transition-colors">About</a>
            <div className="my-2 h-px bg-cream-200" />
            <Link to="/auth" onClick={() => setMenuOpen(false)} className="px-4 py-2.5 text-sm font-medium text-bark-800 bg-cream-100 hover:bg-cream-200 rounded-xl transition-colors flex items-center gap-2">
              Get Started <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};
