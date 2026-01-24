# Monitoring Setup Guide

## 📊 Monitoring Stack Overview

The AI Resume Screening System includes production-grade monitoring using:
- **Prometheus**: Metrics collection and storage
- **Grafana**: Visualization and dashboards
- **Structured Logging**: JSON-formatted logs for easy parsing

## Metrics Collected

### HTTP Metrics
- `http_requests_total`: Total HTTP requests by method, endpoint, status
- `http_request_duration_seconds`: Request latency histogram
- `http_requests_active`: Current active requests

### Business Metrics
- `resume_uploads_total`: Resume upload attempts (success/failed)
- `resume_analysis_total`: Resume analysis operations
- `job_matches_total`: Job matching operations
- `bulk_matches_total`: Bulk matching sessions
- `ats_score_distribution`: Distribution of ATS scores
- `match_score_distribution`: Distribution of match scores

## Quick Start

### Option 1: Kubernetes Deployment (Recommended)

```bash
# Deploy monitoring stack
kubectl apply -f monitoring/kubernetes-deployment.yaml

# Check deployment status
kubectl get pods -n monitoring

# Access Grafana
kubectl port-forward -n monitoring svc/grafana 3000:3000

# Access Prometheus
kubectl port-forward -n monitoring svc/prometheus 9090:9090
```

### Option 2: Docker Compose

```yaml
# docker-compose-monitoring.yml
version: '3.8'

services:
  prometheus:
    image: prom/prometheus:latest
    volumes:
      - ./monitoring/prometheus.yml:/etc/prometheus/prometheus.yml
      - prometheus-data:/prometheus
    ports:
      - "9090:9090"
    command:
      - '--config.file=/etc/prometheus/prometheus.yml'
      - '--storage.tsdb.path=/prometheus'

  grafana:
    image: grafana/grafana:latest
    ports:
      - "3001:3000"  # Use 3001 to avoid conflict with frontend
    environment:
      - GF_SECURITY_ADMIN_USER=admin
      - GF_SECURITY_ADMIN_PASSWORD=admin123
    volumes:
      - grafana-data:/var/lib/grafana
    depends_on:
      - prometheus

volumes:
  prometheus-data:
  grafana-data:
```

Run with:
```bash
docker-compose -f docker-compose-monitoring.yml up -d
```

### Option 3: Local Installation

#### Install Prometheus

```bash
# macOS
brew install prometheus

# Linux
wget https://github.com/prometheus/prometheus/releases/download/v2.45.0/prometheus-2.45.0.linux-amd64.tar.gz
tar xvfz prometheus-*.tar.gz
cd prometheus-*
./prometheus --config.file=monitoring/prometheus.yml
```

#### Install Grafana

```bash
# macOS
brew install grafana
brew services start grafana

# Linux
sudo apt-get install -y grafana
sudo systemctl start grafana-server
```

## Grafana Dashboard Setup

1. **Access Grafana**: `http://localhost:3000` (or your Grafana URL)
2. **Login**: Default credentials are `admin/admin123`
3. **Add Prometheus Data Source**:
   - Go to Configuration → Data Sources
   - Click "Add data source"
   - Select "Prometheus"
   - URL: `http://prometheus:9090` (or `http://localhost:9090`)
   - Click "Save & Test"

4. **Import Dashboard**:
   - Go to Dashboards → Import
   - Upload `monitoring/grafana-dashboard.json`
   - Select the Prometheus data source
   - Click "Import"

## Viewing Metrics

### Access Metrics Endpoint
```bash
# View raw metrics from backend
curl http://localhost:8001/metrics

# Or via backend URL
curl https://your-domain.com/metrics
```

### Query Examples in Prometheus

```promql
# Request rate
rate(http_requests_total[5m])

# Average request duration
rate(http_request_duration_seconds_sum[5m]) 
  / rate(http_request_duration_seconds_count[5m])

# Error rate
sum(rate(http_requests_total{status_code=~"5.."}[5m])) 
  / sum(rate(http_requests_total[5m]))

# Resume uploads per minute
rate(resume_uploads_total{status="success"}[1m]) * 60

# ATS score p95
histogram_quantile(0.95, rate(ats_score_distribution_bucket[5m]))
```

## Alert Rules (Optional)

Create `alert_rules.yml`:

```yaml
groups:
  - name: resume_screening_alerts
    interval: 30s
    rules:
      - alert: HighErrorRate
        expr: sum(rate(http_requests_total{status_code=~"5.."}[5m])) / sum(rate(http_requests_total[5m])) > 0.05
        for: 5m
        labels:
          severity: critical
        annotations:
          summary: "High error rate detected"
          description: "Error rate is {{ $value | humanizePercentage }}"

      - alert: SlowRequests
        expr: histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m])) > 5
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "Slow request detected"
          description: "95th percentile latency is {{ $value }}s"

      - alert: HighResumeUploadFailureRate
        expr: rate(resume_uploads_total{status="failed"}[5m]) / rate(resume_uploads_total[5m]) > 0.1
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "High resume upload failure rate"
          description: "{{ $value | humanizePercentage }} of uploads are failing"
```

## Structured Logging

Logs are emitted in JSON format for easy parsing:

```json
{
  "timestamp": "2025-01-24 12:00:00,000",
  "level": "INFO",
  "logger": "server",
  "message": "Request completed: 200",
  "module": "server",
  "function": "dispatch",
  "line": 45,
  "request_id": "1234567890",
  "status_code": 200,
  "duration_ms": 123.45
}
```

### Log Aggregation

For production, consider using:
- **ELK Stack** (Elasticsearch, Logstash, Kibana)
- **Loki** (with Grafana)
- **CloudWatch** (AWS)
- **Cloud Logging** (GCP)

Example Loki configuration:
```yaml
# promtail-config.yml
server:
  http_listen_port: 9080

positions:
  filename: /tmp/positions.yaml

clients:
  - url: http://loki:3100/loki/api/v1/push

scrape_configs:
  - job_name: backend
    static_configs:
      - targets:
          - localhost
        labels:
          job: backend
          __path__: /var/log/supervisor/backend.*.log
```

## Troubleshooting

### Metrics not appearing
1. Check backend is running: `curl http://localhost:8001/health`
2. Check metrics endpoint: `curl http://localhost:8001/metrics`
3. Verify Prometheus scrape config in `prometheus.yml`
4. Check Prometheus targets: `http://localhost:9090/targets`

### Grafana shows "No Data"
1. Verify Prometheus data source is connected
2. Check Prometheus is scraping metrics successfully
3. Adjust time range in Grafana dashboard
4. Verify metrics exist in Prometheus: `http://localhost:9090/graph`

### Rate limiting not working
1. Check Redis is running: `redis-cli ping`
2. Check Redis URL in `.env`: `REDIS_URL=redis://localhost:6379/0`
3. Check logs for Redis connection errors

## Production Recommendations

1. **Security**:
   - Change default Grafana password
   - Use authentication for Prometheus
   - Secure metrics endpoint with API key
   - Use TLS for all connections

2. **Storage**:
   - Configure Prometheus retention: `--storage.tsdb.retention.time=30d`
   - Use remote storage for long-term metrics
   - Regularly backup Grafana dashboards

3. **High Availability**:
   - Run multiple Prometheus replicas
   - Use Thanos or Cortex for HA setup
   - Deploy Grafana with database backend (not SQLite)

4. **Cost Optimization**:
   - Adjust scrape intervals based on needs
   - Set appropriate metric retention periods
   - Use recording rules for expensive queries
