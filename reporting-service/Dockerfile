# Multi-stage Dockerfile for reporting-service
# Supports: dev, test, prod targets
# Build with: docker build --target <target> -t reporting-service:<tag> .

# ============================================================
# BASE STAGE - Common setup for all targets
# ============================================================
FROM maven:3.9.8-eclipse-temurin-21-alpine AS base

WORKDIR /app

# Copy parent pom and ALL module poms for dependency resolution
COPY pom.xml .
COPY common-lib/pom.xml common-lib/
COPY gateway/pom.xml gateway/
COPY identity-service/pom.xml identity-service/
COPY fleet-service/pom.xml fleet-service/
COPY trip-service/pom.xml trip-service/
COPY ledger-service/pom.xml ledger-service/
COPY reporting-service/pom.xml reporting-service/

# Download dependencies (cached layer)
RUN mvn dependency:go-offline -pl reporting-service -am -q

# Copy source code
COPY common-lib/src common-lib/src
COPY reporting-service/src reporting-service/src


# ============================================================
# DEV TARGET - Development with hot reload support
# ============================================================
FROM base AS dev

# Install development tools
RUN apk add --no-cache curl vim

ENV SPRING_PROFILES_ACTIVE=dev
ENV MAVEN_OPTS="-Dspring-boot.run.jvmArguments='-agentlib:jdwp=transport=dt_socket,server=y,suspend=n,address=*:5005'"

# Expose debug port
EXPOSE 5005

# Run with Spring Boot DevTools for hot reload
CMD ["mvn", "spring-boot:run", "-pl", "reporting-service", "-am", "-Dspring-boot.run.fork=false"]


# ============================================================
# TEST TARGET - Runs unit and integration tests
# ============================================================
FROM base AS test

# Run tests
RUN mvn clean test -pl reporting-service -am -DskipTests=false -DfailIfNoTests=false


# ============================================================
# BUILD TARGET - Compile and package (used by prod)
# ============================================================
FROM base AS build

# Package the application
RUN mvn clean package -pl reporting-service -am -DskipTests -q


# ============================================================
# PROD TARGET - Production-optimized runtime
# ============================================================
FROM eclipse-temurin:21-jre-alpine AS prod

# Install curl for health checks
RUN apk add --no-cache curl

# Create non-root user for security
RUN addgroup -g 1001 -S appgroup && \
    adduser -u 1001 -S appuser -G appgroup

WORKDIR /app

# Copy built JAR from build stage
COPY --from=build /app/reporting-service/target/reporting-service.jar app.jar

# Change ownership to non-root user
RUN chown -R appuser:appgroup /app

USER appuser

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD curl -f http://localhost:8085/actuator/health || exit 1

# Expose port
EXPOSE 8085

# JVM tuning for containers
ENV JAVA_OPTS="-XX:MaxRAMPercentage=75.0 -Djava.security.egd=file:/dev/./urandom -Djava.net.preferIPv4Stack=true -Dspring.profiles.active=docker"

# Run the application
ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]