import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Progress } from './ui/progress';
import { Badge } from './ui/badge';
import { AlertCircle, CheckCircle, TrendingUp, Award } from 'lucide-react';

export const ATSScoreCard = ({ atsAnalysis }) => {
  if (!atsAnalysis) return null;

  const getScoreColor = (score) => {
    if (score >= 85) return 'text-green-600';
    if (score >= 70) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreBgColor = (score) => {
    if (score >= 85) return 'bg-green-100';
    if (score >= 70) return 'bg-yellow-100';
    return 'bg-red-100';
  };

  const getScoreLabel = (score) => {
    if (score >= 85) return 'Excellent';
    if (score >= 70) return 'Good';
    if (score >= 60) return 'Fair';
    return 'Needs Improvement';
  };

  return (
    <Card className="border-2" data-testid="ats-score-card">
      <CardHeader>
        <CardTitle className="flex items-center font-heading">
          <Award className="mr-2 w-5 h-5" />
          ATS Compatibility Score
        </CardTitle>
        <CardDescription>
          Applicant Tracking System optimization analysis
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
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