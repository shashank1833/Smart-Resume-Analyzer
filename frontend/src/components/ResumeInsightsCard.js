import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Badge } from './ui/badge';
import { 
  CheckCircle, AlertCircle, TrendingUp, Target, Lightbulb, 
  Eye, MessageSquare, FileText, Zap
} from 'lucide-react';

/**
 * ResumeInsightsCard - Replaces ATSScoreCard
 * Shows communication insights instead of arbitrary scores
 */
export const ResumeInsightsCard = ({ communicationInsights }) => {
  if (!communicationInsights) return null;

  const { 
    clearly_communicates = [], 
    unclear_or_missing = [], 
    recruiter_impressions = {},
    communication_strengths = [],
    improvement_areas = [],
    overall_assessment = {}
  } = communicationInsights;

  const getEffectivenessColor = (effectiveness) => {
    if (effectiveness === 'Highly Effective') return 'text-green-400 bg-green-500/20 border-green-500/30';
    if (effectiveness === 'Moderately Effective') return 'text-yellow-400 bg-yellow-500/20 border-yellow-500/30';
    return 'text-red-400 bg-red-500/20 border-red-500/30';
  };

  const getEffectivenessIcon = (effectiveness) => {
    if (effectiveness === 'Highly Effective') return <CheckCircle className="w-5 h-5" />;
    if (effectiveness === 'Moderately Effective') return <AlertCircle className="w-5 h-5" />;
    return <AlertCircle className="w-5 h-5" />;
  };

  return (
    <Card className="backdrop-blur-xl bg-black/60 border-gray-900 hover:border-indigo-500/50 shadow-xl hover:shadow-2xl hover:shadow-indigo-500/20 transition-all duration-300 overflow-hidden" data-testid="resume-insights-card">
      <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-indigo-500/10 to-purple-500/10 rounded-full -mr-16 -mt-16"></div>
      
      <CardHeader className="relative bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-indigo-500/10 border-b border-gray-800">
        <CardTitle className="flex items-center font-heading text-white">
          <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center mr-3 shadow-lg">
            <Eye className="w-5 h-5 text-white" />
          </div>
          Resume Insights
        </CardTitle>
        <CardDescription className="ml-13 text-gray-400">
          How recruiters will likely perceive your resume
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6 pt-6">
        {/* Overall Assessment */}
        {overall_assessment && (
          <div className="text-center pb-6 border-b border-dashed border-gray-800">
            <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border ${getEffectivenessColor(overall_assessment.effectiveness)}`}>
              {getEffectivenessIcon(overall_assessment.effectiveness)}
              <span className="font-semibold">{overall_assessment.effectiveness || 'Assessment Pending'}</span>
            </div>
            <p className="text-sm text-gray-400 mt-3 max-w-xs mx-auto">
              {overall_assessment.summary || 'Analyzing your resume communication effectiveness...'}
            </p>
          </div>
        )}

        {/* What Resume Communicates Well */}
        {clearly_communicates.length > 0 && (
          <div className="space-y-3">
            <h4 className="font-semibold text-sm flex items-center gap-2 text-green-400">
              <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                <CheckCircle className="w-4 h-4 text-white" />
              </div>
              Clearly Communicates ({clearly_communicates.length})
            </h4>
            <div className="space-y-2">
              {clearly_communicates.slice(0, 4).map((item, idx) => (
                <div 
                  key={idx} 
                  className="p-3 bg-green-500/10 rounded-lg border border-green-500/20 hover:border-green-500/40 transition-all"
                  data-testid={`insight-clear-${idx}`}
                >
                  <div className="flex items-start gap-2">
                    <Badge className="bg-green-500/20 text-green-300 border-green-500/30 text-xs">
                      {item.confidence || 'verified'}
                    </Badge>
                    <div>
                      <p className="text-sm font-medium text-white">{item.area}</p>
                      <p className="text-xs text-gray-400 mt-1">{item.message}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Areas Needing Attention */}
        {unclear_or_missing.length > 0 && (
          <div className="space-y-3">
            <h4 className="font-semibold text-sm flex items-center gap-2 text-amber-400">
              <div className="w-6 h-6 bg-amber-500 rounded-full flex items-center justify-center">
                <Lightbulb className="w-4 h-4 text-white" />
              </div>
              Areas to Strengthen ({unclear_or_missing.length})
            </h4>
            <div className="space-y-2">
              {unclear_or_missing.slice(0, 4).map((item, idx) => (
                <div 
                  key={idx} 
                  className="p-3 bg-amber-500/10 rounded-lg border border-amber-500/20 hover:border-amber-500/40 transition-all"
                  data-testid={`insight-improve-${idx}`}
                >
                  <p className="text-sm font-medium text-white">{item.area}</p>
                  <p className="text-xs text-gray-400 mt-1">{item.issue}</p>
                  <p className="text-xs text-amber-300 mt-2 flex items-start gap-1">
                    <Zap className="w-3 h-3 mt-0.5 flex-shrink-0" />
                    {item.suggestion}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recruiter Impression */}
        {recruiter_impressions && recruiter_impressions.overall_impression && (
          <div className="space-y-3 bg-indigo-500/10 p-4 rounded-xl border border-indigo-500/30">
            <h4 className="font-semibold text-sm flex items-center text-indigo-400">
              <div className="w-6 h-6 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center mr-2">
                <MessageSquare className="w-4 h-4 text-white" />
              </div>
              Recruiter's Likely Impression
            </h4>
            <p className="text-sm text-gray-300">
              {recruiter_impressions.overall_impression}
            </p>
            {recruiter_impressions.scan_time_estimate && (
              <p className="text-xs text-indigo-300/70">
                Estimated initial scan time: {recruiter_impressions.scan_time_estimate}
              </p>
            )}
          </div>
        )}

        {/* Communication Strengths */}
        {communication_strengths.length > 0 && (
          <div className="space-y-2">
            <h4 className="font-semibold text-sm flex items-center gap-2 text-white">
              <Target className="w-4 h-4 text-indigo-400" />
              Your Strengths
            </h4>
            <div className="flex flex-wrap gap-2">
              {communication_strengths.map((strength, idx) => (
                <Badge 
                  key={idx}
                  className="bg-indigo-500/20 text-indigo-300 border-indigo-500/30"
                >
                  {strength}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
