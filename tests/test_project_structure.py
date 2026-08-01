import pytest
from datetime import datetime, timezone


class TestProjectStructure:
    """Test that project structure is correct"""

    def test_backend_directory_exists(self):
        import os
        backend_dir = os.path.join(os.path.dirname(__file__), '..', 'backend')
        assert os.path.isdir(backend_dir)

    def test_frontend_directory_exists(self):
        import os
        frontend_dir = os.path.join(os.path.dirname(__file__), '..', 'frontend')
        assert os.path.isdir(frontend_dir)

    def test_server_py_exists(self):
        import os
        server_path = os.path.join(os.path.dirname(__file__), '..', 'backend', 'server.py')
        assert os.path.isfile(server_path)

    def test_requirements_txt_exists(self):
        import os
        req_path = os.path.join(os.path.dirname(__file__), '..', 'backend', 'requirements.txt')
        assert os.path.isfile(req_path)

    def test_package_json_exists(self):
        import os
        pkg_path = os.path.join(os.path.dirname(__file__), '..', 'frontend', 'package.json')
        assert os.path.isfile(pkg_path)

    def test_docker_compose_exists(self):
        import os
        dc_path = os.path.join(os.path.dirname(__file__), '..', 'docker-compose.yml')
        assert os.path.isfile(dc_path)

    def test_env_example_exists(self):
        import os
        env_path = os.path.join(os.path.dirname(__file__), '..', 'backend', '.env.example')
        assert os.path.isfile(env_path)


class TestAPIEndpoints:
    """Test that all required API endpoints exist in server.py"""

    def _read_server(self):
        import os
        server_path = os.path.join(os.path.dirname(__file__), '..', 'backend', 'server.py')
        with open(server_path, 'r') as f:
            return f.read()

    def test_auth_endpoints_exist(self):
        server = self._read_server()
        assert '/auth/register' in server
        assert '/auth/login' in server
        assert '/auth/me' in server
        assert '/auth/profile' in server
        assert '/auth/change-password' in server
        assert '/auth/forgot-password' in server
        assert '/auth/reset-password' in server

    def test_resume_endpoints_exist(self):
        server = self._read_server()
        assert '/resumes/upload' in server
        assert '/resumes/replace/' in server
        assert '/resumes/{resume_id}' in server
        assert '/resumes/{resume_id}/analyze' in server
        assert '/resumes/{resume_id}/update' in server
        assert '/resumes/{resume_id}/export/report' in server
        assert '/resumes/{resume_id}/export/pdf' in server
        assert '/resumes/{resume_id}/skill-gap' in server
        assert '/resumes/{resume_id}/rewrite' in server
        assert '/resumes/{resume_id}/optimize-keywords' in server
        assert '/resumes/{resume_id}/ats-analysis' in server
        assert '/resumes/{resume_id}/suggestions' in server

    def test_job_endpoints_exist(self):
        server = self._read_server()
        assert '/jobs/search' in server
        assert '/jobs/align' in server
        assert '/jobs/match' in server
        assert '/jobs/bulk-match' in server

    def test_version_control_endpoints_exist(self):
        server = self._read_server()
        assert '/resumes/{resume_id}/versions' in server
        assert '/resumes/versions/{version_id}' in server
        assert '/resumes/versions/compare' in server

    def test_health_endpoint_exists(self):
        server = self._read_server()
        assert '/health' in server

    def test_matches_uses_correct_collection(self):
        server = self._read_server()
        assert 'job_alignments.find' in server

    def test_career_advisor_endpoints_exist(self):
        server = self._read_server()
        assert '/career/conversations' in server
        assert '/career/conversations/{conversation_id}' in server
        assert '/career/conversations/{conversation_id}/messages' in server

    def test_roadmap_endpoints_exist(self):
        server = self._read_server()
        assert '/roadmaps/generate' in server
        assert '/roadmaps' in server
        assert '/roadmaps/{roadmap_id}' in server
        assert '/roadmaps/{roadmap_id}/progress' in server

    def test_interview_endpoints_exist(self):
        server = self._read_server()
        assert '/interviews/start' in server
        assert '/interviews' in server
        assert '/interviews/{session_id}' in server
        assert '/interviews/{session_id}/answer' in server
        assert '/interviews/{session_id}/finish' in server


class TestFrontendPages:
    """Test that all required frontend pages exist"""

    def _list_pages(self):
        import os
        pages_dir = os.path.join(os.path.dirname(__file__), '..', 'frontend', 'src', 'pages')
        return [f for f in os.listdir(pages_dir) if f.endswith('.js')]

    def test_all_pages_exist(self):
        pages = self._list_pages()
        required = [
            'LandingPage.js',
            'AuthPage.js',
            'Dashboard.js',
            'ResumeAnalysisPage.js',
            'JobsPage.js',
            'JobMatchPage.js',
            'AnalyticsPage.js',
            'VersionControlPage.js',
            'BulkMatchingPage.js',
            'ResumeComparison.js',
            'ProfilePage.js',
            'ForgotPasswordPage.js',
            'SkillGapPage.js',
            'ATSScorePage.js',
            'SuggestionsPage.js',
            'CareerAdvisorPage.js',
            'LearningRoadmapPage.js',
            'MockInterviewPage.js',
            'NotFoundPage.js'
        ]
        for page in required:
            assert page in pages, f"Missing page: {page}"


class TestFrontendRouting:
    """Test that App.js has all required routes"""

    def _read_app(self):
        import os
        app_path = os.path.join(os.path.dirname(__file__), '..', 'frontend', 'src', 'App.js')
        with open(app_path, 'r') as f:
            return f.read()

    def test_all_routes_exist(self):
        app = self._read_app()
        routes = [
            'path="/"',
            'path="/auth"',
            'path="/dashboard"',
            'path="/resume/:id"',
            'path="/jobs"',
            'path="/match/:id"',
            'path="/analytics"',
            'path="/versions/:id"',
            'path="/bulk-match"',
            'path="/compare"',
            'path="/forgot-password"',
            'path="/profile"',
            'path="/skill-gap/:id"',
            'path="/ats-score/:id"',
            'path="/suggestions/:id"',
            'path="/career-advisor"',
            'path="/roadmap"',
            'path="/mock-interview"',
            'path="*"'
        ]
        for route in routes:
            assert route in app, f"Missing route: {route}"


class TestBackendServices:
    """Test that backend services exist and are complete"""

    def test_services_exist(self):
        import os
        services_dir = os.path.join(os.path.dirname(__file__), '..', 'backend', 'services')
        required = [
            'alignment_engine.py',
            'analytics_tracker.py',
            'cache_service.py',
            'matching_algorithm.py',
            'resume_insights.py',
            'version_control.py',
            'ats_engine.py',
            'resume_parser.py',
            'career_advisor.py',
            'learning_roadmap.py',
            'mock_interview.py',
            'llm_client.py'
        ]
        for service in required:
            path = os.path.join(services_dir, service)
            assert os.path.isfile(path), f"Missing service: {service}"

    def test_middleware_exists(self):
        import os
        middleware_dir = os.path.join(os.path.dirname(__file__), '..', 'backend', 'middleware')
        required = [
            'logging_middleware.py',
            'metrics.py',
            'rate_limit.py'
        ]
        for mw in required:
            path = os.path.join(middleware_dir, mw)
            assert os.path.isfile(path), f"Missing middleware: {mw}"

    def test_utils_exist(self):
        import os
        utils_dir = os.path.join(os.path.dirname(__file__), '..', 'backend', 'utils')
        required = ['pdf_extractor.py', 'docx_extractor.py', 'pdf_generator.py']
        for util in required:
            path = os.path.join(utils_dir, util)
            assert os.path.isfile(path), f"Missing util: {util}"
