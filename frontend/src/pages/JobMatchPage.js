import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { JobAlignmentCard } from '../components/JobAlignmentCard';
import { ArrowLeft, Target, AlertCircle, CheckCircle, TrendingUp, Award, Lightbulb } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const JobMatchPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [match, setMatch] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadMatch = async () => {
      await fetchMatch();
    };
    loadMatch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const fetchMatch = async () => {
    try {
      const response = await axios.get(`${API}/matches/${id}`);
      if (response.data.length > 0) {
        setMatch(response.data[0]);
      }
    } catch (error) {
      toast.error('Failed to load alignment data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cream-100">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-bark-400 mx-auto"></div>
          <p className="text-bark-400">Analyzing job alignment...</p>
        </div>
      </div>
    );
  }

  if (!match) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cream-100">
        <Card className="max-w-md bg-white rounded-3xl border border-cream-200/60 shadow-soft">
          <CardContent className="pt-6 text-center">
            <p className="text-bark-400">Alignment data not found</p>
            <Button onClick={() => navigate('/jobs')} className="mt-4 bg-bark-800 hover:bg-bark-900 text-cream-100 rounded-xl shadow-soft hover:shadow-soft-md transition-all active:scale-[0.98]">
              Browse Jobs
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Check if we have new alignment data structure
  const hasAlignmentData = match.skill_coverage || match.alignment_assessment;

  return (
    <div className="min-h-screen bg-cream-100 pt-24 pb-12 px-4 sm:px-6 lg:px-8" data-testid="job-match-page">
      <div className="max-w-4xl mx-auto">
        <button
          onClick={() => navigate('/jobs')}
          className="mb-6 text-sm text-bark-400 hover:text-bark-800 transition-colors flex items-center gap-2"
          data-testid="back-to-jobs-btn"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Jobs
        </button>

        <div className="mb-8 bg-white rounded-3xl border border-cream-200/60 shadow-soft p-8">
          <h1 className="text-3xl font-heading font-bold text-bark-800 mb-2" data-testid="job-title">
            {match.job_data?.job_title || 'Job Position'}
          </h1>
          <p className="text-bark-400 flex items-center gap-2">
            <Award className="w-4 h-4 text-bark-600" />
            {match.job_data?.employer_name || 'Company'} • {match.job_data?.job_city}, {match.job_data?.job_country}
          </p>
        </div>

        {/* Use new alignment card if we have alignment data */}
        {hasAlignmentData ? (
          <JobAlignmentCard alignment={match} />
        ) : (
          /* Legacy display for older match data */
          <div className="space-y-6">
            <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft">
              <CardHeader className="border-b border-cream-200">
                <CardTitle className="text-bark-800">Match Summary</CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="grid md:grid-cols-2 gap-4">
                  {match.matched_skills?.length > 0 && (
                    <div>
                      <h4 className="text-bark-800 font-medium mb-2 flex items-center gap-2">
                        <CheckCircle className="w-4 h-4" />
                        Matched Skills
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {match.matched_skills.map((skill, idx) => (
                          <Badge key={idx} className="bg-cream-100 text-bark-800 rounded-full px-3 py-1 text-xs font-medium">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {match.skill_gaps?.length > 0 && (
                    <div>
                      <h4 className="text-bark-600 font-medium mb-2 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4" />
                        Skills to Develop
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {match.skill_gaps.map((skill, idx) => (
                          <Badge key={idx} className="bg-cream-50 text-bark-600 rounded-full px-3 py-1 text-xs font-medium">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                {match.recommendations?.length > 0 && (
                  <div className="mt-6">
                    <h4 className="text-bark-800 font-medium mb-2 flex items-center gap-2">
                      <Lightbulb className="w-4 h-4" />
                      Recommendations
                    </h4>
                    <ul className="space-y-2">
                      {match.recommendations.map((rec, idx) => (
                        <li key={idx} className="text-sm text-bark-600 flex items-start gap-2">
                          <TrendingUp className="w-4 h-4 text-bark-600 mt-0.5 flex-shrink-0" />
                          {rec}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};