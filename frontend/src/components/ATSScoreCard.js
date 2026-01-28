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
    if (score >= 85) return 'bg-gradient-to-br from-green-500/20 to-emerald-500/20';
    if (score >= 70) return 'bg-gradient-to-br from-yellow-500/20 to-amber-500/20';
    return 'bg-gradient-to-br from-red-500/20 to-rose-500/20';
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
    <Card className="backdrop-blur-xl bg-black/60 border-gray-900 hover:border-indigo-500/50 shadow-xl hover:shadow-2xl hover:shadow-indigo-500/20 transition-all duration-300 overflow-hidden" data-testid="ats-score-card">
      <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-indigo-500/10 to-purple-500/10 rounded-full -mr-16 -mt-16"></div>
      <CardHeader className="relative bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-indigo-500/10 border-b border-gray-800">
        <CardTitle className="flex items-center font-heading text-white">
          <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center mr-3 shadow-lg">
            <Award className="w-5 h-5 text-white" />
          </div>
          ATS Compatibility
        </CardTitle>
        <CardDescription className="ml-13 text-gray-400">
          Applicant Tracking System score
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6 pt-6">
        {/* Overall Score - Enhanced Design */}
        <div className="relative text-center pb-6 border-b-2 border-dashed border-gray-800">
          <div className="relative inline-block">
            {/* Animated ring */}
            <svg className="w-40 h-40 transform -rotate-90">
              <circle
                cx="80"
                cy="80"
                r="70"
                stroke="currentColor"
                strokeWidth="8"
                fill="none"
                className="text-gray-800"
              />
              <circle
                cx="80"
                cy="80"
                r="70"
                stroke="currentColor"
                strokeWidth="8"
                fill="none"
                strokeDasharray={`${(atsAnalysis.overall_score / 100) * 440} 440`}
                className={`${getScoreColor(atsAnalysis.overall_score)} transition-all duration-1000 ease-out`}
                strokeLinecap="round"
              />
            </svg>
            
            {/* Score display */}
            <div className={`absolute inset-0 flex items-center justify-center ${getScoreBgColor(atsAnalysis.overall_score)} rounded-full m-4 shadow-inner`}>
              <div className="text-center">
                <div className={`text-4xl font-bold ${getScoreColor(atsAnalysis.overall_score)}`}>
                  {Math.round(atsAnalysis.overall_score)}
                </div>
                <div className="text-xs text-muted-foreground font-medium">out of 100</div>
              </div>
            </div>
          </div>
          
          <div className="mt-4 space-y-2">
            <Badge 
              variant={atsAnalysis.overall_score >= 70 ? 'default' : 'destructive'}
              className="text-sm px-4 py-1 shadow-md"
            >
              {getScoreLabel(atsAnalysis.overall_score)}
            </Badge>
            {atsAnalysis.overall_score >= 85 && (
              <p className="text-xs text-green-600 font-medium flex items-center justify-center gap-1">
                <CheckCircle className="w-4 h-4" />
                Highly optimized for ATS
              </p>
            )}
            {atsAnalysis.overall_score < 60 && (
              <p className="text-xs text-red-600 font-medium flex items-center justify-center gap-1">
                <AlertCircle className="w-4 h-4" />
                Critical improvements needed
              </p>
            )}
          </div>
        </div>

        {/* Score Breakdown - Enhanced */}
        <div className="space-y-4">
          <h4 className="font-semibold text-sm flex items-center gap-2 text-white">
            <Zap className="w-4 h-4 text-indigo-400" />
            Detailed Breakdown
          </h4>
          
          <div className="space-y-4">
            <div className="group hover:bg-indigo-500/10 p-3 rounded-lg transition-all">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <FileCheck className="w-4 h-4 text-blue-400" />
                  <span className="text-sm font-medium text-gray-300">Format & Structure</span>
                </div>
                <span className="font-bold text-sm text-white">{Math.round(atsAnalysis.format_score)}/25</span>
              </div>
              <div className="relative h-2 bg-gray-800 rounded-full overflow-hidden">
                <div 
                  className={`absolute h-full ${getProgressColor(atsAnalysis.format_score, 25)} transition-all duration-1000 ease-out rounded-full`}
                  style={{ width: `${(atsAnalysis.format_score / 25) * 100}%` }}
                ></div>
              </div>
            </div>

            <div className="group hover:bg-purple-500/10 p-3 rounded-lg transition-all">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-purple-400" />
                  <span className="text-sm font-medium text-gray-300">Keywords & Skills</span>
                </div>
                <span className="font-bold text-sm text-white">{Math.round(atsAnalysis.keyword_score)}/25</span>
              </div>
              <div className="relative h-2 bg-gray-800 rounded-full overflow-hidden">
                <div 
                  className={`absolute h-full ${getProgressColor(atsAnalysis.keyword_score, 25)} transition-all duration-1000 ease-out rounded-full`}
                  style={{ width: `${(atsAnalysis.keyword_score / 25) * 100}%` }}
                ></div>
              </div>
            </div>

            <div className="group hover:bg-green-500/10 p-3 rounded-lg transition-all">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Layout className="w-4 h-4 text-green-400" />
                  <span className="text-sm font-medium text-gray-300">Section Organization</span>
                </div>
                <span className="font-bold text-sm text-white">{Math.round(atsAnalysis.structure_score)}/25</span>
              </div>
              <div className="relative h-2 bg-gray-800 rounded-full overflow-hidden">
                <div 
                  className={`absolute h-full ${getProgressColor(atsAnalysis.structure_score, 25)} transition-all duration-1000 ease-out rounded-full`}
                  style={{ width: `${(atsAnalysis.structure_score / 25) * 100}%` }}
                ></div>
              </div>
            </div>

            <div className="group hover:bg-orange-500/10 p-3 rounded-lg transition-all">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <List className="w-4 h-4 text-orange-400" />
                  <span className="text-sm font-medium text-gray-300">Completeness</span>
                </div>
                <span className="font-bold text-sm text-white">{Math.round(atsAnalysis.completeness_score)}/25</span>
              </div>
              <div className="relative h-2 bg-gray-800 rounded-full overflow-hidden">
                <div 
                  className={`absolute h-full ${getProgressColor(atsAnalysis.completeness_score, 25)} transition-all duration-1000 ease-out rounded-full`}
                  style={{ width: `${(atsAnalysis.completeness_score / 25) * 100}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        {/* Issues - Enhanced */}
        {atsAnalysis.issues && atsAnalysis.issues.length > 0 && (
          <div className="space-y-3 bg-red-500/10 p-4 rounded-xl border border-red-500/30">
            <h4 className="font-semibold text-sm flex items-center text-red-400">
              <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center mr-2">
                <AlertCircle className="w-4 h-4 text-white" />
              </div>
              Issues Found ({atsAnalysis.issues.length})
            </h4>
            <div className="space-y-2">
              {atsAnalysis.issues.map((issue, idx) => (
                <div 
                  key={idx} 
                  className="flex items-start space-x-3 p-3 bg-red-500/10 rounded-lg border border-red-500/20 hover:border-red-500/40 transition-all group"
                  data-testid={`ats-issue-${idx}`}
                >
                  <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5 group-hover:scale-110 transition-transform" />
                  <span className="text-sm text-red-200">{issue}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recommendations - Enhanced */}
        {atsAnalysis.recommendations && atsAnalysis.recommendations.length > 0 && (
          <div className="space-y-3 bg-indigo-500/10 p-4 rounded-xl border border-indigo-500/30">
            <h4 className="font-semibold text-sm flex items-center text-indigo-400">
              <div className="w-6 h-6 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center mr-2">
                <TrendingUp className="w-4 h-4 text-white" />
              </div>
              Optimization Tips ({atsAnalysis.recommendations.length})
            </h4>
            <div className="space-y-2">
              {atsAnalysis.recommendations.map((rec, idx) => (
                <div 
                  key={idx} 
                  className="flex items-start space-x-3 p-3 bg-indigo-500/10 rounded-lg border border-indigo-500/20 hover:border-indigo-500/40 hover:shadow-md transition-all group"
                  data-testid={`ats-recommendation-${idx}`}
                >
                  <div className="w-5 h-5 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <CheckCircle className="w-3 h-3 text-white" />
                  </div>
                  <span className="text-sm font-medium text-gray-300 group-hover:text-indigo-300 transition-colors">{rec}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};