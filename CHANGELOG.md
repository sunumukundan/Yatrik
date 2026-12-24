# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-12-08

### Added
- **Identity Service**: Complete authentication and authorization system with JWT-based token management
  - User registration and login with OTP-based authentication
  - Role-based access control (Owner, Admin, Manager, Driver, Viewer)
  - Tenant-safe authorization with organization isolation
  - Password reset and account management
  
- **Gateway Service**: API Gateway with Spring Cloud Gateway
  - Request routing to microservices
  - CORS configuration
  - JWT token validation and forwarding
  - Rate limiting and circuit breaker patterns

- **Fleet Service**: Vehicle and driver management
  - Vehicle CRUD operations with specifications tracking
  - Driver management with license and certification tracking
  - Vehicle assignment and availability management
  - Maintenance scheduling and history

- **Trip Service**: Trip planning and execution
  - Trip creation with route optimization
  - Real-time trip tracking
  - Driver assignment and trip status management
  - Trip completion and reporting

- **Ledger Service**: Financial tracking
  - Expense tracking for trips and vehicles
  - Fuel consumption and cost tracking
  - Maintenance cost recording
  - Revenue and profit calculations

- **Reporting Service**: Analytics and dashboards
  - Fleet utilization reports
  - Driver performance metrics
  - Trip analytics and efficiency reports
  - Financial summaries

- **Web Frontend**: React 19 + Vite + TypeScript application
  - Modern UI with Tailwind CSS v4
  - Real-time data with TanStack Query
  - Interactive charts with Recharts
  - Responsive design for all device sizes

- **Mobile Application**: React Native / Expo application
  - Driver-focused mobile interface
  - Offline-first architecture
  - Push notifications for trip updates

- **Infrastructure as Code**: Complete AWS infrastructure with Terraform
  - ECS Fargate for containerized microservices
  - RDS PostgreSQL for persistent data
  - ElastiCache Redis for caching
  - Application Load Balancer with HTTPS
  - VPC with public/private subnets across AZs
  - IAM roles and security groups
  - CloudWatch logging and monitoring
  - Secrets Manager for sensitive configuration

- **Docker Support**: Multi-environment Docker Compose configurations
  - Development environment with hot reload
  - Production-ready configuration
  - Test environment for CI/CD

### Changed
- Migrated from monolithic architecture to microservices
- Updated to Java 21 and Spring Boot 3.3.x
- Modernized frontend to React 19 with Vite
- Implemented tenant-safe authorization across all services

### Fixed
- Identity service CORS configuration for cross-origin requests
- Gateway YAML structure and port configuration
- Signup flow handling empty phone numbers
- Password login authentication returning 401 instead of 400
- Frontend proxy target port configuration

### Security
- JWT-based authentication with RS256 signing
- Tenant isolation at database and application level
- Secure password hashing with BCrypt
- HTTPS enforcement in production
- Secrets management via AWS Secrets Manager
- Role-based access control on all API endpoints

## [0.1.0] - 2026-11-17

### Added
- Initial project structure with Maven multi-module setup
- Common library with shared utilities, JWT handling, and tenant context
- Basic Spring Boot microservice templates
- Initial Docker and Docker Compose configurations
- Project documentation and setup guides

---

For more details, see the [GitHub Releases](https://github.com/Sunu95/Yatrik/releases) page.