from prometheus_client import Counter, Histogram, Gauge, generate_latest, CONTENT_TYPE_LATEST
from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.types import ASGIApp
import time

# Prometheus metrics
REQUEST_COUNT = Counter(
    'http_requests_total',
    'Total HTTP requests',
    ['method', 'endpoint', 'status_code']
)

REQUEST_DURATION = Histogram(
    'http_request_duration_seconds',
    'HTTP request latency',
    ['method', 'endpoint']
)

ACTIVE_REQUESTS = Gauge(
    'http_requests_active',
    'Number of active HTTP requests'
)

RESUME_UPLOADS = Counter(
    'resume_uploads_total',
    'Total resume uploads',
    ['status']
)

RESUME_ANALYSIS = Counter(
    'resume_analysis_total',
    'Total resume analyses',
    ['status']
)

JOB_MATCHES = Counter(
    'job_matches_total',
    'Total job matches performed',
    ['status']
)

BULK_MATCHES = Counter(
    'bulk_matches_total',
    'Total bulk match sessions',
    ['status']
)

ATS_SCORE_DISTRIBUTION = Histogram(
    'ats_score_distribution',
    'Distribution of ATS scores',
    buckets=[0, 20, 40, 60, 70, 80, 90, 100]
)

MATCH_SCORE_DISTRIBUTION = Histogram(
    'match_score_distribution',
    'Distribution of job match scores',
    buckets=[0, 20, 40, 60, 70, 80, 90, 100]
)

class MetricsMiddleware(BaseHTTPMiddleware):
    """Middleware for collecting Prometheus metrics"""
    
    def __init__(self, app: ASGIApp):
        super().__init__(app)
    
    async def dispatch(self, request: Request, call_next):
        # Skip metrics for /metrics endpoint itself
        if request.url.path == '/metrics':
            return await call_next(request)
        
        # Track active requests
        ACTIVE_REQUESTS.inc()
        
        # Record request start time
        start_time = time.time()
        
        try:
            response: Response = await call_next(request)
            
            # Record metrics
            duration = time.time() - start_time
            
            REQUEST_COUNT.labels(
                method=request.method,
                endpoint=request.url.path,
                status_code=response.status_code
            ).inc()
            
            REQUEST_DURATION.labels(
                method=request.method,
                endpoint=request.url.path
            ).observe(duration)
            
            return response
            
        finally:
            ACTIVE_REQUESTS.dec()

def metrics_endpoint():
    """Generate Prometheus metrics endpoint"""
    return Response(content=generate_latest(), media_type=CONTENT_TYPE_LATEST)
