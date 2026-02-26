import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { useTheme } from '../context/ThemeContext';
import {
  ArrowLeft, Shield, Activity, FileText, Target, GitBranch, LogIn,
  Search, ChevronLeft, ChevronRight, Clock, Filter, BarChart3,
  TrendingUp, Eye, Loader2, RefreshCw, Calendar, Download, Sparkles
} from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const EVENT_TYPE_CONFIG = {
  resume_uploaded: {
    label: 'Resume Uploaded',
    icon: FileText,
    color: 'indigo',
    gradient: 'from-indigo-500 to-blue-600',
    bgLight: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    bgDark: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30'
  },
  resume_analyzed: {
    label: 'Resume Analyzed',
    icon: Eye,
    color: 'purple',
    gradient: 'from-purple-500 to-violet-600',
    bgLight: 'bg-purple-50 text-purple-700 border-purple-200',
    bgDark: 'bg-purple-500/10 text-purple-400 border-purple-500/30'
  },
  job_matched: {
    label: 'Job Matched',
    icon: Target,
    color: 'fuchsia',
    gradient: 'from-fuchsia-500 to-pink-600',
    bgLight: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200',
    bgDark: 'bg-fuchsia-500/10 text-fuchsia-400 border-fuchsia-500/30'
  },
  version_created: {
    label: 'Version Created',
    icon: GitBranch,
    color: 'green',
    gradient: 'from-green-500 to-emerald-600',
    bgLight: 'bg-green-50 text-green-700 border-green-200',
    bgDark: 'bg-green-500/10 text-green-400 border-green-500/30'
  },
  resume_compared: {
    label: 'Resume Compared',
    icon: BarChart3,
    color: 'amber',
    gradient: 'from-amber-500 to-orange-600',
    bgLight: 'bg-amber-50 text-amber-700 border-amber-200',
    bgDark: 'bg-amber-500/10 text-amber-400 border-amber-500/30'
  },
  user_login: {
    label: 'User Login',
    icon: LogIn,
    color: 'cyan',
    gradient: 'from-cyan-500 to-teal-600',
    bgLight: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    bgDark: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30'
  }
};

const getEventConfig = (eventType) => {
  return EVENT_TYPE_CONFIG[eventType] || {
    label: eventType?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) || 'Unknown',
    icon: Activity,
    color: 'gray',
    gradient: 'from-gray-500 to-gray-600',
    bgLight: 'bg-gray-50 text-gray-700 border-gray-200',
    bgDark: 'bg-gray-500/10 text-gray-400 border-gray-500/30'
  };
};

const formatTimestamp = (ts) => {
  if (!ts) return 'Unknown';
  const d = new Date(ts);
  return d.toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
};

const getRelativeTime = (ts) => {
  if (!ts) return '';
  const now = new Date();
  const d = new Date(ts);
  const diff = (now - d) / 1000;
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return formatTimestamp(ts);
};

const getEventDescription = (event) => {
  const meta = event.metadata || {};
  switch (event.event_type) {
    case 'resume_uploaded':
      return meta.filename ? `Uploaded "${meta.filename}"` : 'Uploaded a resume';
    case 'resume_analyzed':
      return meta.resume_id ? `Analyzed resume` : 'Analyzed a resume';
    case 'job_matched':
      return meta.job_title ? `Matched with "${meta.job_title}"` : 'Matched with a job';
    case 'version_created':
      return meta.version_number ? `Created version ${meta.version_number}` : 'Created a new version';
    case 'resume_compared':
      return 'Compared resume versions';
    case 'user_login':
      return 'Logged into the platform';
    default:
      return event.event_type?.replace(/_/g, ' ') || 'Unknown action';
  }
};

export const AuditPage = () => {
  const [summary, setSummary] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [filterType, setFilterType] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalEvents, setTotalEvents] = useState(0);
  const { isDark } = useTheme();
  const navigate = useNavigate();

  const fetchSummary = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/audit/summary`);
      setSummary(res.data);
    } catch (err) {
      console.error('Failed to fetch audit summary:', err);
    }
  }, []);

  const fetchEvents = useCallback(async (p = 1, type = 'all') => {
    setEventsLoading(true);
    try {
      const params = { page: p, limit: 20 };
      if (type !== 'all') params.event_type = type;
      const res = await axios.get(`${API}/audit/activity-log`, { params });
      setEvents(res.data.events || []);
      setTotalPages(res.data.total_pages || 1);
      setTotalEvents(res.data.total || 0);
    } catch (err) {
      console.error('Failed to fetch events:', err);
      toast.error('Failed to load activity log');
    } finally {
      setEventsLoading(false);
    }
  }, []);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      await Promise.all([fetchSummary(), fetchEvents(1, 'all')]);
      setLoading(false);
    };
    load();
  }, [fetchSummary, fetchEvents]);

  const handleFilterChange = (type) => {
    setFilterType(type);
    setPage(1);
    fetchEvents(1, type);
  };

  const handlePageChange = (newPage) => {
    setPage(newPage);
    fetchEvents(newPage, filterType);
  };

  const handleRefresh = () => {
    fetchSummary();
    fetchEvents(page, filterType);
    toast.success('Refreshed audit data');
  };

  const handleExportCSV = () => {
    if (!events.length) return;
    const headers = ['Timestamp', 'Event Type', 'Description', 'Details'];
    const rows = events.map(e => [
      formatTimestamp(e.timestamp),
      getEventConfig(e.event_type).label,
      getEventDescription(e),
      JSON.stringify(e.metadata || {})
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.map(c => `"${c}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Audit log exported');
  };

  const summaryCards = summary ? [
    {
      label: 'Total Activities',
      value: summary.total_events || 0,
      icon: Activity,
      gradient: 'from-indigo-500 to-blue-600',
      color: 'indigo'
    },
    {
      label: 'Resumes Uploaded',
      value: summary.summary?.resumes_uploaded || 0,
      icon: FileText,
      gradient: 'from-purple-500 to-violet-600',
      color: 'purple'
    },
    {
      label: 'Jobs Matched',
      value: summary.summary?.jobs_matched || 0,
      icon: Target,
      gradient: 'from-fuchsia-500 to-pink-600',
      color: 'fuchsia'
    },
    {
      label: 'Analyses Run',
      value: summary.summary?.resumes_analyzed || 0,
      icon: Eye,
      gradient: 'from-green-500 to-emerald-600',
      color: 'green'
    }
  ] : [];

  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${isDark ? 'bg-black' : 'bg-gradient-to-br from-indigo-50 via-white to-purple-50'}`}>
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-indigo-500 mx-auto mb-4" />
          <p className={`text-lg ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Loading audit data...</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen py-12 px-4 sm:px-6 lg:px-8 transition-colors duration-500 ${
        isDark ? 'bg-black' : 'bg-gradient-to-br from-indigo-50 via-white to-purple-50'
      }`}
      data-testid="audit-page"
    >
      {/* Background Effects */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className={`absolute top-20 left-10 w-72 h-72 rounded-full blur-3xl ${isDark ? 'bg-indigo-500/10' : 'bg-indigo-400/20'}`}></div>
        <div className={`absolute top-40 right-20 w-96 h-96 rounded-full blur-3xl ${isDark ? 'bg-purple-500/10' : 'bg-purple-400/20'}`}></div>
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Header */}
        <div className="flex items-center justify-between mb-10">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              onClick={() => navigate('/dashboard')}
              className={isDark ? 'text-gray-400 hover:text-white hover:bg-gray-800' : 'text-gray-600 hover:bg-gray-100'}
              data-testid="back-btn"
            >
              <ArrowLeft className="w-5 h-5 mr-2" />
              Back
            </Button>
            <div>
              <div className={`inline-flex items-center space-x-2 px-3 py-1 rounded-full mb-2 ${isDark ? 'bg-indigo-500/10 border border-indigo-500/30' : 'bg-indigo-50 border border-indigo-200'}`}>
                <Shield className="w-3.5 h-3.5 text-indigo-500" />
                <span className={`text-xs font-medium ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`}>Audit Trail</span>
              </div>
              <h1 className={`text-4xl font-heading font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Activity <span className="gradient-text">Audit</span>
              </h1>
              <p className={`text-sm mt-1 ${isDark ? 'text-gray-500' : 'text-gray-600'}`}>
                Complete trail of all your actions on the platform
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={handleExportCSV}
              disabled={events.length === 0}
              className={isDark ? 'border-gray-700 text-gray-300 hover:bg-gray-800' : 'border-gray-300 hover:bg-gray-100'}
            >
              <Download className="w-4 h-4 mr-2" />
              Export CSV
            </Button>
            <Button
              variant="outline"
              onClick={handleRefresh}
              className={isDark ? 'border-gray-700 text-gray-300 hover:bg-gray-800' : 'border-gray-300 hover:bg-gray-100'}
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          {summaryCards.map((card, index) => (
            <div
              key={index}
              className="group relative"
              style={{ perspective: '1000px' }}
            >
              <div
                className={`relative p-5 rounded-2xl backdrop-blur-xl border transition-all duration-500 overflow-hidden ${
                  isDark
                    ? 'bg-black/60 border-gray-800 hover:border-' + card.color + '-500/50'
                    : 'bg-white/80 border-gray-200 hover:border-' + card.color + '-400 shadow-lg hover:shadow-xl'
                }`}
              >
                <div className={`absolute inset-0 bg-gradient-to-br ${card.gradient} opacity-0 group-hover:opacity-10 transition-opacity duration-500`}></div>
                <div className="relative z-10 flex items-center justify-between">
                  <div>
                    <p className={`text-xs font-medium mb-1 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>{card.label}</p>
                    <p className="text-3xl font-bold gradient-text">{card.value}</p>
                  </div>
                  <div className={`w-12 h-12 bg-gradient-to-br ${card.gradient} rounded-xl flex items-center justify-center shadow-lg`}>
                    <card.icon className="w-6 h-6 text-white" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Daily Activity Bar (simple visual) */}
        {summary?.daily_activity && summary.daily_activity.length > 0 && (
          <div className={`p-6 rounded-2xl backdrop-blur-xl border mb-10 ${isDark ? 'bg-black/60 border-gray-800' : 'bg-white/80 border-gray-200 shadow-lg'}`}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Activity Over Last 30 Days</h3>
                <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-600'}`}>Daily action count</p>
              </div>
            </div>
            <div className="flex items-end gap-1 h-24">
              {summary.daily_activity.map((day, i) => {
                const maxCount = Math.max(...summary.daily_activity.map(d => d.count), 1);
                const height = Math.max((day.count / maxCount) * 100, 4);
                return (
                  <div
                    key={i}
                    className="flex-1 group relative"
                    title={`${day.date}: ${day.count} activities`}
                  >
                    <div
                      className="w-full bg-gradient-to-t from-indigo-500 to-purple-500 rounded-t-sm transition-all duration-300 hover:from-indigo-400 hover:to-purple-400 cursor-pointer"
                      style={{ height: `${height}%`, minHeight: '3px' }}
                    ></div>
                    <div className="absolute -top-8 left-1/2 -translate-x-1/2 hidden group-hover:block z-20">
                      <div className={`px-2 py-1 rounded text-xs whitespace-nowrap ${isDark ? 'bg-gray-800 text-gray-300' : 'bg-gray-900 text-white'}`}>
                        {day.date}: {day.count}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Activity Log Section */}
        <div className={`rounded-2xl backdrop-blur-xl border ${isDark ? 'bg-black/60 border-gray-800' : 'bg-white/80 border-gray-200 shadow-lg'}`}>
          {/* Log Header */}
          <div className="p-6 border-b border-gray-200 dark:border-gray-800">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-fuchsia-600 rounded-xl flex items-center justify-center">
                  <Clock className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Activity Log</h3>
                  <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-600'}`}>
                    {totalEvents} total events · Page {page} of {totalPages}
                  </p>
                </div>
              </div>
              {/* Filter Pills */}
              <div className="flex flex-wrap gap-2">
                {['all', 'resume_uploaded', 'resume_analyzed', 'job_matched', 'version_created', 'user_login'].map((type) => {
                  const config = type === 'all'
                    ? { label: 'All', bgLight: 'bg-gray-100 text-gray-700 border-gray-300', bgDark: 'bg-gray-800 text-gray-300 border-gray-700' }
                    : getEventConfig(type);
                  const isActive = filterType === type;
                  return (
                    <button
                      key={type}
                      onClick={() => handleFilterChange(type)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all duration-200 ${
                        isActive
                          ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white border-transparent shadow-lg shadow-indigo-500/30'
                          : isDark
                            ? config.bgDark + ' hover:bg-gray-700'
                            : config.bgLight + ' hover:bg-gray-200'
                      }`}
                      data-testid={`filter-${type}`}
                    >
                      {config.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Events List */}
          <div className="divide-y divide-gray-100 dark:divide-gray-800">
            {eventsLoading ? (
              <div className="py-16 text-center">
                <Loader2 className="w-8 h-8 animate-spin text-indigo-500 mx-auto mb-3" />
                <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-600'}`}>Loading events...</p>
              </div>
            ) : events.length === 0 ? (
              <div className="py-16 text-center">
                <div className={`w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}>
                  <Activity className={`w-8 h-8 ${isDark ? 'text-gray-600' : 'text-gray-400'}`} />
                </div>
                <p className={`text-lg font-medium mb-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>No activities found</p>
                <p className={`text-sm ${isDark ? 'text-gray-600' : 'text-gray-500'}`}>
                  {filterType !== 'all'
                    ? 'Try changing the filter to see more results'
                    : 'Start using the platform to generate activity logs'}
                </p>
              </div>
            ) : (
              events.map((event, index) => {
                const config = getEventConfig(event.event_type);
                const Icon = config.icon;
                return (
                  <div
                    key={event.id || index}
                    className={`flex items-start gap-4 p-5 transition-all duration-200 hover:${isDark ? 'bg-gray-900/50' : 'bg-indigo-50/30'}`}
                    data-testid={`event-item-${index}`}
                  >
                    {/* Event Icon */}
                    <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${config.gradient} flex items-center justify-center flex-shrink-0 shadow-lg`}>
                      <Icon className="w-5 h-5 text-white" />
                    </div>

                    {/* Event Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${isDark ? config.bgDark : config.bgLight}`}>
                          {config.label}
                        </span>
                        <span className={`text-xs ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>
                          {getRelativeTime(event.timestamp)}
                        </span>
                      </div>
                      <p className={`text-sm font-medium mt-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        {getEventDescription(event)}
                      </p>
                      {event.metadata && Object.keys(event.metadata).length > 0 && (
                        <div className={`mt-1.5 flex flex-wrap gap-1.5`}>
                          {Object.entries(event.metadata).slice(0, 3).map(([key, val]) => (
                            <span
                              key={key}
                              className={`inline-block px-2 py-0.5 rounded text-xs ${isDark ? 'bg-gray-800 text-gray-500' : 'bg-gray-100 text-gray-500'}`}
                            >
                              {key}: {typeof val === 'string' ? (val.length > 30 ? val.slice(0, 30) + '...' : val) : String(val)}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Timestamp */}
                    <div className="flex-shrink-0 text-right hidden sm:block">
                      <p className={`text-xs ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>
                        {formatTimestamp(event.timestamp)}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className={`flex items-center justify-between p-5 border-t ${isDark ? 'border-gray-800' : 'border-gray-200'}`}>
              <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-600'}`}>
                Showing page {page} of {totalPages} ({totalEvents} total)
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(page - 1)}
                  disabled={page <= 1}
                  className={isDark ? 'border-gray-700 text-gray-300 hover:bg-gray-800' : ''}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (page <= 3) {
                    pageNum = i + 1;
                  } else if (page >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = page - 2 + i;
                  }
                  return (
                    <Button
                      key={pageNum}
                      variant={pageNum === page ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => handlePageChange(pageNum)}
                      className={pageNum === page
                        ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white'
                        : isDark ? 'border-gray-700 text-gray-300 hover:bg-gray-800' : ''
                      }
                    >
                      {pageNum}
                    </Button>
                  );
                })}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(page + 1)}
                  disabled={page >= totalPages}
                  className={isDark ? 'border-gray-700 text-gray-300 hover:bg-gray-800' : ''}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
