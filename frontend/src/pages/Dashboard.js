import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '../components/ui/button';
import { Upload, FileText, TrendingUp, Target, Loader2, AlertTriangle, Trash2, BarChart3, GitBranch, Zap, GitCompare, CheckCircle2, ArrowRight } from 'lucide-react';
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
  const [totalMatches, setTotalMatches] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    fetchResumes();
  }, []);

  const fetchResumes = async () => {
    try {
      const response = await axios.get(`${API}/resumes`);
      setResumes(response.data);
      await fetchTotalMatches(response.data);
    } catch (error) {
      toast.error('Failed to fetch resumes');
    }
  };

  const fetchTotalMatches = async (resumesList) => {
    let total = 0;
    for (const resume of resumesList) {
      if (resume.analysis_data) {
        try {
          const response = await axios.get(`${API}/matches/${resume.id}`);
          total += response.data.length;
        } catch (error) {
          // Silently skip failed match fetches
        }
      }
    }
    setTotalMatches(total);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.name.endsWith('.pdf') && !file.name.endsWith('.docx')) {
      toast.error('Please upload a PDF or DOCX file');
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
    { label: 'Total Resumes', value: resumes.length, icon: FileText, color: 'indigo' },
    { label: 'Analyzed', value: resumes.filter(r => r.analysis_data).length, icon: TrendingUp, color: 'purple' },
    { label: 'Job Matches', value: totalMatches, icon: Target, color: 'fuchsia' }
  ];

  const quickActions = [
    { 
      title: 'Portfolio Analytics', 
      desc: 'Visualize your resume performance with charts and insights',
      icon: BarChart3, 
      onClick: () => navigate('/analytics')
    },
    { 
      title: 'Version Control', 
      desc: 'Track changes and compare different resume versions',
      icon: GitBranch, 
      onClick: () => resumes.length > 0 && navigate(`/versions/${resumes[0].id}`)
    },
    { 
      title: 'Bulk Job Matching', 
      desc: 'Match your resume against multiple jobs at once',
      icon: Zap, 
      onClick: () => navigate('/bulk-match')
    },
    { 
      title: 'Compare Resumes', 
      desc: comparisonMode ? 'Exit comparison mode' : 'Select and compare multiple resumes',
      icon: GitCompare, 
      onClick: toggleComparisonMode
    }
  ];

  return (
    <div className="min-h-screen bg-cream-100 pt-24 pb-12 px-4 sm:px-6 lg:px-8" data-testid="dashboard">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-10">
          <h1 className="text-3xl font-semibold text-bark-800 mb-1">Your Dashboard</h1>
          <p className="text-bark-400">Upload, analyze, and optimize your resumes with AI</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-3 gap-4 mb-10">
          {statsData.map((stat, index) => (
            <div
              key={index}
              className="bg-white rounded-2xl p-5 border border-cream-200/60 shadow-soft"
              data-testid={`stat-${stat.label.toLowerCase().replace(' ', '-')}`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-bark-400 mb-1">{stat.label}</p>
                  <p className="text-3xl font-semibold text-bark-800">{stat.value}</p>
                </div>
                <div className="w-12 h-12 bg-cream-100 rounded-xl flex items-center justify-center">
                  <stat.icon className="w-6 h-6 text-bark-600" />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Quick Actions Grid */}
        <div className="grid grid-cols-4 gap-4 mb-10">
          {quickActions.map((action, index) => (
            <div
              key={index}
              onClick={action.onClick}
              className="bg-white rounded-2xl p-4 border border-cream-200/60 shadow-soft hover:shadow-soft-md hover:-translate-y-0.5 transition-all cursor-pointer"
            >
              <div className="w-11 h-11 bg-cream-100 rounded-xl flex items-center justify-center mb-3">
                <action.icon className="w-5 h-5 text-bark-600" />
              </div>
              <h3 className="text-sm font-semibold text-bark-800 mb-1">{action.title}</h3>
              <p className="text-xs text-bark-400 leading-relaxed">{action.desc}</p>
              <div className="mt-3 opacity-0 group-hover:opacity-100 transition-opacity">
                <ArrowRight className="w-4 h-4 text-bark-400" />
              </div>
            </div>
          ))}
        </div>

        {/* Comparison Mode Banner */}
        {comparisonMode && (
          <div className="mb-8 p-5 bg-cream-50 rounded-2xl border border-cream-200/60 shadow-soft">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-bark-800 rounded-xl flex items-center justify-center">
                  <GitCompare className="w-6 h-6 text-cream-100" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-bark-800">Comparison Mode Active</h3>
                  <p className="text-sm text-bark-400">
                    {selectedResumes.length === 0 && 'Select 2-3 resumes to compare'}
                    {selectedResumes.length === 1 && 'Select 1-2 more resumes'}
                    {selectedResumes.length >= 2 && `${selectedResumes.length} resumes selected — Ready to compare!`}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Button
                  onClick={handleCompareResumes}
                  disabled={selectedResumes.length < 2}
                  className="bg-bark-800 hover:bg-bark-900 text-cream-100 rounded-xl shadow-soft hover:shadow-soft-md transition-all active:scale-[0.98]"
                >
                  <GitCompare className="w-4 h-4 mr-2" />
                  Compare {selectedResumes.length > 0 && `(${selectedResumes.length})`}
                </Button>
                <Button
                  variant="outline"
                  onClick={toggleComparisonMode}
                  className="rounded-xl border-cream-200 text-bark-600 hover:bg-cream-50"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Upload Section */}
        <div className="mb-8">
          <div className="bg-white rounded-3xl border border-cream-200/60 shadow-soft p-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 bg-cream-100 rounded-xl flex items-center justify-center">
                <Upload className="w-5 h-5 text-bark-600" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-bark-800">Upload Resume</h2>
                <p className="text-sm text-bark-400">Upload your resume in PDF or DOCX format for AI analysis</p>
              </div>
            </div>

            <div
              className="border-2 border-dashed border-cream-300 rounded-2xl p-14 text-center hover:border-bark-300 hover:bg-cream-50/50 transition-all"
              data-testid="upload-area"
            >
              <div className="w-16 h-16 bg-cream-100 rounded-full flex items-center justify-center mx-auto mb-5">
                <Upload className="w-8 h-8 text-bark-500" />
              </div>

              <p className="text-lg font-semibold text-bark-800 mb-1">
                Drop your PDF resume here
              </p>
              <p className="text-sm text-bark-400 mb-5">
                or click to browse your files (PDF, DOCX)
              </p>

              <input
                type="file"
                accept=".pdf,.docx"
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
                  className="bg-bark-800 hover:bg-bark-900 text-cream-100 rounded-xl shadow-soft hover:shadow-soft-md transition-all active:scale-[0.98]"
                >
                  <span className="px-6 py-2.5">
                    {uploading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {uploading ? 'Uploading...' : 'Select PDF/DOCX File'}
                  </span>
                </Button>
              </label>
            </div>
          </div>
        </div>

        {/* Resumes List */}
        <div className="bg-white rounded-3xl border border-cream-200/60 shadow-soft p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 bg-cream-100 rounded-xl flex items-center justify-center">
              <FileText className="w-5 h-5 text-bark-600" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-bark-800">Your Resumes</h2>
              <p className="text-sm text-bark-400">View and analyze your uploaded resumes</p>
            </div>
          </div>

          {resumes.length === 0 ? (
            <div className="text-center py-14" data-testid="no-resumes">
              <div className="w-20 h-20 bg-cream-100 rounded-full flex items-center justify-center mx-auto mb-5">
                <FileText className="w-10 h-10 text-bark-300" />
              </div>
              <p className="text-lg font-medium text-bark-600 mb-1">No resumes uploaded yet</p>
              <p className="text-sm text-bark-400">Upload your first resume to get started</p>
            </div>
          ) : (
            <div className="space-y-3">
              {resumes.map((resume) => (
                <div
                  key={resume.id}
                  className={`bg-white rounded-xl border p-4 transition-all ${
                    comparisonMode && selectedResumes.includes(resume.id)
                      ? 'border-green-400 bg-green-50/50'
                      : 'border-cream-200/60 hover:border-cream-400 hover:shadow-soft'
                  }`}
                  data-testid={`resume-item-${resume.id}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4 flex-1">
                      {comparisonMode && (
                        <div
                          className="cursor-pointer"
                          onClick={() => toggleResumeSelection(resume.id)}
                        >
                          <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${
                            selectedResumes.includes(resume.id)
                              ? 'bg-bark-800 border-bark-800'
                              : 'border-cream-300 hover:border-bark-400'
                          }`}>
                            {selectedResumes.includes(resume.id) && (
                              <CheckCircle2 className="w-4 h-4 text-cream-100" />
                            )}
                          </div>
                        </div>
                      )}

                      <div
                        className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                          resume.analysis_data ? 'bg-bark-800' : 'bg-cream-100'
                        }`}
                      >
                        <FileText className={`w-6 h-6 ${resume.analysis_data ? 'text-cream-100' : 'text-bark-400'}`} />
                      </div>

                      <div>
                        <p className="font-semibold text-bark-800">{resume.filename}</p>
                        <div className="flex items-center gap-3">
                          <p className="text-sm text-bark-400">
                            {new Date(resume.upload_date).toLocaleDateString()}
                          </p>
                          {resume.analysis_data && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-cream-100 text-bark-600">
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
                              className="rounded-xl border-cream-200 text-bark-600 hover:bg-cream-50"
                            >
                              View Analysis
                            </Button>
                            <Button
                              variant="outline"
                              onClick={() => navigate(`/versions/${resume.id}`)}
                              className="gap-1 rounded-xl border-cream-200 text-bark-600 hover:bg-cream-50"
                            >
                              <GitBranch className="w-4 h-4" />
                              Versions
                            </Button>
                            <Button
                              onClick={() => navigate(`/jobs?resume=${resume.id}`)}
                              data-testid={`find-jobs-btn-${resume.id}`}
                              className="bg-bark-800 hover:bg-bark-900 text-cream-100 rounded-xl shadow-soft hover:shadow-soft-md transition-all active:scale-[0.98]"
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
                            className="bg-bark-800 hover:bg-bark-900 text-cream-100 rounded-xl shadow-soft hover:shadow-soft-md transition-all active:scale-[0.98]"
                          >
                            {analyzing === resume.id && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {analyzing === resume.id ? 'Analyzing...' : 'Analyze Resume'}
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteResume(resume.id)}
                          className="text-red-500 hover:text-red-600 hover:bg-red-50"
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
        <AlertDialogContent className="bg-white rounded-3xl border border-cream-200/60">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-bark-800">
              <AlertTriangle className="w-5 h-5 text-yellow-500" />
              Resume Already Exists
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2 text-bark-400">
              <p>
                A resume with the filename <span className="font-semibold text-bark-800">"{duplicateDialog?.filename}"</span> already exists in your account.
              </p>
              <p>
                Would you like to replace the old resume with the new one, or keep both?
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleKeepBoth} className="rounded-xl border-cream-200 text-bark-600 hover:bg-cream-50">
              Cancel Upload
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleReplaceResume}
              className="bg-red-500 hover:bg-red-600 text-white rounded-xl"
            >
              Replace Old Resume
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
