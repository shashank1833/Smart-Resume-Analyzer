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
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500 mx-auto"></div>
          <p className="text-gray-400">Analyzing job alignment...</p>
        </div>
      </div>
    );
  }

  if (!match) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <Card className="max-w-md backdrop-blur-xl bg-black/60 border-gray-900">
          <CardContent className="pt-6 text-center">
            <p className="text-gray-400">Alignment data not found</p>
            <Button onClick={() => navigate('/jobs')} className="mt-4 bg-gradient-to-r from-indigo-500 to-purple-600">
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
    <div className="min-h-screen bg-black py-12 px-4 sm:px-6 lg:px-8" data-testid="job-match-page">
      <div className="max-w-4xl mx-auto">
        <Button
          variant="ghost"
          onClick={() => navigate('/jobs')}
          className="mb-6 text-gray-400 hover:text-white hover:bg-gray-900"
          data-testid="back-to-jobs-btn"
        >
          <ArrowLeft className="mr-2 w-4 h-4" />
          Back to Jobs
        </Button>

        <div className="mb-8 backdrop-blur-xl bg-black/60 rounded-2xl border border-gray-900 p-8">
          <h1 className="text-3xl font-heading font-bold text-white mb-2" data-testid="job-title">
            {match.job_data?.job_title || 'Job Position'}
          </h1>
          <p className="text-gray-400 flex items-center gap-2">
            <Award className="w-4 h-4 text-indigo-400" />
            {match.job_data?.employer_name || 'Company'} • {match.job_data?.job_city}, {match.job_data?.job_country}
          </p>
        </div>

        {/* Use new alignment card if we have alignment data */}
        {hasAlignmentData ? (
          <JobAlignmentCard alignment={match} />
        ) : (
          /* Legacy display for older match data */
          <div className="space-y-6">
            <Card className="backdrop-blur-xl bg-black/60 border-gray-900">
              <CardHeader>
                <CardTitle className="text-white">Match Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-4">
                  {match.matched_skills?.length > 0 && (
                    <div>
                      <h4 className="text-green-400 font-medium mb-2 flex items-center gap-2">
                        <CheckCircle className="w-4 h-4" />
                        Matched Skills
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {match.matched_skills.map((skill, idx) => (
                          <Badge key={idx} className="bg-green-500/20 text-green-300">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {match.skill_gaps?.length > 0 && (
                    <div>
                      <h4 className="text-amber-400 font-medium mb-2 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4" />
                        Skills to Develop
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {match.skill_gaps.map((skill, idx) => (
                          <Badge key={idx} className="bg-amber-500/20 text-amber-300">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                {match.recommendations?.length > 0 && (
                  <div className="mt-6">
                    <h4 className="text-indigo-400 font-medium mb-2 flex items-center gap-2">
                      <Lightbulb className="w-4 h-4" />
                      Recommendations
                    </h4>
                    <ul className="space-y-2">
                      {match.recommendations.map((rec, idx) => (
                        <li key={idx} className="text-sm text-gray-300 flex items-start gap-2">
                          <TrendingUp className="w-4 h-4 text-indigo-400 mt-0.5 flex-shrink-0" />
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
