# ===== Build stage =====
FROM gradle:8.10-jdk21-alpine AS builder
WORKDIR /app

# 의존성 캐싱: gradle 설정 파일 먼저 복사
COPY build.gradle settings.gradle ./
COPY gradle ./gradle

# 의존성만 미리 다운로드 (소스 변경 시 캐시 재사용)
RUN gradle dependencies --no-daemon || true

# 소스 복사 및 빌드
COPY src ./src
RUN gradle bootJar --no-daemon

# ===== Runtime stage =====
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

# 보안: 비-root 유저 생성 및 전환
RUN addgroup -S spring && adduser -S spring -G spring
USER spring:spring

# Build stage에서 생성된 JAR 복사
COPY --from=builder /app/build/libs/*.jar app.jar

EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]