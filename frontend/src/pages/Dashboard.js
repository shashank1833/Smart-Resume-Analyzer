import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { useTheme } from '../context/ThemeContext';
import { Upload, FileText, TrendingUp, Target, Loader2, AlertTriangle, Trash2, BarChart3, GitBranch, Zap, GitCompare, CheckCircle2, Sparkles, Rocket, Star, ArrowRight, Shield } from 'lucide-react';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../components/ui/alert-dialog';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Helper function to extract error message from API response
const getErrorMessage = (error, defaultMessage) => {
  const detail = error.response?.data?.detail;
  if (typeof detail === 'string') {
    return detail;
  }
  if (detail && typeof detail === 'object') {
    return detail.message || detail.error || defaultMessage;
  }
  return defaultMessage;
};

export const Dashboard = () => {
  const [resumes, setResumes] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(null);
  const [duplicateDialog, setDuplicateDialog] = useState(null);
  const [pendingFile, setPendingFile] = useState(null);
  const [selectedResumes, setSelectedResumes] = useState([]);
  const [comparisonMode, setComparisonMode] = useState(false);
  const [hoveredCard, setHoveredCard] = useState(null);
  const [hoveredAction, setHoveredAction] = useState(null);
  const { isDark } = useTheme();
  const navigate = useNavigate();

  useEffect(() => {
    fetchResumes();
  }, []);

  const fetchResumes = async () => {
    try {
      const response = await axios.get(`${API}/resumes`);
      setResumes(response.data);
    } catch (error) {
      toast.error('Failed to fetch resumes');
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.name.endsWith('.pdf')) {
      toast.error('Please upload a PDF file');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await axios.post(`${API}/resumes/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success('Resume uploaded successfully!');
      await fetchResumes();
      
      await handleAnalyze(response.data.id);
    } catch (error) {
      if (error.response?.status === 409) {
        const detail = error.response.data.detail;
        setPendingFile(file);
        setDuplicateDialog({
          filename: detail.filename,
          existingResumeId: detail.existing_resume_id
        });
      } else {
        toast.error(getErrorMessage(error, 'Failed to upload resume'));
      }
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleReplaceResume = async () => {
    if (!pendingFile || !duplicateDialog) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('file', pendingFile);

    try {
      const response = await axios.post(
        `${API}/resumes/replace/${duplicateDialog.existingResumeId}`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );
      
      toast.success('Resume replaced successfully!');
      setDuplicateDialog(null);
      setPendingFile(null);
      await fetchResumes();
      
      await handleAnalyze(response.data.id);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to replace resume'));
    } finally {
      setUploading(false);
    }
  };

  const handleKeepBoth = () => {
    setDuplicateDialog(null);
    setPendingFile(null);
    toast.info('Upload cancelled. Please rename your file to upload both resumes.');
  };

  const handleDeleteResume = async (resumeId) => {
    if (!window.confirm('Are you sure you want to delete this resume? This action cannot be undone.')) {
      return;
    }

    try {
      await axios.delete(`${API}/resumes/${resumeId}`);
      toast.success('Resume deleted successfully');
      await fetchResumes();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to delete resume'));
    }
  };

  const handleAnalyze = async (resumeId) => {
    setAnalyzing(resumeId);
    try {
      await axios.post(`${API}/resumes/${resumeId}/analyze`);
      toast.success('Resume analyzed successfully!');
      await fetchResumes();
      navigate(`/resume/${resumeId}`);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to analyze resume'));
    } finally {
      setAnalyzing(null);
    }
  };

  const toggleResumeSelection = (resumeId) => {
    setSelectedResumes(prev => {
      if (prev.includes(resumeId)) {
        return prev.filter(id => id !== resumeId);
      } else {
        if (prev.length >= 3) {
          toast.error('You can only compare up to 3 resumes at a time');
          return prev;
        }
        return [...prev, resumeId];
      }
    });
  };

  const handleCompareResumes = () => {
    if (selectedResumes.length < 2) {
      toast.error('Please select at least 2 resumes to compare');
      return;
    }
    navigate(`/compare?resumes=${selectedResumes.join(',')}`);
  };

  const toggleComparisonMode = () => {
    setComparisonMode(!comparisonMode);
    setSelectedResumes([]);
  };

  const statsData = [
    { 
      label: 'Total Resumes', 
      value: resumes.length, 
      icon: FileText, 
      color: 'indigo',
      gradient: 'from-indigo-500 to-blue-600'
    },
    { 
      label: 'Analyzed', 
      value: resumes.filter(r => r.analysis_data).length, 
      icon: TrendingUp, 
      color: 'purple',
      gradient: 'from-purple-500 to-violet-600'
    },
    { 
      label: 'Job Matches', 
      value: 0, 
      icon: Target, 
      color: 'fuchsia',
      gradient: 'from-fuchsia-500 to-pink-600'
    }
  ];

  const quickActions = [
    { 
      title: 'Portfolio Analytics', 
      desc: 'Visualize your resume performance with charts and insights',
      icon: BarChart3, 
      color: 'indigo',
      gradient: 'from-indigo-500 to-blue-600',
      onClick: () => navigate('/analytics')
    },
    { 
      title: 'Version Control', 
      desc: 'Track changes and compare different resume versions',
      icon: GitBranch, 
      color: 'purple',
      gradient: 'from-purple-500 to-violet-600',
      onClick: () => resumes.length > 0 && navigate(`/versions/${resumes[0].id}`)
    },
    { 
      title: 'Bulk Job Matching', 
      desc: 'Match your resume against multiple jobs at once',
      icon: Zap, 
      color: 'fuchsia',
      gradient: 'from-fuchsia-500 to-pink-600',
      onClick: () => navigate('/bulk-match')
    },
    { 
      title: 'Compare Resumes', 
      desc: comparisonMode ? 'Exit comparison mode' : 'Select and compare multiple resumes',
      icon: GitCompare, 
      color: 'green',
      gradient: 'from-green-500 to-emerald-600',
      onClick: toggleComparisonMode
    },
    { 
      title: 'Audit Trail', 
      desc: 'View complete activity log and audit history',
      icon: Shield, 
      color: 'cyan',
      gradient: 'from-cyan-500 to-teal-600',
      onClick: () => navigate('/audit')
    }
  ];

  return (
    <div 
      className={`min-h-screen py-12 px-4 sm:px-6 lg:px-8 transition-colors duration-500 ${
        isDark ? 'bg-black' : 'bg-gradient-to-br from-indigo-50 via-white to-purple-50'
      }`} 
      style={{ perspective: '2000px' }}
      data-testid="dashboard"
    >
      {/* Animated Background Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className={`absolute top-20 left-10 w-72 h-72 rounded-full blur-3xl animate-float ${
          isDark ? 'bg-indigo-500/10' : 'bg-indigo-400/20'
        }`}></div>
        <div className={`absolute top-40 right-20 w-96 h-96 rounded-full blur-3xl animate-pulse-slow ${
          isDark ? 'bg-purple-500/10' : 'bg-purple-400/20'
        }`} style={{ animationDelay: '1s' }}></div>
        <div className={`absolute bottom-20 left-1/3 w-64 h-64 rounded-full blur-3xl animate-bounce3d ${
          isDark ? 'bg-fuchsia-500/5' : 'bg-fuchsia-400/15'
        }`} style={{ animationDelay: '2s' }}></div>
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Header with 3D effect */}
        <div className="mb-12 text-center animate-slide-in-left">
          <div className={`inline-flex items-center space-x-2 px-4 py-2 rounded-full mb-6 ${
            isDark ? 'glass-effect' : 'bg-white/80 shadow-lg border border-gray-200'
          }`}>
            <Sparkles className="w-4 h-4 text-indigo-500 animate-pulse" />
            <span className={`text-sm font-medium ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`}>
              AI-Powered Resume Management
            </span>
            <Rocket className="w-4 h-4 text-purple-500 animate-bounce" />
          </div>
          
          <h1 className={`text-5xl md:text-6xl font-heading font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Your <span className="gradient-text animate-glow">Dashboard</span>
          </h1>
          <p className={`text-xl ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
            Upload, analyze, and optimize your resumes with AI
          </p>
        </div>

        {/* Stats Cards with 3D Transform */}
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          {statsData.map((stat, index) => (
            <div
              key={index}
              className="group relative"
              style={{ perspective: '1000px' }}
              onMouseEnter={() => setHoveredCard(`stat-${index}`)}
              onMouseLeave={() => setHoveredCard(null)}
              data-testid={`stat-${stat.label.toLowerCase().replace(' ', '-')}`}
            >
              <div
                className={`relative p-6 rounded-2xl backdrop-blur-xl border transition-all duration-500 overflow-hidden cursor-pointer ${
                  isDark 
                    ? 'bg-black/60 border-gray-800 hover:border-' + stat.color + '-500/50' 
                    : 'bg-white/80 border-gray-200 hover:border-' + stat.color + '-400 shadow-lg hover:shadow-xl'
                }`}
                style={{
                  transform: hoveredCard === `stat-${index}` 
                    ? 'translateZ(30px) rotateX(5deg) rotateY(-5deg) scale(1.02)' 
                    : 'translateZ(0)',
                  transformStyle: 'preserve-3d',
                  boxShadow: hoveredCard === `stat-${index}` 
                    ? `0 25px 50px -12px rgba(${stat.color === 'indigo' ? '99, 102, 241' : stat.color === 'purple' ? '168, 85, 247' : '217, 70, 239'}, 0.4)` 
                    : 'none'
                }}
              >
                {/* Animated gradient overlay */}
                <div className={`absolute inset-0 bg-gradient-to-br ${stat.gradient} opacity-0 group-hover:opacity-10 transition-opacity duration-500`}></div>
                
                {/* Floating particles */}
                <div className="absolute inset-0 overflow-hidden opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                  <div className={`absolute top-2 right-2 w-2 h-2 bg-${stat.color}-500 rounded-full animate-ping`}></div>
                  <div className={`absolute bottom-4 left-4 w-1.5 h-1.5 bg-${stat.color}-400 rounded-full animate-bounce`}></div>
                </div>

                <div className="relative z-10 flex items-center justify-between">
                  <div>
                    <p className={`text-sm font-medium mb-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      {stat.label}
                    </p>
                    <p className="text-5xl font-bold gradient-text animate-pulse-slow">{stat.value}</p>
                  </div>
                  <div 
                    className={`w-16 h-16 bg-gradient-to-br ${stat.gradient} rounded-2xl flex items-center justify-center shadow-lg group-hover:shadow-${stat.color}-500/50 transition-all duration-500`}
                    style={{
                      transform: hoveredCard === `stat-${index}` ? 'translateZ(20px) rotate(12deg) scale(1.1)' : 'translateZ(0)',
                    }}
                  >
                    <stat.icon className="w-8 h-8 text-white" />
                  </div>
                </div>

                {/* 3D bottom glow */}
                <div className={`absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r ${stat.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-500`}></div>
              </div>
            </div>
          ))}
        </div>

        {/* Quick Actions Grid with 3D Cards */}
        <div className="grid md:grid-cols-5 gap-6 mb-12">
          {quickActions.map((action, index) => (
            <div
              key={index}
              className="group relative"
              style={{ perspective: '1000px' }}
              onMouseEnter={() => setHoveredAction(index)}
              onMouseLeave={() => setHoveredAction(null)}
            >
              <div
                onClick={action.onClick}
                className={`relative p-6 rounded-2xl backdrop-blur-xl border transition-all duration-500 overflow-hidden cursor-pointer h-full ${
                  isDark 
                    ? 'bg-black/60 border-gray-800 hover:border-' + action.color + '-500/50' 
                    : 'bg-white/80 border-gray-200 hover:border-' + action.color + '-400 shadow-lg hover:shadow-xl'
                }`}
                style={{
                  transform: hoveredAction === index 
                    ? 'translateZ(40px) rotateX(8deg) rotateY(8deg) scale(1.05)' 
                    : 'translateZ(0)',
                  transformStyle: 'preserve-3d',
                  boxShadow: hoveredAction === index 
                    ? `0 30px 60px -15px rgba(${action.color === 'indigo' ? '99, 102, 241' : action.color === 'purple' ? '168, 85, 247' : action.color === 'fuchsia' ? '217, 70, 239' : action.color === 'cyan' ? '6, 182, 212' : '34, 197, 94'}, 0.5)` 
                    : 'none'
                }}
              >
                {/* Animated gradient background */}
                <div className={`absolute inset-0 bg-gradient-to-br ${action.gradient} opacity-0 group-hover:opacity-10 transition-opacity duration-500`}></div>
                
                {/* Icon with 3D transform */}
                <div 
                  className={`w-14 h-14 bg-gradient-to-br ${action.gradient} rounded-xl flex items-center justify-center mb-4 shadow-lg`}
                  style={{
                    transform: hoveredAction === index ? 'translateZ(30px) rotate(-8deg) scale(1.15)' : 'translateZ(0)',
                    transition: 'all 0.5s cubic-bezier(0.4, 0, 0.2, 1)'
                  }}
                >
                  <action.icon className="w-7 h-7 text-white" />
                </div>

                <h3 className={`text-lg font-bold mb-2 group-hover:gradient-text transition-all duration-300 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  {action.title}
                </h3>
                <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-600'}`}>
                  {action.desc}
                </p>

                {/* Arrow indicator */}
                <div className="absolute bottom-4 right-4 opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-x-2 group-hover:translate-x-0">
                  <ArrowRight className={`w-5 h-5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`} />
                </div>

                {/* Glowing border effect */}
                <div className={`absolute inset-0 rounded-2xl border-2 border-transparent group-hover:border-${action.color}-500/30 transition-all duration-500`}></div>
              </div>
            </div>
          ))}
        </div>

        {/* Comparison Mode Banner */}
        {comparisonMode && (
          <div 
            className={`mb-8 p-6 rounded-2xl backdrop-blur-xl border animate-slide-in-left ${
              isDark 
                ? 'bg-gradient-to-r from-green-500/10 to-emerald-500/10 border-green-500/30' 
                : 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-300'
            }`}
            style={{ 
              boxShadow: isDark ? '0 0 40px rgba(34, 197, 94, 0.2)' : '0 10px 40px rgba(34, 197, 94, 0.15)'
            }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center animate-pulse">
                  <GitCompare className="w-7 h-7 text-white" />
                </div>
                <div>
                  <h3 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Comparison Mode Active
                  </h3>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    {selectedResumes.length === 0 && 'Select 2-3 resumes to compare'}
                    {selectedResumes.length === 1 && 'Select 1-2 more resumes'}
                    {selectedResumes.length >= 2 && `${selectedResumes.length} resumes selected - Ready to compare!`}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Button
                  onClick={handleCompareResumes}
                  disabled={selectedResumes.length < 2}
                  className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 shadow-lg shadow-green-500/30"
                >
                  <GitCompare className="w-4 h-4 mr-2" />
                  Compare {selectedResumes.length > 0 && `(${selectedResumes.length})`}
                </Button>
                <Button
                  variant="outline"
                  onClick={toggleComparisonMode}
                  className={isDark ? 'border-gray-700 text-gray-300 hover:bg-gray-800' : 'border-gray-300 hover:bg-gray-100'}
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Upload Section with 3D effect */}
        <div 
          className="mb-8 group"
          style={{ perspective: '1000px' }}
        >
          <div
            className={`p-8 rounded-2xl backdrop-blur-xl border transition-all duration-500 ${
              isDark 
                ? 'bg-black/60 border-gray-800 hover:border-indigo-500/50' 
                : 'bg-white/80 border-gray-200 hover:border-indigo-400 shadow-lg hover:shadow-xl'
            }`}
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center">
                <Upload className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className={`text-2xl font-heading font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Upload Resume
                </h2>
                <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-600'}`}>
                  Upload your resume in PDF format for AI analysis
                </p>
              </div>
            </div>

            <div 
              className={`relative border-2 border-dashed rounded-2xl p-16 text-center transition-all duration-500 group-hover:scale-[1.01] ${
                isDark 
                  ? 'border-gray-700 hover:border-indigo-500/50 hover:bg-indigo-500/5' 
                  : 'border-gray-300 hover:border-indigo-400 hover:bg-indigo-50/50'
              }`}
              style={{
                boxShadow: 'inset 0 0 60px rgba(99, 102, 241, 0.05)'
              }}
              data-testid="upload-area"
            >
              {/* Animated upload icon */}
              <div className="relative inline-block mb-6">
                <div className={`absolute inset-0 w-20 h-20 rounded-full ${isDark ? 'bg-indigo-500/20' : 'bg-indigo-100'} animate-ping`}></div>
                <div className={`relative w-20 h-20 rounded-full ${isDark ? 'bg-indigo-500/30' : 'bg-indigo-100'} flex items-center justify-center`}>
                  <Upload className={`w-10 h-10 ${isDark ? 'text-indigo-400' : 'text-indigo-500'} animate-bounce`} />
                </div>
              </div>
              
              <p className={`text-xl font-bold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Drop your PDF resume here
              </p>
              <p className={`text-sm mb-6 ${isDark ? 'text-gray-500' : 'text-gray-600'}`}>
                or click to browse your files
              </p>
              
              <input
                type="file"
                accept=".pdf"
                onChange={handleFileUpload}
                className="hidden"
                id="resume-upload"
                disabled={uploading}
                data-testid="file-input"
              />
              <label htmlFor="resume-upload">
                <Button 
                  disabled={uploading} 
                  asChild 
                  data-testid="upload-btn" 
                  className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/50 hover:scale-105 transition-all duration-300"
                >
                  <span className="px-8 py-3">
                    {uploading && <Loader2 className="mr-2 h-5 w-5 animate-spin" />}
                    {uploading ? 'Uploading...' : 'Select PDF File'}
                  </span>
                </Button>
              </label>

              {/* Corner decorations */}
              <div className={`absolute top-4 left-4 w-8 h-8 border-t-2 border-l-2 rounded-tl-lg ${isDark ? 'border-indigo-500/30' : 'border-indigo-300'}`}></div>
              <div className={`absolute top-4 right-4 w-8 h-8 border-t-2 border-r-2 rounded-tr-lg ${isDark ? 'border-indigo-500/30' : 'border-indigo-300'}`}></div>
              <div className={`absolute bottom-4 left-4 w-8 h-8 border-b-2 border-l-2 rounded-bl-lg ${isDark ? 'border-indigo-500/30' : 'border-indigo-300'}`}></div>
              <div className={`absolute bottom-4 right-4 w-8 h-8 border-b-2 border-r-2 rounded-br-lg ${isDark ? 'border-indigo-500/30' : 'border-indigo-300'}`}></div>
            </div>
          </div>
        </div>

        {/* Resumes List with 3D Cards */}
        <div
          className={`p-8 rounded-2xl backdrop-blur-xl border transition-all duration-500 ${
            isDark 
              ? 'bg-black/60 border-gray-800' 
              : 'bg-white/80 border-gray-200 shadow-lg'
          }`}
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-fuchsia-600 rounded-xl flex items-center justify-center">
              <FileText className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className={`text-2xl font-heading font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Your Resumes
              </h2>
              <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-600'}`}>
                View and analyze your uploaded resumes
              </p>
            </div>
          </div>

          {resumes.length === 0 ? (
            <div className="text-center py-16" data-testid="no-resumes">
              <div className="relative inline-block mb-6">
                <div className={`w-24 h-24 rounded-full ${isDark ? 'bg-gray-800' : 'bg-gray-100'} flex items-center justify-center`}>
                  <FileText className={`w-12 h-12 ${isDark ? 'text-gray-600' : 'text-gray-400'}`} />
                </div>
              </div>
              <p className={`text-xl font-medium mb-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                No resumes uploaded yet
              </p>
              <p className={`text-sm ${isDark ? 'text-gray-600' : 'text-gray-500'}`}>
                Upload your first resume to get started
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {resumes.map((resume, index) => (
                <div
                  key={resume.id}
                  className={`group relative p-5 rounded-xl border transition-all duration-500 ${
                    comparisonMode && selectedResumes.includes(resume.id)
                      ? isDark 
                        ? 'border-green-500 bg-green-500/10' 
                        : 'border-green-400 bg-green-50'
                      : isDark 
                        ? 'border-gray-800 hover:border-indigo-500/50 hover:bg-gray-900/50' 
                        : 'border-gray-200 hover:border-indigo-300 hover:bg-indigo-50/50'
                  }`}
                  style={{
                    transform: 'translateZ(0)',
                    transition: 'all 0.3s ease'
                  }}
                  data-testid={`resume-item-${resume.id}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4 flex-1">
                      {comparisonMode && (
                        <div
                          className="cursor-pointer transform hover:scale-110 transition-transform"
                          onClick={() => toggleResumeSelection(resume.id)}
                        >
                          <div className={`w-7 h-7 rounded-lg border-2 flex items-center justify-center transition-all ${
                            selectedResumes.includes(resume.id)
                              ? 'bg-gradient-to-br from-green-500 to-emerald-600 border-green-500'
                              : isDark 
                                ? 'border-gray-600 hover:border-green-500' 
                                : 'border-gray-300 hover:border-green-400'
                          }`}>
                            {selectedResumes.includes(resume.id) && (
                              <CheckCircle2 className="w-5 h-5 text-white" />
                            )}
                          </div>
                        </div>
                      )}
                      
                      <div 
                        className={`w-14 h-14 rounded-xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 ${
                          resume.analysis_data 
                            ? 'bg-gradient-to-br from-indigo-500 to-purple-600' 
                            : isDark ? 'bg-gray-800' : 'bg-gray-200'
                        }`}
                      >
                        <FileText className={`w-7 h-7 ${resume.analysis_data ? 'text-white' : isDark ? 'text-gray-500' : 'text-gray-400'}`} />
                      </div>
                      
                      <div>
                        <p className={`font-bold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {resume.filename}
                        </p>
                        <div className="flex items-center gap-3">
                          <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-600'}`}>
                            {new Date(resume.upload_date).toLocaleDateString()}
                          </p>
                          {resume.analysis_data && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-gradient-to-r from-green-500/20 to-emerald-500/20 text-green-400 border border-green-500/30">
                              <CheckCircle2 className="w-3 h-3" />
                              Analyzed
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    {!comparisonMode && (
                      <div className="flex items-center space-x-2">
                        {resume.analysis_data ? (
                          <>
                            <Button
                              variant="outline"
                              onClick={() => navigate(`/resume/${resume.id}`)}
                              data-testid={`view-btn-${resume.id}`}
                              className={`${isDark ? 'border-gray-700 text-gray-300 hover:bg-gray-800' : 'border-gray-300 hover:bg-gray-100'}`}
                            >
                              View Analysis
                            </Button>
                            <Button
                              variant="outline"
                              onClick={() => navigate(`/versions/${resume.id}`)}
                              className={`gap-1 ${isDark ? 'border-gray-700 text-gray-300 hover:bg-gray-800' : 'border-gray-300 hover:bg-gray-100'}`}
                            >
                              <GitBranch className="w-4 h-4" />
                              Versions
                            </Button>
                            <Button
                              onClick={() => navigate(`/jobs?resume=${resume.id}`)}
                              data-testid={`find-jobs-btn-${resume.id}`}
                              className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 shadow-lg shadow-indigo-500/20"
                            >
                              <Target className="w-4 h-4 mr-2" />
                              Find Jobs
                            </Button>
                          </>
                        ) : (
                          <Button
                            onClick={() => handleAnalyze(resume.id)}
                            disabled={analyzing === resume.id}
                            data-testid={`analyze-btn-${resume.id}`}
                            className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 shadow-lg shadow-indigo-500/20"
                          >
                            {analyzing === resume.id && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {analyzing === resume.id ? 'Analyzing...' : 'Analyze Resume'}
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteResume(resume.id)}
                          className="text-red-500 hover:text-red-400 hover:bg-red-500/10"
                          data-testid={`delete-btn-${resume.id}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Duplicate Resume Dialog */}
      <AlertDialog open={!!duplicateDialog} onOpenChange={() => setDuplicateDialog(null)}>
        <AlertDialogContent className={isDark ? 'bg-gray-900 border-gray-800' : ''}>
          <AlertDialogHeader>
            <AlertDialogTitle className={`flex items-center gap-2 ${isDark ? 'text-white' : ''}`}>
              <AlertTriangle className="w-5 h-5 text-yellow-500" />
              Resume Already Exists
            </AlertDialogTitle>
            <AlertDialogDescription className={`space-y-2 ${isDark ? 'text-gray-400' : ''}`}>
              <p>
                A resume with the filename <span className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>"{duplicateDialog?.filename}"</span> already exists in your account.
              </p>
              <p>
                Would you like to replace the old resume with the new one, or keep both?
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleKeepBoth} className={isDark ? 'border-gray-700 text-gray-300 hover:bg-gray-800' : ''}>
              Cancel Upload
            </AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleReplaceResume}
              className="bg-red-500 hover:bg-red-600 text-white"
            >
              Replace Old Resume
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
