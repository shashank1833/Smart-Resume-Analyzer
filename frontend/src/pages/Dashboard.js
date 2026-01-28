import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Upload, FileText, TrendingUp, Target, Loader2, AlertTriangle, Trash2, BarChart3, GitBranch, Zap, GitCompare, CheckCircle2 } from 'lucide-react';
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

export const Dashboard = () => {
  const [resumes, setResumes] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(null);
  const [duplicateDialog, setDuplicateDialog] = useState(null);
  const [pendingFile, setPendingFile] = useState(null);
  const [selectedResumes, setSelectedResumes] = useState([]);
  const [comparisonMode, setComparisonMode] = useState(false);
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
        // Duplicate file detected
        const detail = error.response.data.detail;
        setPendingFile(file);
        setDuplicateDialog({
          filename: detail.filename,
          existingResumeId: detail.existing_resume_id
        });
      } else {
        toast.error(error.response?.data?.detail || 'Failed to upload resume');
      }
    } finally {
      setUploading(false);
      e.target.value = ''; // Reset file input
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
      toast.error(error.response?.data?.detail || 'Failed to replace resume');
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
      toast.error(error.response?.data?.detail || 'Failed to delete resume');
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
      toast.error(error.response?.data?.detail || 'Failed to analyze resume');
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

  return (
    <div className="min-h-screen bg-black py-12 px-4 sm:px-6 lg:px-8" data-testid="dashboard">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-heading font-bold text-white mb-2">Dashboard</h1>
          <p className="text-gray-500">Upload your resume and get AI-powered insights</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="backdrop-blur-xl bg-black/60 border-gray-900 hover:border-indigo-500/50 hover:shadow-2xl hover:shadow-indigo-500/20 transition-all" data-testid="stat-resumes">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Total Resumes</p>
                  <p className="text-3xl font-bold gradient-text">{resumes.length}</p>
                </div>
                <FileText className="w-10 h-10 text-indigo-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="backdrop-blur-xl bg-black/60 border-gray-900 hover:border-purple-500/50 hover:shadow-2xl hover:shadow-purple-500/20 transition-all" data-testid="stat-analyzed">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Analyzed</p>
                  <p className="text-3xl font-bold gradient-text">
                    {resumes.filter(r => r.analysis_data).length}
                  </p>
                </div>
                <TrendingUp className="w-10 h-10 text-purple-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="backdrop-blur-xl bg-black/60 border-gray-900 hover:border-fuchsia-500/50 hover:shadow-2xl hover:shadow-fuchsia-500/20 transition-all" data-testid="stat-jobs">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Job Matches</p>
                  <p className="text-3xl font-bold gradient-text">0</p>
                </div>
                <Target className="w-10 h-10 text-fuchsia-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions - New Features */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <Card className="backdrop-blur-xl bg-black/60 border-gray-900 hover:border-indigo-500/50 hover:shadow-2xl hover:shadow-indigo-500/20 transition-all cursor-pointer group" onClick={() => navigate('/analytics')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg text-white group-hover:gradient-text transition-colors">
                <BarChart3 className="w-5 h-5 text-indigo-500" />
                Portfolio Analytics
              </CardTitle>
              <CardDescription className="text-gray-600">
                Visualize your resume performance with charts and insights
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="backdrop-blur-xl bg-black/60 border-gray-900 hover:border-purple-500/50 hover:shadow-2xl hover:shadow-purple-500/20 transition-all cursor-pointer group" onClick={() => resumes.length > 0 && navigate(`/versions/${resumes[0].id}`)}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg text-white group-hover:gradient-text transition-colors">
                <GitBranch className="w-5 h-5 text-purple-500" />
                Version Control
              </CardTitle>
              <CardDescription className="text-gray-600">
                Track changes and compare different resume versions
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="backdrop-blur-xl bg-black/60 border-gray-900 hover:border-fuchsia-500/50 hover:shadow-2xl hover:shadow-fuchsia-500/20 transition-all cursor-pointer group" onClick={() => navigate('/bulk-match')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg text-white group-hover:gradient-text transition-colors">
                <Zap className="w-5 h-5 text-fuchsia-500" />
                Bulk Job Matching
              </CardTitle>
              <CardDescription className="text-gray-600">
                Match your resume against multiple jobs at once
              </CardDescription>
            </CardHeader>
          </Card>

          <Card 
            className="backdrop-blur-xl bg-black/60 border-gray-900 hover:border-green-500/50 hover:shadow-2xl hover:shadow-green-500/20 transition-all cursor-pointer group" 
            onClick={toggleComparisonMode}
          >
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg text-white group-hover:gradient-text transition-colors">
                <GitCompare className="w-5 h-5 text-green-500" />
                Compare Resumes
              </CardTitle>
              <CardDescription className="text-gray-600">
                {comparisonMode ? 'Exit comparison mode' : 'Select and compare multiple resumes'}
              </CardDescription>
            </CardHeader>
          </Card>
        </div>

        {/* Comparison Mode Banner */}
        {comparisonMode && (
          <Card className="mb-8 backdrop-blur-xl bg-gradient-to-r from-green-500/10 to-emerald-500/10 border-green-500/30">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <GitCompare className="w-8 h-8 text-green-500" />
                  <div>
                    <h3 className="text-lg font-semibold text-white">Comparison Mode Active</h3>
                    <p className="text-sm text-gray-400">
                      {selectedResumes.length === 0 && 'Select 2-3 resumes to compare'}
                      {selectedResumes.length === 1 && 'Select 1-2 more resumes'}
                      {selectedResumes.length >= 2 && `${selectedResumes.length} resumes selected - Ready to compare!`}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    onClick={handleCompareResumes}
                    disabled={selectedResumes.length < 2}
                    className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
                  >
                    <GitCompare className="w-4 h-4 mr-2" />
                    Compare {selectedResumes.length > 0 && `(${selectedResumes.length})`}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={toggleComparisonMode}
                    className="border-gray-700 text-gray-300"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <Card className="mb-8 backdrop-blur-xl bg-black/60 border-gray-900">
          <CardHeader>
            <CardTitle className="font-heading text-white">Upload Resume</CardTitle>
            <CardDescription className="text-gray-500">Upload your resume in PDF format for AI analysis</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="border-2 border-dashed border-gray-800 hover:border-indigo-500/50 rounded-xl p-12 text-center transition-colors" data-testid="upload-area">
              <Upload className="w-12 h-12 text-gray-600 mx-auto mb-4" />
              <p className="text-lg font-medium text-white mb-2">Drop your PDF resume here</p>
              <p className="text-sm text-gray-500 mb-4">or click to browse</p>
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
                <Button disabled={uploading} asChild data-testid="upload-btn" className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700">
                  <span>
                    {uploading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {uploading ? 'Uploading...' : 'Select PDF'}
                  </span>
                </Button>
              </label>
            </div>
          </CardContent>
        </Card>

        <Card className="backdrop-blur-xl bg-black/60 border-gray-900">
          <CardHeader>
            <CardTitle className="font-heading text-white">Your Resumes</CardTitle>
            <CardDescription className="text-gray-500">View and analyze your uploaded resumes</CardDescription>
          </CardHeader>
          <CardContent>
            {resumes.length === 0 ? (
              <div className="text-center py-12" data-testid="no-resumes">
                <FileText className="w-16 h-16 text-gray-700 mx-auto mb-4" />
                <p className="text-gray-600">No resumes uploaded yet</p>
              </div>
            ) : (
              <div className="space-y-4">
                {resumes.map((resume) => (
                  <div
                    key={resume.id}
                    className={`flex items-center justify-between p-4 border rounded-lg transition-all ${
                      comparisonMode && selectedResumes.includes(resume.id)
                        ? 'border-green-500 bg-green-500/10'
                        : 'border-gray-800 hover:bg-gray-900'
                    }`}
                    data-testid={`resume-item-${resume.id}`}
                  >
                    <div className="flex items-center space-x-4 flex-1">
                      {comparisonMode && (
                        <div
                          className="cursor-pointer"
                          onClick={() => toggleResumeSelection(resume.id)}
                        >
                          <div className={`w-6 h-6 rounded border-2 flex items-center justify-center transition-all ${
                            selectedResumes.includes(resume.id)
                              ? 'bg-green-500 border-green-500'
                              : 'border-gray-700 hover:border-green-500'
                          }`}>
                            {selectedResumes.includes(resume.id) && (
                              <CheckCircle2 className="w-4 h-4 text-white" />
                            )}
                          </div>
                        </div>
                      )}
                      <div className="w-12 h-12 bg-indigo-500/20 rounded-lg flex items-center justify-center">
                        <FileText className="w-6 h-6 text-indigo-500" />
                      </div>
                      <div>
                        <p className="font-medium text-white">{resume.filename}</p>
                        <p className="text-sm text-gray-500">
                          {new Date(resume.upload_date).toLocaleDateString()}
                        </p>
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
                              className="border-gray-700 text-gray-300 hover:bg-gray-800"
                            >
                              View Analysis
                            </Button>
                            <Button
                              variant="outline"
                              onClick={() => navigate(`/versions/${resume.id}`)}
                              className="gap-1 border-gray-700 text-gray-300 hover:bg-gray-800"
                            >
                              <GitBranch className="w-4 h-4" />
                              Versions
                            </Button>
                            <Button
                              onClick={() => navigate(`/jobs?resume=${resume.id}`)}
                              data-testid={`find-jobs-btn-${resume.id}`}
                              className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700"
                            >
                              Find Jobs
                            </Button>
                          </>
                        ) : (
                          <Button
                            onClick={() => handleAnalyze(resume.id)}
                            disabled={analyzing === resume.id}
                            data-testid={`analyze-btn-${resume.id}`}
                            className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700"
                          >
                            {analyzing === resume.id && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {analyzing === resume.id ? 'Analyzing...' : 'Analyze'}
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
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Duplicate Resume Dialog */}
      <AlertDialog open={!!duplicateDialog} onOpenChange={() => setDuplicateDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-yellow-600" />
              Resume Already Exists
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              <p>
                A resume with the filename <span className="font-semibold text-foreground">"{duplicateDialog?.filename}"</span> already exists in your account.
              </p>
              <p>
                Would you like to replace the old resume with the new one, or keep both?
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleKeepBoth}>
              Cancel Upload
            </AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleReplaceResume}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Replace Old Resume
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};