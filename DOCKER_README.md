# Yatrik Fleet Platform - Docker Guide

## Overview

This project uses **multi-stage Dockerfiles** for all backend services with three targets:
- **dev** - Development with hot reload and debugging
- **test** - Runs unit/integration tests
- **prod** - Production-optimized runtime

Each service has its own Dockerfile with these targets:
- `identity-service/Dockerfile`
- `gateway/Dockerfile`
- `fleet-service/Dockerfile`
- `trip-service/Dockerfile`
- `ledger-service/Dockerfile`
- `reporting-service/Dockerfile`

## Quick Start

### Prerequisites

1. **Docker** and **Docker Compose** installed
2. Copy environment template and configure:
   ```bash
   cp identity-service/.env.example identity-service/.env
   # Edit identity-service/.env with your values
   ```

### Development Environment

Start all services with hot reload and debug ports:

```bash
# From project root
docker-compose -f docker-compose.dev.yml up --build
```

**Services available at:**
- Gateway: http://localhost:8080
- Identity Service: http://localhost:8096 (debug: 5005)
- Fleet Service: http://localhost:8082 (debug: 5007)
- Trip Service: http://localhost:8083 (debug: 5008)
- Ledger Service: http://localhost:8084 (debug: 5009)
- Reporting Service: http://localhost:8085 (debug: 5010)
- Databases: localhost:5432-5435

**Debug ports:** Each service exposes port 5005 (mapped to 5005-5010 on host) for remote debugging.

### Production Environment

```bash
# Create production env file
cp identity-service/.env.example .env.prod
# Edit .env.prod with production values

# Deploy
docker-compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
```

### Running Tests

```bash
# Run all service tests in Docker
docker-compose -f docker-compose.test.yml up --build --abort-on-container-exit

# Check test results
docker-compose -f docker-compose.test.yml ps
```

## Dockerfile Targets

### Build Specific Target

```bash
# Build dev image (with source code for hot reload)
docker build --target dev -t identity-service:dev -f identity-service/Dockerfile .

# Build test image (runs tests during build)
docker build --target test -t identity-service:test -f identity-service/Dockerfile .

# Build production image
docker build --target prod -t identity-service:prod -f identity-service/Dockerfile .
```

### Target Details

| Target | Base Image | Purpose | Key Features |
|--------|------------|---------|--------------|
| `dev` | maven:3.9.8-eclipse-temurin-21-alpine | Development | Hot reload, debug port 5005, source volume mounts |
| `test` | maven:3.9.8-eclipse-temurin-21-alpine | CI/CD Testing | Runs `mvn test`, uses test databases, create-drop schema |
| `prod` | eclipse-temurin:21-jre-alpine | Production | Non-root user, health checks, JVM tuning, minimal size |

## Environment Variables

### Required for All Environments

```bash
# JWT Secret (must be 32+ chars for HS256)
JWT_SECRET=your-super-secret-jwt-key-at-least-32-chars-long

# Database Passwords
IDENTITY_DB_PASSWORD=secure_password
FLEET_DB_PASSWORD=secure_password
TRIP_DB_PASSWORD=secure_password
LEDGER_DB_PASSWORD=secure_password
```

### Optional (Production)

```bash
# Twilio WhatsApp
SMS_PROVIDER=twilio
TWILIO_ACCOUNT_SID=ACxxxxxxxx
TWILIO_AUTH_TOKEN=your_token
TWILIO_WHATSAPP_FROM_NUMBER=whatsapp:+14155238886

# SMTP Email
EMAIL_PROVIDER=smtp
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USERNAME=your-email@gmail.com
SMTP_PASSWORD=your-app-password
SMTP_FROM=noreply@yourdomain.com

# Cloudflare Turnstile (bot protection)
TURNSTILE_SECRET_KEY=your_turnstile_secret_key
```

## Docker Compose Files

| File | Purpose | Usage |
|------|---------|-------|
| `docker-compose.dev.yml` | Local development | `docker-compose -f docker-compose.dev.yml up --build` |
| `docker-compose.test.yml` | CI/CD testing | `docker-compose -f docker-compose.test.yml up --build --abort-on-container-exit` |
| `docker-compose.prod.yml` | Production deployment | `docker-compose -f docker-compose.prod.yml --env-file .env.prod up -d` |
| `infra/docker/docker-compose.yml` | Databases only | `cd infra/docker && docker-compose up -d` |

## Development Workflow

### Hot Reload

The `dev` target uses Spring Boot DevTools. When you modify source files on your host, they're mounted into the container and Spring Boot automatically restarts the application context.

```bash
# Start dev environment
docker-compose -f docker-compose.dev.yml up --build

# In another terminal, make changes to source files
# Spring Boot will auto-restart (check logs)
docker-compose -f docker-compose.dev.yml logs -f identity-service
```

### Remote Debugging

Each service exposes debug port 5005 (mapped to different host ports):

| Service | Host Debug Port |
|---------|----------------|
| Identity | 5005 |
| Gateway | 5006 |
| Fleet | 5007 |
| Trip | 5008 |
| Ledger | 5009 |
| Reporting | 5010 |

**VS Code launch.json:**
```json
{
  "type": "java",
  "name": "Debug Identity Service",
  "request": "attach",
  "hostName": "localhost",
  "port": 5005
}
```

### Running Individual Services

```bash
# Start only identity service and its database
docker-compose -f docker-compose.dev.yml up --build identity-db identity-service

# Start gateway with identity (required dependency)
docker-compose -f docker-compose.dev.yml up --build identity-db identity-service gateway
```

## Production Considerations

### Image Optimization

The `prod` target:
- Uses JRE-only base image (smaller than JDK)
- Runs as non-root user (UID 1001)
- Includes health checks
- JVM tuned for containers (`MaxRAMPercentage=75.0`)
- No build tools or source code in final image

### Security

```bash
# Scan images for vulnerabilities
docker scan identity-service:prod

# Run with read-only root filesystem (add to prod compose)
read_only: true
tmpfs:
  - /tmp
  - /var/tmp
```

### Resource Limits

Production compose includes resource limits:

```yaml
deploy:
  resources:
    limits:
      memory: 1G
    reservations:
      memory: 512M
```

Adjust based on your infrastructure.

## Troubleshooting

### Build Failures

```bash
# Clean build (no cache)
docker build --no-cache --target prod -t identity-service:prod -f identity-service/Dockerfile .

# Check build logs
docker build --target prod -t identity-service:prod -f identity-service/Dockerfile . 2>&1 | tail -50
```

### Service Won't Start

```bash
# Check logs
docker-compose -f docker-compose.dev.yml logs identity-service

# Check health status
docker-compose -f docker-compose.dev.yml ps

# Inspect container
docker inspect yatrik-identity-service-dev
```

### Database Connection Issues

```bash
# Verify database is healthy
docker-compose -f docker-compose.dev.yml exec identity-db pg_isready -U identity -d identity_db

# Check database logs
docker-compose -f docker-compose.dev.yml logs identity-db
```

### Port Conflicts

If ports are in use, modify the `ports` section in `docker-compose.dev.yml`:
```yaml
ports:
  - "8097:8096"  # Map host 8097 to container 8096
```

## CI/CD Integration

### GitHub Actions Example

```yaml
name: Test and Build

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Run tests
        run: docker-compose -f docker-compose.test.yml up --build --abort-on-container-exit
      
      - name: Build production images
        run: |
          docker build --target prod -t identity-service:${{ github.sha }} -f identity-service/Dockerfile .
          docker build --target prod -t gateway:${{ github.sha }} -f gateway/Dockerfile .
          # ... other services
      
      - name: Push to registry
        if: github.event_name == 'push'
        run: |
          echo ${{ secrets.DOCKER_PASSWORD }} | docker login -u ${{ secrets.DOCKER_USERNAME }} --password-stdin
          docker push myregistry/identity-service:${{ github.sha }}
          # ... other services
```

## Cleanup

```bash
# Stop and remove dev containers
docker-compose -f docker-compose.dev.yml down -v

# Remove all images
docker rmi $(docker images 'identity-service*' 'gateway*' 'fleet-service*' 'trip-service*' 'ledger-service*' 'reporting-service*' -q)

# Prune unused Docker resources
docker system prune -a
```