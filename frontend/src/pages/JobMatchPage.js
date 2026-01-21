import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Progress } from '../components/ui/progress';
import { ArrowLeft, Target, AlertCircle, CheckCircle, TrendingUp, BookOpen } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const JobMatchPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [match, setMatch] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMatch();
  }, [id]);

  const fetchMatch = async () => {
    try {
      const response = await axios.get(`${API}/matches/${id}`);
      if (response.data.length > 0) {
        setMatch(response.data[0]);
      }
    } catch (error) {
      toast.error('Failed to load match data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!match) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Match data not found</p>
      </div>
    );
  }

  const getScoreColor = (score) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8" data-testid="job-match-page">
      <div className="max-w-7xl mx-auto">
        <Button
          variant="ghost"
          onClick={() => navigate('/jobs')}
          className="mb-6"
          data-testid="back-to-jobs-btn"
        >
          <ArrowLeft className="mr-2 w-4 h-4" />
          Back to Jobs
        </Button>

        <div className="mb-8">
          <h1 className="text-4xl font-heading font-bold text-foreground mb-2" data-testid="job-title">
            {match.job_data.job_title}
          </h1>
          <p className="text-muted-foreground">{match.job_data.employer_name}</p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6 mb-6">
          <Card data-testid="match-score-card">
            <CardContent className="pt-6">
              <div className="text-center">
                <div className="match-score-circle mx-auto mb-4" style={{'--score-percent': `${match.match_score}%`}}>
                  <div className="match-score-inner">
                    <span className={`text-3xl font-bold ${getScoreColor(match.match_score)}`}>
                      {Math.round(match.match_score)}%
                    </span>
                    <span className="text-xs text-muted-foreground">Match</span>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">Overall Match Score</p>
              </div>
            </CardContent>
          </Card>

          <Card data-testid="ats-score-card">
            <CardContent className="pt-6">
              <div className="text-center">
                <div className="match-score-circle mx-auto mb-4" style={{'--score-percent': `${match.ats_score}%`}}>
                  <div className="match-score-inner">
                    <span className={`text-3xl font-bold ${getScoreColor(match.ats_score)}`}>
                      {Math.round(match.ats_score)}%
                    </span>
                    <span className="text-xs text-muted-foreground">ATS</span>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">ATS Compatibility Score</p>
              </div>
            </CardContent>
          </Card>

          <Card data-testid="skills-summary-card">
            <CardContent className="pt-6">
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium">Matched Skills</span>
                    <span className="text-sm font-bold text-green-600">{match.matched_skills.length}</span>
                  </div>
                  <Progress value={(match.matched_skills.length / (match.matched_skills.length + match.skill_gaps.length)) * 100} className="h-2" />
                </div>
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium">Skill Gaps</span>
                    <span className="text-sm font-bold text-red-600">{match.skill_gaps.length}</span>
                  </div>
                  <Progress value={(match.skill_gaps.length / (match.matched_skills.length + match.skill_gaps.length)) * 100} className="h-2 bg-red-100" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <Card data-testid="matched-skills-card">
            <CardHeader>
              <CardTitle className="flex items-center font-heading">
                <CheckCircle className="mr-2 w-5 h-5 text-green-600" />
                Matched Skills
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {match.matched_skills.map((skill, idx) => (
                  <Badge key={idx} className="bg-green-100 text-green-700 hover:bg-green-200" data-testid={`matched-skill-${idx}`}>
                    {skill}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card data-testid="skill-gaps-card">
            <CardHeader>
              <CardTitle className="flex items-center font-heading">
                <AlertCircle className="mr-2 w-5 h-5 text-red-600" />
                Skill Gaps
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {match.skill_gaps.map((skill, idx) => (
                  <Badge key={idx} variant="destructive" data-testid={`skill-gap-${idx}`}>
                    {skill}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2" data-testid="recommendations-card">
            <CardHeader>
              <CardTitle className="flex items-center font-heading">
                <BookOpen className="mr-2 w-5 h-5" />
                Personalized Recommendations
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {match.recommendations.map((rec, idx) => (
                  <div key={idx} className="flex items-start space-x-3 p-3 bg-secondary/50 rounded-lg" data-testid={`recommendation-${idx}`}>
                    <div className="w-6 h-6 bg-primary rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                      <TrendingUp className="w-4 h-4 text-white" />
                    </div>
                    <p className="text-sm">{rec}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {match.ats_tips && match.ats_tips.length > 0 && (
            <Card className="lg:col-span-2" data-testid="ats-tips-card">
              <CardHeader>
                <CardTitle className="flex items-center font-heading">
                  <Target className="mr-2 w-5 h-5 text-green-600" />
                  ATS Optimization Tips for This Job
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {match.ats_tips.map((tip, idx) => (
                    <div key={idx} className="flex items-start space-x-3 p-3 bg-green-50 rounded-lg" data-testid={`ats-tip-${idx}`}>
                      <div className="w-6 h-6 bg-green-600 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                        <CheckCircle className="w-4 h-4 text-white" />
                      </div>
                      <p className="text-sm text-green-900">{tip}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};