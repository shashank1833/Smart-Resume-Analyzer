import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Progress } from './ui/progress';
import { Badge } from './ui/badge';
import { AlertCircle, CheckCircle, TrendingUp, Award, Zap, FileCheck, Layout, List } from 'lucide-react';

export const ATSScoreCard = ({ atsAnalysis }) => {
  if (!atsAnalysis) return null;

  const getScoreColor = (score) => {
    if (score >= 85) return 'text-green-600';
    if (score >= 70) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreBgColor = (score) => {
    if (score >= 85) return 'bg-gradient-to-br from-green-100 to-emerald-100';
    if (score >= 70) return 'bg-gradient-to-br from-yellow-100 to-amber-100';
    return 'bg-gradient-to-br from-red-100 to-rose-100';
  };

  const getScoreRingColor = (score) => {
    if (score >= 85) return 'border-green-500';
    if (score >= 70) return 'border-yellow-500';
    return 'border-red-500';
  };

  const getScoreLabel = (score) => {
    if (score >= 85) return 'Excellent';
    if (score >= 70) return 'Good';
    if (score >= 60) return 'Fair';
    return 'Needs Improvement';
  };

  const getProgressColor = (score, max) => {
    const percentage = (score / max) * 100;
    if (percentage >= 85) return 'bg-green-500';
    if (percentage >= 70) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  return (
    <Card className="border-2 border-primary/20 shadow-xl hover:shadow-2xl transition-all duration-300 overflow-hidden" data-testid="ats-score-card">
      <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-primary/5 to-accent/5 rounded-full -mr-16 -mt-16"></div>
      <CardHeader className="relative bg-gradient-to-r from-primary/5 via-accent/5 to-primary/5">
        <CardTitle className="flex items-center font-heading">
          <div className="w-10 h-10 bg-gradient-to-br from-primary to-accent rounded-lg flex items-center justify-center mr-3 shadow-lg">
            <Award className="w-5 h-5 text-white" />
          </div>
          ATS Compatibility
        </CardTitle>
        <CardDescription className="ml-13">
          Applicant Tracking System score
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6 pt-6">
        {/* Overall Score */}
        <div className="text-center pb-6 border-b">
          <div className={`inline-flex items-center justify-center w-32 h-32 rounded-full ${getScoreBgColor(atsAnalysis.overall_score)}`}>
            <div className="text-center">
              <div className={`text-4xl font-bold ${getScoreColor(atsAnalysis.overall_score)}`}>
                {Math.round(atsAnalysis.overall_score)}
              </div>
              <div className="text-xs text-muted-foreground">out of 100</div>
            </div>
          </div>
          <div className="mt-4">
            <Badge 
              variant={atsAnalysis.overall_score >= 70 ? 'default' : 'destructive'}
              className="text-sm"
            >
              {getScoreLabel(atsAnalysis.overall_score)}
            </Badge>
          </div>
        </div>

        {/* Score Breakdown */}
        <div className="space-y-4">
          <h4 className="font-semibold text-sm">Score Breakdown</h4>
          
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span>Format & Structure</span>
              <span className="font-semibold">{Math.round(atsAnalysis.format_score)}/25</span>
            </div>
            <Progress value={(atsAnalysis.format_score / 25) * 100} className="h-2" />
          </div>

          <div>
            <div className="flex justify-between text-sm mb-2">
              <span>Keywords & Skills</span>
              <span className="font-semibold">{Math.round(atsAnalysis.keyword_score)}/25</span>
            </div>
            <Progress value={(atsAnalysis.keyword_score / 25) * 100} className="h-2" />
          </div>

          <div>
            <div className="flex justify-between text-sm mb-2">
              <span>Section Organization</span>
              <span className="font-semibold">{Math.round(atsAnalysis.structure_score)}/25</span>
            </div>
            <Progress value={(atsAnalysis.structure_score / 25) * 100} className="h-2" />
          </div>

          <div>
            <div className="flex justify-between text-sm mb-2">
              <span>Completeness</span>
              <span className="font-semibold">{Math.round(atsAnalysis.completeness_score)}/25</span>
            </div>
            <Progress value={(atsAnalysis.completeness_score / 25) * 100} className="h-2" />
          </div>
        </div>

        {/* Issues */}
        {atsAnalysis.issues && atsAnalysis.issues.length > 0 && (
          <div className="space-y-2">
            <h4 className="font-semibold text-sm flex items-center text-red-600">
              <AlertCircle className="w-4 h-4 mr-2" />
              Issues Found ({atsAnalysis.issues.length})
            </h4>
            <div className="space-y-2">
              {atsAnalysis.issues.map((issue, idx) => (
                <div 
                  key={idx} 
                  className="flex items-start space-x-2 p-3 bg-red-50 rounded-lg text-sm"
                  data-testid={`ats-issue-${idx}`}
                >
                  <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                  <span className="text-red-800">{issue}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recommendations */}
        {atsAnalysis.recommendations && atsAnalysis.recommendations.length > 0 && (
          <div className="space-y-2">
            <h4 className="font-semibold text-sm flex items-center text-primary">
              <TrendingUp className="w-4 h-4 mr-2" />
              Optimization Tips ({atsAnalysis.recommendations.length})
            </h4>
            <div className="space-y-2">
              {atsAnalysis.recommendations.map((rec, idx) => (
                <div 
                  key={idx} 
                  className="flex items-start space-x-2 p-3 bg-primary/5 rounded-lg text-sm"
                  data-testid={`ats-recommendation-${idx}`}
                >
                  <CheckCircle className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                  <span>{rec}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};