import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { Navbar } from "./components/Navbar";
import { LandingPage } from "./pages/LandingPage";
import { AuthPage } from "./pages/AuthPage";
import { ForgotPasswordPage } from "./pages/ForgotPasswordPage";
import { Dashboard } from "./pages/Dashboard";
import { ResumeAnalysisPage } from "./pages/ResumeAnalysisPage";
import { JobsPage } from "./pages/JobsPage";
import { JobMatchPage } from "./pages/JobMatchPage";
import { AnalyticsPage } from "./pages/AnalyticsPage";
import { VersionControlPage } from "./pages/VersionControlPage";
import { BulkMatchingPage } from "./pages/BulkMatchingPage";
import { ResumeComparison } from "./pages/ResumeComparison";
import { ProfilePage } from "./pages/ProfilePage";
import { SkillGapPage } from "./pages/SkillGapPage";
import { ATSScorePage } from "./pages/ATSScorePage";
import { SuggestionsPage } from "./pages/SuggestionsPage";
import { CareerAdvisorPage } from "./pages/CareerAdvisorPage";
import { LearningRoadmapPage } from "./pages/LearningRoadmapPage";
import { MockInterviewPage } from "./pages/MockInterviewPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { Toaster } from "./components/ui/sonner";

function App() {
  return (
    <GoogleOAuthProvider clientId={process.env.REACT_APP_GOOGLE_CLIENT_ID || ''}>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <div className="App">
              <Navbar />
              <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/resume/:id"
                element={
                  <ProtectedRoute>
                    <ResumeAnalysisPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/jobs"
                element={
                  <ProtectedRoute>
                    <JobsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/match/:id"
                element={
                  <ProtectedRoute>
                    <JobMatchPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/analytics"
                element={
                  <ProtectedRoute>
                    <AnalyticsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/versions/:id"
                element={
                  <ProtectedRoute>
                    <VersionControlPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/bulk-match"
                element={
                  <ProtectedRoute>
                    <BulkMatchingPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/compare"
                element={
                  <ProtectedRoute>
                    <ResumeComparison />
                  </ProtectedRoute>
                }
              />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/skill-gap/:id"
                element={
                  <ProtectedRoute>
                    <SkillGapPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/ats-score/:id"
                element={
                  <ProtectedRoute>
                    <ATSScorePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/suggestions/:id"
                element={
                  <ProtectedRoute>
                    <SuggestionsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/career-advisor"
                element={
                  <ProtectedRoute>
                    <CareerAdvisorPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/roadmap"
                element={
                  <ProtectedRoute>
                    <LearningRoadmapPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/mock-interview"
                element={
                  <ProtectedRoute>
                    <MockInterviewPage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
            <Toaster />
          </div>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
    </GoogleOAuthProvider>
  );
}

export default App;