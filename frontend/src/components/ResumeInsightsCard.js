import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Badge } from './ui/badge';
import {
  CheckCircle, AlertCircle, TrendingUp, Target, Lightbulb,
  Eye, MessageSquare, FileText, Zap
} from 'lucide-react';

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
    if (effectiveness === 'Highly Effective') return 'text-green-700 bg-green-50 border-green-200';
    if (effectiveness === 'Moderately Effective') return 'text-yellow-700 bg-yellow-50 border-yellow-200';
    return 'text-red-700 bg-red-50 border-red-200';
  };

  const getEffectivenessIcon = (effectiveness) => {
    if (effectiveness === 'Highly Effective') return <CheckCircle className="w-5 h-5" />;
    if (effectiveness === 'Moderately Effective') return <AlertCircle className="w-5 h-5" />;
    return <AlertCircle className="w-5 h-5" />;
  };

  return (
    <Card className="bg-white border border-cream-200/60 shadow-soft overflow-hidden" data-testid="resume-insights-card">
      <CardHeader className="border-b border-cream-200">
        <CardTitle className="flex items-center font-heading text-bark-800">
          <div className="w-10 h-10 bg-bark-800 rounded-lg flex items-center justify-center mr-3">
            <Eye className="w-5 h-5 text-cream-100" />
          </div>
          Resume Insights
        </CardTitle>
        <CardDescription className="ml-13 text-bark-400">
          How recruiters will likely perceive your resume
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6 pt-6">
        {/* Overall Assessment */}
        {overall_assessment && (
          <div className="text-center pb-6 border-b border-dashed border-cream-200">
            <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border ${getEffectivenessColor(overall_assessment.effectiveness)}`}>
              {getEffectivenessIcon(overall_assessment.effectiveness)}
              <span className="font-semibold">{overall_assessment.effectiveness || 'Assessment Pending'}</span>
            </div>
            <p className="text-sm text-bark-400 mt-3 max-w-xs mx-auto">
              {overall_assessment.summary || 'Analyzing your resume communication effectiveness...'}
            </p>
          </div>
        )}

        {/* What Resume Communicates Well */}
        {clearly_communicates.length > 0 && (
          <div className="space-y-3">
            <h4 className="font-semibold text-sm flex items-center gap-2 text-green-700">
              <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle className="w-4 h-4 text-green-600" />
              </div>
              Clearly Communicates ({clearly_communicates.length})
            </h4>
            <div className="space-y-2">
              {clearly_communicates.slice(0, 4).map((item, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-green-50 rounded-lg border border-green-200 hover:border-green-300 transition-all"
                  data-testid={`insight-clear-${idx}`}
                >
                  <div className="flex items-start gap-2">
                    <Badge className="bg-green-100 text-green-700 border-green-200 text-xs">
                      {item.confidence || 'verified'}
                    </Badge>
                    <div>
                      <p className="text-sm font-medium text-bark-800">{item.area}</p>
                      <p className="text-xs text-bark-400 mt-1">{item.message}</p>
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
            <h4 className="font-semibold text-sm flex items-center gap-2 text-yellow-700">
              <div className="w-6 h-6 bg-yellow-100 rounded-full flex items-center justify-center">
                <Lightbulb className="w-4 h-4 text-yellow-600" />
              </div>
              Areas to Strengthen ({unclear_or_missing.length})
            </h4>
            <div className="space-y-2">
              {unclear_or_missing.slice(0, 4).map((item, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-yellow-50 rounded-lg border border-yellow-200 hover:border-yellow-300 transition-all"
                  data-testid={`insight-improve-${idx}`}
                >
                  <p className="text-sm font-medium text-bark-800">{item.area}</p>
                  <p className="text-xs text-bark-400 mt-1">{item.issue}</p>
                  <p className="text-xs text-yellow-700 mt-2 flex items-start gap-1">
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
          <div className="space-y-3 bg-cream-50 p-4 rounded-xl border border-cream-200">
            <h4 className="font-semibold text-sm flex items-center text-bark-700">
              <div className="w-6 h-6 bg-bark-800 rounded-full flex items-center justify-center mr-2">
                <MessageSquare className="w-4 h-4 text-cream-100" />
              </div>
              Recruiter's Likely Impression
            </h4>
            <p className="text-sm text-bark-600">
              {recruiter_impressions.overall_impression}
            </p>
            {recruiter_impressions.scan_time_estimate && (
              <p className="text-xs text-bark-400">
                Estimated initial scan time: {recruiter_impressions.scan_time_estimate}
              </p>
            )}
          </div>
        )}

        {/* Communication Strengths */}
        {communication_strengths.length > 0 && (
          <div className="space-y-2">
            <h4 className="font-semibold text-sm flex items-center gap-2 text-bark-800">
              <Target className="w-4 h-4 text-bark-600" />
              Your Strengths
            </h4>
            <div className="flex flex-wrap gap-2">
              {communication_strengths.map((strength, idx) => (
                <Badge
                  key={idx}
                  className="bg-cream-100 text-bark-600 border-cream-300"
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
