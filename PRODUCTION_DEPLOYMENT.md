# 🚀 Production Deployment Guide

## Prerequisites

- Kubernetes cluster (GKE, EKS, AKS, or on-premise)
- kubectl configured with cluster access
- Docker registry (Docker Hub, GCR, ECR, or private)
- Domain name with DNS access
- SSL certificate (or cert-manager for automatic Let's Encrypt)

---

## Step 1: Build Docker Images (10 minutes)

```bash
# 1. Build backend
cd backend
docker build -t your-registry/resume-backend:v2.0 .
docker push your-registry/resume-backend:v2.0

# 2. Build frontend
cd ../frontend
docker build -t your-registry/resume-frontend:v2.0 .
docker push your-registry/resume-frontend:v2.0
```

---

## Step 2: Configure Secrets (5 minutes)

### Generate JWT Secret
```bash
openssl rand -hex 32
# Output: b533ae798fc6f1e23411798b904d9fde2bee535b15134e7230a2aa8ca4d9eccd
```

### Update Kubernetes Secrets
Edit `k8s/production-deployment.yaml`:

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: backend-secrets
  namespace: resume-screening
type: Opaque
stringData:
  # MongoDB Connection
  MONGO_URL: "mongodb+srv://username:password@cluster.mongodb.net/resume_db?retryWrites=true&w=majority"
  
  # JWT Secret (generated above)
  JWT_SECRET: "b533ae798fc6f1e23411798b904d9fde2bee535b15134e7230a2aa8ca4d9eccd"
  
  # AI Service Key
  AI_SERVICE_KEY: "your-actual-ai-api-key"
  
  # Optional APIs (leave blank if not using)
  JSEARCH_API_KEY: ""
  SENDGRID_API_KEY: ""
```

### Update ConfigMap
Edit domain in `k8s/production-deployment.yaml`:

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: backend-config
data:
  CORS_ORIGINS: "https://your-domain.com,https://www.your-domain.com"
```

---

## Step 3: Update Ingress Configuration (2 minutes)

Edit `k8s/production-deployment.yaml`:

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: resume-screening-ingress
spec:
  rules:
  - host: api.your-domain.com    # ← Change this
  - host: your-domain.com         # ← Change this
  - host: www.your-domain.com     # ← Change this
```

---

## Step 4: Deploy to Kubernetes (3 minutes)

```bash
# 1. Create namespace and deploy
kubectl apply -f k8s/production-deployment.yaml

# 2. Check deployment status
kubectl get pods -n resume-screening

# Expected output:
# NAME                        READY   STATUS    RESTARTS   AGE
# backend-xxxxxxxxxx-xxxxx    1/1     Running   0          2m
# backend-xxxxxxxxxx-xxxxx    1/1     Running   0          2m
# frontend-xxxxxxxxxx-xxxxx   1/1     Running   0          2m
# frontend-xxxxxxxxxx-xxxxx   1/1     Running   0          2m
# redis-xxxxxxxxxx-xxxxx      1/1     Running   0          2m

# 3. Check services
kubectl get svc -n resume-screening

# 4. Check ingress
kubectl get ingress -n resume-screening
```

---

## Step 5: Configure DNS (5 minutes)

Point your domains to the ingress IP:

```bash
# Get ingress IP
kubectl get ingress -n resume-screening
# NAME                        HOSTS                                  ADDRESS         PORTS
# resume-screening-ingress    api.your-domain.com,your-domain.com    35.123.45.67    80, 443

# Add DNS A records:
# api.your-domain.com  →  35.123.45.67
# your-domain.com      →  35.123.45.67
# www.your-domain.com  →  35.123.45.67
```

---

## Step 6: Verify Deployment (5 minutes)

### Test Backend
```bash
# Health check
curl https://api.your-domain.com/api/health

# Expected response:
# {"status":"healthy","version":"2.0.0","timestamp":"2026-01-24T13:00:00Z"}

# Metrics endpoint
curl https://api.your-domain.com/api/metrics-backend | head -20
```

### Test Frontend
```bash
# Open in browser
open https://your-domain.com

# Should load landing page
# Navigate to /auth and test registration
```

### Test End-to-End Flow
1. **Register User**: Go to `/auth` → Register with email/password
2. **Login**: Login with credentials
3. **Upload Resume**: Upload a PDF resume
4. **Analyze**: Click "Analyze" button
5. **Match Jobs**: Search and match jobs
6. **Check Analytics**: Visit `/analytics` page

---

## Step 7: Set Up Monitoring (Optional, 10 minutes)

```bash
# Deploy Prometheus + Grafana
kubectl apply -f monitoring/kubernetes-deployment.yaml

# Access Grafana
kubectl port-forward -n monitoring svc/grafana 3000:3000

# Open http://localhost:3000
# Login: admin / admin123
# Import dashboard: Upload monitoring/grafana-dashboard.json
```

---

## Production Checklist

### Before Going Live:
- [ ] JWT_SECRET changed to secure random value
- [ ] MongoDB connection string updated
- [ ] AI service API key configured
- [ ] CORS_ORIGINS set to actual domains
- [ ] DNS A records configured
- [ ] SSL/TLS certificates configured (cert-manager or manual)
- [ ] Tested all critical user flows
- [ ] Monitoring stack deployed (optional)
- [ ] Backup strategy for MongoDB
- [ ] Resource limits configured in deployment YAML

### Post-Deployment:
- [ ] Monitor logs for errors
  ```bash
  kubectl logs -f deployment/backend -n resume-screening
  kubectl logs -f deployment/frontend -n resume-screening
  ```
- [ ] Check metrics in Grafana
- [ ] Test rate limiting (if Redis deployed)
- [ ] Verify email notifications (if SendGrid configured)
- [ ] Monitor resource usage
  ```bash
  kubectl top pods -n resume-screening
  ```

---

## Scaling

### Horizontal Scaling
```bash
# Scale backend
kubectl scale deployment backend -n resume-screening --replicas=4

# Scale frontend
kubectl scale deployment frontend -n resume-screening --replicas=3
```

### Auto-Scaling (Optional)
```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: backend-hpa
  namespace: resume-screening
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: backend
  minReplicas: 2
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
```

---

## Rollback Strategy

```bash
# If something goes wrong, rollback
kubectl rollout undo deployment/backend -n resume-screening
kubectl rollout undo deployment/frontend -n resume-screening

# Check rollout status
kubectl rollout status deployment/backend -n resume-screening
```

---

## Troubleshooting

### Pods not starting
```bash
# Check pod status
kubectl describe pod <pod-name> -n resume-screening

# Check logs
kubectl logs <pod-name> -n resume-screening

# Common issues:
# - Image pull errors: Check registry credentials
# - CrashLoopBackOff: Check environment variables
# - Secrets not found: Apply secrets first
```

### Database connection issues
```bash
# Test MongoDB connection
kubectl exec -it <backend-pod> -n resume-screening -- python -c "
from motor.motor_asyncio import AsyncIOMotorClient
import asyncio
import os
async def test():
    client = AsyncIOMotorClient(os.environ['MONGO_URL'])
    await client.admin.command('ping')
    print('Connected!')
asyncio.run(test())
"
```

### Ingress not routing
```bash
# Check ingress controller
kubectl get pods -n ingress-nginx

# Check ingress configuration
kubectl describe ingress resume-screening-ingress -n resume-screening

# Test direct service access
kubectl port-forward svc/backend-service 8001:8001 -n resume-screening
curl http://localhost:8001/api/health
```

---

## Maintenance

### Update Application
```bash
# Build new version
docker build -t your-registry/resume-backend:v2.1 .
docker push your-registry/resume-backend:v2.1

# Update deployment
kubectl set image deployment/backend backend=your-registry/resume-backend:v2.1 -n resume-screening

# Monitor rollout
kubectl rollout status deployment/backend -n resume-screening
```

### Database Backup
```bash
# For MongoDB Atlas: Automatic backups configured
# For self-hosted MongoDB:
kubectl exec -it <mongodb-pod> -- mongodump --out=/backup
```

---

## Cost Optimization

1. **Right-size pods**: Adjust resource requests/limits based on actual usage
2. **Use spot instances**: For non-critical workloads
3. **Enable cluster autoscaling**: Scale down during off-hours
4. **Use CDN**: For frontend static assets
5. **Cache responses**: Implement Redis caching

---

## Security Hardening

1. **Network Policies**: Restrict pod-to-pod communication
2. **Pod Security**: Use security contexts and non-root users
3. **Secrets Management**: Use external secrets manager (Vault, AWS Secrets Manager)
4. **Regular Updates**: Keep images and dependencies updated
5. **Rate Limiting**: Ensure Redis is deployed for distributed rate limiting

---

## Support

For issues or questions:
- Check logs: `kubectl logs -f deployment/backend -n resume-screening`
- Review metrics: Grafana dashboard
- Check deployment status: `kubectl get all -n resume-screening`

**Deployment Complete!** 🎉

Your AI Resume Screening System is now live at:
- Frontend: https://your-domain.com
- API: https://api.your-domain.com
- Metrics: https://api.your-domain.com/api/metrics-backend
