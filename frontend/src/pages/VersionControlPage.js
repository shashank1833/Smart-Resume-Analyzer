import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { 
  ArrowLeft, GitBranch, Clock, Upload, TrendingUp, FileText,
  CheckCircle2, AlertCircle, Calendar, Download, RefreshCw
} from 'lucide-react';
import { toast } from 'sonner';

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

export const VersionControlPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [versions, setVersions] = useState([]);
  const [selectedVersion1, setSelectedVersion1] = useState(null);
  const [selectedVersion2, setSelectedVersion2] = useState(null);
  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(true);
  const [comparing, setComparing] = useState(false);
  const [uploading, setUploading] = useState(false);

  const fetchVersions = useCallback(async () => {
    try {
      const response = await axios.get(`${API}/resumes/${id}/versions`);
      setVersions(response.data.versions);
      
      // Auto-select last two versions for comparison
      if (response.data.versions.length >= 2) {
        setSelectedVersion1(response.data.versions[1].id);
        setSelectedVersion2(response.data.versions[0].id);
      }
    } catch (error) {
      toast.error('Failed to load versions');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchVersions();
  }, [fetchVersions]);

  const handleCompare = async () => {
    if (!selectedVersion1 || !selectedVersion2) {
      toast.error('Please select two versions to compare');
      return;
    }

    setComparing(true);
    try {
      const response = await axios.post(
        `${API}/resumes/versions/compare?version1_id=${selectedVersion1}&version2_id=${selectedVersion2}`
      );
      setComparison(response.data);
      toast.success('Versions compared successfully');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to compare versions');
    } finally {
      setComparing(false);
    }
  };

  const handleUploadNewVersion = async (e) => {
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
      await axios.post(`${API}/resumes/${id}/update`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success('New version uploaded successfully!');
      await fetchVersions();
      setComparison(null);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to upload new version');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-primary mx-auto"></div>
          <p className="text-muted-foreground">Loading version history...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8 bg-black">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={() => navigate('/dashboard')}
            className="mb-4 text-gray-400 hover:text-white hover:bg-gray-900"
          >
            <ArrowLeft className="mr-2 w-4 h-4" />
            Back to Dashboard
          </Button>
          
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center">
                <GitBranch className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-4xl font-heading font-bold text-white">Version Control</h1>
                <p className="text-gray-500">Track and compare your resume changes over time</p>
              </div>
            </div>

            <div>
              <input
                type="file"
                id="version-upload"
                className="hidden"
                accept=".pdf"
                onChange={handleUploadNewVersion}
                disabled={uploading}
              />
              <Button
                onClick={() => document.getElementById('version-upload').click()}
                disabled={uploading}
                className="gap-2"
              >
                {uploading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    Upload New Version
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="backdrop-blur-xl bg-black/60 border-gray-900 hover:border-blue-500/50 hover:shadow-xl hover:shadow-blue-500/20 transition-all">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 font-medium">Total Versions</p>
                  <p className="text-3xl font-bold gradient-text">{versions.length}</p>
                </div>
                <FileText className="w-10 h-10 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="backdrop-blur-xl bg-black/60 border-gray-900 hover:border-green-500/50 hover:shadow-xl hover:shadow-green-500/20 transition-all">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 font-medium">Latest Version</p>
                  <p className="text-3xl font-bold gradient-text">
                    v{versions[0]?.version_number || 1}
                  </p>
                </div>
                <CheckCircle2 className="w-10 h-10 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="backdrop-blur-xl bg-black/60 border-gray-900 hover:border-purple-500/50 hover:shadow-xl hover:shadow-purple-500/20 transition-all">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 font-medium">Last Updated</p>
                  <p className="text-lg font-bold gradient-text">
                    {versions[0] ? new Date(versions[0].created_at).toLocaleDateString() : 'N/A'}
                  </p>
                </div>
                <Clock className="w-10 h-10 text-purple-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="timeline" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 bg-gray-900 border border-gray-800">
            <TabsTrigger value="timeline" className="data-[state=active]:bg-indigo-500 data-[state=active]:text-white">Version Timeline</TabsTrigger>
            <TabsTrigger value="compare" className="data-[state=active]:bg-indigo-500 data-[state=active]:text-white">Compare Versions</TabsTrigger>
          </TabsList>

          {/* Timeline */}
          <TabsContent value="timeline" className="space-y-4">
            <Card className="backdrop-blur-xl bg-black/60 border-gray-900">
              <CardHeader>
                <CardTitle className="text-white">Version History</CardTitle>
                <CardDescription className="text-gray-400">
                  Chronological view of all resume versions
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {versions.map((version, index) => (
                    <div
                      key={version.id}
                      className="flex items-start gap-4 p-4 border border-gray-800 rounded-lg hover:bg-gray-900/50 hover:border-indigo-500/50 transition"
                    >
                      <div className="flex-shrink-0">
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                          index === 0 
                            ? 'bg-gradient-to-br from-green-500 to-green-600' 
                            : 'bg-gradient-to-br from-gray-700 to-gray-800'
                        }`}>
                          <span className="text-white font-bold">v{version.version_number}</span>
                        </div>
                      </div>

                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-lg text-white">{version.filename}</h3>
                          {index === 0 && (
                            <Badge variant="default" className="bg-green-600">Current</Badge>
                          )}
                        </div>

                        <div className="flex items-center gap-4 text-sm text-gray-500 mb-2">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            {new Date(version.created_at).toLocaleString()}
                          </span>
                        </div>

                        <p className="text-sm text-gray-500 italic">
                          {version.change_summary}
                        </p>

                        {version.diff_metadata && (
                          <div className="flex gap-4 mt-2 text-xs">
                            <span className="text-green-400">
                              +{version.diff_metadata.new_word_count || 0} words
                            </span>
                            <span className="text-blue-400">
                              {(version.diff_metadata.similarity_ratio * 100).toFixed(1)}% similarity
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            if (!selectedVersion1) setSelectedVersion1(version.id);
                            else setSelectedVersion2(version.id);
                          }}
                          className="border-gray-700 text-gray-300 hover:bg-gray-800 hover:text-white"
                        >
                          Select for Compare
                        </Button>
                      </div>
                    </div>
                  ))}

                  {versions.length === 0 && (
                    <div className="text-center py-12 text-gray-500">
                      No versions available. Upload a resume to create the first version.
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Comparison */}
          <TabsContent value="compare" className="space-y-4">
            <Card className="backdrop-blur-xl bg-black/60 border-gray-900">
              <CardHeader>
                <CardTitle className="text-white">Compare Two Versions</CardTitle>
                <CardDescription className="text-gray-400">
                  Select two versions to see detailed differences
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium mb-2 block text-white">Version 1</label>
                    <select
                      value={selectedVersion1 || ''}
                      onChange={(e) => setSelectedVersion1(e.target.value)}
                      className="w-full p-2 border border-gray-700 bg-gray-900 text-white rounded"
                    >
                      <option value="">Select version...</option>
                      {versions.map(v => (
                        <option key={v.id} value={v.id}>
                          v{v.version_number} - {v.filename}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-sm font-medium mb-2 block text-white">Version 2</label>
                    <select
                      value={selectedVersion2 || ''}
                      onChange={(e) => setSelectedVersion2(e.target.value)}
                      className="w-full p-2 border border-gray-700 bg-gray-900 text-white rounded"
                    >
                      <option value="">Select version...</option>
                      {versions.map(v => (
                        <option key={v.id} value={v.id}>
                          v{v.version_number} - {v.filename}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <Button
                  onClick={handleCompare}
                  disabled={!selectedVersion1 || !selectedVersion2 || comparing}
                  className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700"
                >
                  {comparing ? (
                    <>
                      <RefreshCw className="mr-2 w-4 h-4 animate-spin" />
                      Comparing...
                    </>
                  ) : (
                    'Compare Versions'
                  )}
                </Button>

                {comparison && (
                  <div className="space-y-6 mt-6">
                    {/* Change Statistics */}
                    <div className="grid md:grid-cols-3 gap-4">
                      <Card className="backdrop-blur-xl bg-green-500/10 border-green-500/30">
                        <CardContent className="pt-6 text-center">
                          <p className="text-3xl font-bold text-green-400">
                            +{comparison.change_stats.lines_added}
                          </p>
                          <p className="text-sm text-green-300">Lines Added</p>
                        </CardContent>
                      </Card>

                      <Card className="backdrop-blur-xl bg-red-500/10 border-red-500/30">
                        <CardContent className="pt-6 text-center">
                          <p className="text-3xl font-bold text-red-400">
                            -{comparison.change_stats.lines_removed}
                          </p>
                          <p className="text-sm text-red-300">Lines Removed</p>
                        </CardContent>
                      </Card>

                      <Card className="backdrop-blur-xl bg-blue-500/10 border-blue-500/30">
                        <CardContent className="pt-6 text-center">
                          <p className="text-3xl font-bold text-blue-400">
                            {comparison.change_stats.similarity_percentage}%
                          </p>
                          <p className="text-sm text-blue-300">Similarity</p>
                        </CardContent>
                      </Card>
                    </div>

                    {/* Communication Effectiveness Comparison */}
                    {comparison.analysis_diff && (
                      <Card className="backdrop-blur-xl bg-black/60 border-gray-900">
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2 text-white">
                            <TrendingUp className="w-5 h-5 text-indigo-400" />
                            Communication Effectiveness
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="flex items-center justify-between p-4 bg-gray-900/50 rounded border border-gray-800">
                            <div>
                              <p className="text-sm text-gray-500">Previous</p>
                              <p className="text-lg font-bold text-white">{comparison.analysis_diff.communication_v1 || 'Not Analyzed'}</p>
                            </div>
                            <div className="text-4xl text-gray-600">→</div>
                            <div>
                              <p className="text-sm text-gray-500">Current</p>
                              <p className="text-lg font-bold text-white">{comparison.analysis_diff.communication_v2 || 'Not Analyzed'}</p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-500">Status</p>
                              <p className={`text-lg font-bold ${
                                comparison.analysis_diff.communication_improved ? 'text-green-400' : 'text-yellow-400'
                              }`}>
                                {comparison.analysis_diff.communication_improved ? '✓ Improved' : '→ Same'}
                              </p>
                            </div>
                          </div>

                          {/* Skills Changes */}
                          <div className="grid md:grid-cols-2 gap-4">
                            {comparison.analysis_diff.skills_added?.length > 0 && (
                              <div>
                                <h4 className="font-semibold text-green-400 mb-2 flex items-center gap-2">
                                  <CheckCircle2 className="w-4 h-4" />
                                  Skills Added
                                </h4>
                                <div className="flex flex-wrap gap-2">
                                  {comparison.analysis_diff.skills_added.map(skill => (
                                    <Badge key={skill} variant="outline" className="bg-green-500/20 text-green-300 border-green-500/30">
                                      {skill}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            )}

                            {comparison.analysis_diff.skills_removed?.length > 0 && (
                              <div>
                                <h4 className="font-semibold text-red-400 mb-2 flex items-center gap-2">
                                  <AlertCircle className="w-4 h-4" />
                                  Skills Removed
                                </h4>
                                <div className="flex flex-wrap gap-2">
                                  {comparison.analysis_diff.skills_removed.map(skill => (
                                    <Badge key={skill} variant="outline" className="bg-red-500/20 text-red-300 border-red-500/30">
                                      {skill}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    {/* Text Diff Preview */}
                    <Card className="backdrop-blur-xl bg-black/60 border-gray-900">
                      <CardHeader>
                        <CardTitle className="text-white">Text Changes (First 50 lines)</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="bg-gray-950 text-white p-4 rounded-lg overflow-auto max-h-96 font-mono text-sm border border-gray-800">
                          {comparison.text_diff.slice(0, 50).map((diff, idx) => (
                            <div
                              key={idx}
                              className={`py-1 ${
                                diff.type === 'added'
                                  ? 'bg-green-900/50 text-green-300'
                                  : diff.type === 'removed'
                                  ? 'bg-red-900/50 text-red-300'
                                  : ''
                              }`}
                            >
                              {diff.type === 'added' && '+ '}
                              {diff.type === 'removed' && '- '}
                              {diff.type === 'unchanged' && '  '}
                              {diff.content}
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};
