import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { ArrowLeft, Loader2, Lightbulb, AlertTriangle, AlertCircle, Sparkles, CheckCircle2, XCircle, Zap, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const SuggestionsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => { fetchSuggestions(); }, [id]);

  const fetchSuggestions = async () => {
    setLoading(true);
    try {
      const response = await axios.post(`${API}/resumes/${id}/suggestions`);
      setResult(response.data);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to load suggestions');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setAnalyzing(true);
    try {
      await fetchSuggestions();
      toast.success('Suggestions refreshed');
    } finally {
      setAnalyzing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-cream-100 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-bark-400" />
      </div>
    );
  }

  if (!result) {
    return (
      <div className="min-h-screen bg-cream-100 flex items-center justify-center">
        <p className="text-bark-400">No suggestions available</p>
      </div>
    );
  }

  const { suggestions, total, high_priority, medium_priority } = result;

  const grouped = {
    weak_verb: suggestions.filter(s => s.type === 'weak_verb'),
    overused_word: suggestions.filter(s => s.type === 'overused_word'),
    passive_voice: suggestions.filter(s => s.type === 'passive_voice'),
    ai_suggestion: suggestions.filter(s => s.type === 'ai_suggestion'),
  };

  const getIcon = (type) => {
    switch (type) {
      case 'weak_verb': return AlertTriangle;
      case 'overused_word': return RefreshCw;
      case 'passive_voice': return AlertCircle;
      case 'ai_suggestion': return Sparkles;
      default: return Lightbulb;
    }
  };

  const getColor = (type) => {
    switch (type) {
      case 'weak_verb': return 'text-orange-500';
      case 'overused_word': return 'text-blue-500';
      case 'passive_voice': return 'text-yellow-500';
      case 'ai_suggestion': return 'text-purple-500';
      default: return 'text-bark-400';
    }
  };

  return (
    <div className="min-h-screen bg-cream-100 pt-24 pb-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <button onClick={() => navigate(`/resume/${id}`)}
          className="flex items-center gap-2 mb-6 text-sm text-bark-400 hover:text-bark-800 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Resume Analysis
        </button>

        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-heading font-bold text-bark-800">
              AI Suggestions
            </h1>
            <p className="mt-2 text-bark-400">
              {total} suggestions to improve your resume
            </p>
          </div>
          <Button onClick={handleRefresh} disabled={analyzing} variant="outline"
            className="border-cream-300 hover:bg-cream-50 text-bark-600 rounded-xl">
            {analyzing ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <RefreshCw className="w-4 h-4 mr-2" />}
            Refresh
          </Button>
        </div>

        {/* Summary */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft">
            <CardContent className="pt-6 text-center">
              <p className="text-3xl font-bold text-bark-800">{total}</p>
              <p className="text-sm text-bark-400">Total Suggestions</p>
            </CardContent>
          </Card>
          <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft">
            <CardContent className="pt-6 text-center">
              <p className="text-3xl font-bold text-red-500">{high_priority}</p>
              <p className="text-sm text-bark-400">High Priority</p>
            </CardContent>
          </Card>
          <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft">
            <CardContent className="pt-6 text-center">
              <p className="text-3xl font-bold text-yellow-500">{medium_priority}</p>
              <p className="text-sm text-bark-400">Medium Priority</p>
            </CardContent>
          </Card>
        </div>

        {/* Suggestion Groups */}
        {Object.entries(grouped).map(([type, items]) => {
          if (items.length === 0) return null;
          const Icon = getIcon(type);
          const color = getColor(type);
          const title = type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

          return (
            <Card key={type} className="mb-6 bg-white rounded-3xl border border-cream-200/60 shadow-soft">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-bark-800">
                  <Icon className={`w-5 h-5 ${color}`} />
                  {title} ({items.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {items.map((item, i) => (
                    <div key={i} className="p-4 rounded-xl border border-cream-200/60 bg-cream-100">
                      {item.type === 'weak_verb' && (
                        <>
                          <div className="flex items-center gap-3 mb-2">
                            <span className="text-red-400 line-through font-medium">{item.original}</span>
                            <span className="text-bark-400">→</span>
                            <span className="text-green-500 font-medium">{item.suggestion}</span>
                          </div>
                          <p className="text-sm text-bark-400">{item.explanation}</p>
                          {item.alternatives && (
                            <p className="text-xs mt-1 text-bark-400">
                              Alternatives: {item.alternatives.join(', ')}
                            </p>
                          )}
                        </>
                      )}
                      {item.type === 'overused_word' && (
                        <>
                          <div className="flex items-center gap-3 mb-2">
                            <span className="font-medium text-bark-800">{item.original}</span>
                            <span className="bg-cream-100 text-bark-600 rounded-full px-3 py-1 text-xs font-medium">
                              Used {item.count} times
                            </span>
                          </div>
                          <p className="text-sm text-bark-400">{item.explanation}</p>
                        </>
                      )}
                      {item.type === 'passive_voice' && (
                        <>
                          <p className="text-sm mb-2 text-bark-600">
                            "{item.original}"
                          </p>
                          <p className="text-sm text-bark-400">{item.explanation}</p>
                        </>
                      )}
                      {item.type === 'ai_suggestion' && (
                        <>
                          <div className="flex items-center gap-2 mb-2">
                            <Sparkles className="w-4 h-4 text-purple-500" />
                            <span className="bg-cream-100 text-bark-600 rounded-full px-3 py-1 text-xs font-medium">
                              {item.severity} priority
                            </span>
                            {item.area && (
                              <span className="text-xs text-bark-400">
                                {item.area}
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-bark-600">
                            {item.suggestion || item.explanation}
                          </p>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          );
        })}

        {suggestions.length === 0 && (
          <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft">
            <CardContent className="pt-8 text-center">
              <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-4" />
              <h3 className="text-xl font-bold mb-2 text-bark-800">
                Looking Great!
              </h3>
              <p className="text-bark-400">
                No major issues found. Your resume is in good shape.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};
