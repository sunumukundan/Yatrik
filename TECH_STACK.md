# Yatrik Fleet Management Platform - Technology Stack

## Overview
This document provides a comprehensive overview of the technology stack used across the Yatrik Fleet Management Platform, a microservices-based fleet management application.

---

## Backend (Java Microservices)

### Core Platform
| Component | Technology | Version | Purpose |
|-----------|------------|---------|---------|
| **Language** | Java | 21 LTS | Primary backend language |
| **Framework** | Spring Boot | 3.3.4 | Microservice framework |
| **Cloud Framework** | Spring Cloud | 2023.0.3 (Leyton) | Service discovery, gateway, config |
| **Build Tool** | Maven | 3.9+ | Dependency management & build |
| **Packaging** | JAR | - | Executable microservices |

### Microservices Architecture
```
fleet-platform (parent pom)
├── common-lib              # Shared utilities, JWT, tenant context, base entities
├── gateway                 # Spring Cloud Gateway (Reactive/Netty)
├── identity-service        # Authentication, authorization, user/org management
├── fleet-service           # Vehicles, drivers, maintenance
├── trip-service            # Trips, expenses, profit tracking
├── ledger-service          # Parties, ledger entries, balances
└── reporting-service       # Cross-service analytics & dashboards
```

### Service Details

| Service | Port | Database | Key Dependencies |
|---------|------|----------|------------------|
| **Gateway** | 8080 | - | Spring Cloud Gateway, Actuator |
| **Identity Service** | 8096 | PostgreSQL (identity_db) | Spring Web, JPA, Security, Validation, Actuator, Flyway, JavaMail |
| **Fleet Service** | 8082 | PostgreSQL (fleet_db) | Spring Web, JPA, Security, Validation, Actuator, Flyway |
| **Trip Service** | 8083 | PostgreSQL (trip_db) | Spring Web, JPA, Security, Validation, Actuator, Flyway |
| **Ledger Service** | 8084 | PostgreSQL (ledger_db) | Spring Web, JPA, Security, Validation, Actuator, Flyway |
| **Reporting Service** | 8085 | - (Read-only) | Spring Web, Security, Validation, Actuator |

### Key Libraries & Dependencies

| Library | Version | Purpose |
|---------|---------|---------|
| **Spring Boot Starters** | 3.3.4 | Web, Data JPA, Security, Validation, Actuator, Test |
| **Spring Cloud Gateway** | 2023.0.3 | API Gateway (Reactive) |
| **JJWT** | 0.12.6 | JWT token creation/validation (RS256) |
| **Flyway** | 9.22.1 | Database migrations |
| **PostgreSQL Driver** | 42.x | PostgreSQL connectivity |
| **H2 Database** | 2.2.224 | In-memory DB for dev/testing |
| **Lombok** | Latest | Boilerplate reduction |
| **Jakarta Mail** | 2.0.1 | Email sending (OTP, notifications) |

### Security & Authentication
- **JWT**: RS256 asymmetric signing with access/refresh token rotation
- **Password Hashing**: BCrypt (via Spring Security)
- **Multi-tenancy**: Organization-scoped data isolation via `organisation_id`
- **Role-Based Access Control**: Owner, Admin, Manager, Driver, Viewer
- **CORS**: Configured per service for cross-origin requests

---

## Frontend (Web Application)

### Core Stack
| Component | Technology | Version | Purpose |
|-----------|------------|---------|---------|
| **Framework** | React | 19.0.0 | UI library |
| **Build Tool** | Vite | 6.0.5 | Fast dev server & bundler |
| **Language** | TypeScript | 5.7.2 | Type-safe JavaScript |
| **Styling** | Tailwind CSS | 4.0.0 | Utility-first CSS framework |
| **Routing** | React Router DOM | 7.1.1 | Client-side routing |
| **State Management** | TanStack Query | 5.62.7 | Server state, caching, synchronization |
| **Charts** | Recharts | 2.15.0 | Data visualization |
| **Icons** | Lucide React | 0.469.0 | Icon library |

### Development Tools
| Tool | Version | Purpose |
|------|---------|---------|
| **TypeScript** | 5.7.2 | Static type checking |
| **Vite Plugin React** | 4.3.4 | React integration for Vite |
| **Tailwind CSS Vite Plugin** | 4.0.0 | Tailwind integration |

### Project Structure
```
web/
├── src/
│   ├── auth/              # Authentication context & hooks
│   ├── components/        # Reusable UI components
│   ├── pages/             # Page components
│   ├── services/          # API service layer
│   ├── types/             # TypeScript type definitions
│   └── utils/             # Utility functions
├── package.json
├── tsconfig.json
├── vite.config.ts
└── tailwind.config.js
```

---

## Mobile Application

### Core Stack
| Component | Technology | Version | Purpose |
|-----------|------------|---------|---------|
| **Framework** | Expo / React Native | 52.0.0 / 0.76.9 | Cross-platform mobile development |
| **Language** | TypeScript | 5.7.2 | Type-safe development |
| **Routing** | Expo Router | 4.0.14 | File-based routing |
| **State Management** | TanStack Query | 5.62.7 | Server state management |
| **Storage** | AsyncStorage | 1.23.1 | Persistent local storage |
| **Secure Storage** | Expo SecureStore | 14.0.0 | Encrypted key-value storage |
| **Animations** | Reanimated | 3.16.1 | High-performance animations |
| **Gestures** | React Native Gesture Handler | 2.20.2 | Touch gesture handling |

### Key Dependencies
| Library | Version | Purpose |
|---------|---------|---------|
| **Expo** | ~52.0.0 | Development platform |
| **React Native** | 0.76.9 | Native mobile rendering |
| **Expo Router** | ~4.0.14 | Navigation |
| **Expo Vector Icons** | ~14.0.4 | Icon system |
| **React Native Web** | ~0.19.13 | Web compatibility |
| **React Native WebView** | 13.12.5 | Web content embedding |
| **Query String** | 7.1.3 | URL query parsing |
| **CLSX** | 2.1.1 | Conditional class names |

### Build & Deployment
| Tool | Purpose |
|------|---------|
| **EAS Build** | Cloud builds for iOS/Android |
| **Expo CLI** | Local development & testing |
| **TypeScript** | Type checking |

---

## Infrastructure & DevOps

### Containerization
| Technology | Version | Purpose |
|------------|---------|---------|
| **Docker** | 24.x+ | Container runtime |
| **Docker Compose** | 2.x+ | Multi-container orchestration (local) |

### Docker Compose Environments
- **docker-compose.dev.yml** - Development with hot reload
- **docker-compose.prod.yml** - Production-ready configuration
- **docker-compose.test.yml** - CI/CD test environment

### Cloud Infrastructure (AWS via Terraform)

#### Core AWS Services
| Service | Purpose |
|---------|---------|
| **ECS Fargate** | Serverless container orchestration |
| **RDS PostgreSQL** | Managed databases (one per service) |
| **ElastiCache Redis** | Caching layer |
| **Application Load Balancer** | HTTP/HTTPS load balancing |
| **VPC** | Network isolation (public/private/database subnets) |
| **ECR** | Container image registry |
| **Secrets Manager** | Secure credential storage |
| **CloudWatch** | Logging & monitoring |
| **IAM** | Access control |

#### Terraform Modules
```
infra/terraform/
├── main.tf                         # Root configuration
├── variables.tf                    # Input variables
├── outputs.tf                      # Output values
├── modules/
│   ├── vpc/                        # VPC, subnets, NAT, security groups
│   ├── ecr/                        # Container repositories
│   ├── rds/                        # PostgreSQL instances
│   ├── secrets/                    # Secrets Manager secrets
│   ├── alb/                        # Application Load Balancer
│   ├── ecs/                        # ECS cluster, services, tasks
│   ├── monitoring/                 # CloudWatch dashboards, alarms
│   ├── route53/                    # DNS, ACM certificates
│   └── cloudflare/                 # DNS proxy, WAF, Turnstile
└── environments/
    ├── dev/                        # Development environment
    └── prod/                       # Production environment
```

#### Terraform Providers
| Provider | Version | Purpose |
|----------|---------|---------|
| **aws** | ~> 5.0 | AWS resource management |
| **random** | ~> 3.0 | Password/secret generation |
| **tls** | ~> 4.0 | TLS certificates |
| **cloudflare** | ~> 4.0 | DNS, WAF, Turnstile |

### CI/CD & Automation
| Tool | Purpose |
|------|---------|
| **GitHub Actions** | CI/CD pipelines (implied) |
| **EAS Build** | Mobile app builds |
| **Terraform Cloud/Backend** | State management (S3 + DynamoDB) |

---

## Database

### Development
| Database | Technology | Purpose |
|----------|------------|---------|
| **Per-Service PostgreSQL** | PostgreSQL 16 (Docker) | Isolated databases per service |
| **H2** | In-memory | Identity service dev/testing |

### Production
| Database | Technology | Configuration |
|----------|------------|---------------|
| **RDS PostgreSQL** | PostgreSQL 16 | Multi-AZ, automated backups, encryption |
| **Connection Pooling** | HikariCP (Spring Boot default) | Per-service connection pools |

### Migration Strategy
- **Flyway** for schema versioning
- **DB-per-service** pattern (no shared schemas)
- **Auto-migration** on service startup

---

## Communication & API

### Inter-Service Communication
- **Synchronous**: REST over HTTP via Gateway
- **Gateway Routing**: Path-based routing to services
- **Service Discovery**: Via Gateway configuration (no separate service registry)

### API Design
- **RESTful** endpoints with JSON payloads
- **JWT Bearer Token** authentication
- **Organization-scoped** multi-tenancy headers
- **Standardized Error Responses** via common-lib

### Frontend-Backend Communication
- **Web**: Direct API calls via TanStack Query
- **Mobile**: Same REST APIs with secure storage for tokens

---

## Monitoring & Observability

### Application Level
| Tool | Purpose |
|------|---------|
| **Spring Boot Actuator** | Health checks, metrics, info endpoints |
| **Micrometer** | Metrics collection (Prometheus format) |

### Infrastructure Level
| Tool | Purpose |
|------|---------|
| **CloudWatch Logs** | Centralized logging |
| **CloudWatch Metrics** | Infrastructure & custom metrics |
| **CloudWatch Alarms** | Automated alerting |
| **CloudWatch Dashboards** | Operational visibility |

---

## Security

### Application Security
- **JWT RS256** - Asymmetric token signing
- **BCrypt** - Password hashing
- **HTTPS Everywhere** - ALB + ACM certificates
- **Security Groups** - Network-level isolation
- **IAM Roles** - Least-privilege service permissions
- **Secrets Manager** - No credentials in code/config

### Network Security
- **VPC** - Private network isolation
- **Private Subnets** - Services not directly internet-accessible
- **NAT Gateways** - Controlled outbound internet
- **ALB** - Single entry point with WAF (Cloudflare)
- **Database Security Groups** - Service-to-DB only

### Additional Protections
- **Cloudflare WAF** - OWASP core rules, rate limiting
- **Cloudflare Turnstile** - Bot protection on auth endpoints
- **CORS Policies** - Restricted origins

---

## Development Environment

### Prerequisites
| Tool | Minimum Version |
|------|-----------------|
| **JDK** | 21 (Temurin/OpenJDK) |
| **Maven** | 3.9+ |
| **Node.js** | 20+ (for web/mobile) |
| **Docker** | 24+ |
| **Docker Compose** | 2+ |

### Local Development
```bash
# Start databases only
cd infra/docker && docker-compose up -d

# Build all services
mvn clean install -DskipTests

# Run individual service
cd identity-service && mvn spring-boot:run

# Run web frontend
cd web && npm run dev

# Run mobile
cd mobile && npm start
```

---

## Version Compatibility Matrix

| Component | Version | Compatibility Notes |
|-----------|---------|---------------------|
| Java | 21 LTS | Required for Spring Boot 3.3.x |
| Spring Boot | 3.3.4 | Requires Java 17+ |
| Spring Cloud | 2023.0.3 | Compatible with Spring Boot 3.3.x |
| React | 19.0.0 | Latest stable |
| Node.js | 20+ | LTS recommended |
| PostgreSQL | 16 | Dev & Prod |
| Terraform | >= 1.5.0 | AWS provider ~> 5.0 |
| Expo SDK | 52 | React Native 0.76 |

---

## Future Considerations

### Planned Upgrades
- [ ] Spring Boot 3.4.x (when released)
- [ ] Spring Cloud 2024.x (with Spring Boot 3.4+)
- [ ] React 19 stable features adoption
- [ ] Expo SDK 53+ migration
- [ ] Terraform AWS provider v6 migration

### Potential Additions
- **Message Queue**: Kafka/RabbitMQ for async communication
- **Distributed Tracing**: OpenTelemetry + Jaeger/Zipkin
- **Service Mesh**: Istio/Linkerd (if service count grows)
- **GraphQL**: For flexible frontend queries
- **Event Sourcing**: For audit trails

---

## Documentation References

| Document | Location |
|----------|----------|
| **Deployment Guide** | `DEPLOYMENT.md` |
| **Docker Setup** | `DOCKER_README.md` |
| **Auth Setup** | `AUTH_SETUP_GUIDE.md` |
| **Terraform Docs** | `infra/terraform/README.md` |
| **Mobile Android Setup** | `mobile/README_ANDROID_SETUP.md` |
| **Project Analysis** | `ANALYSIS.md` |

---

*Last Updated: 2026-12-08*  
*Platform Version: v1.1.0*