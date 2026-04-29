pipeline {
    agent any

    environment {
        COMPOSE_PROJECT = 's14p31f207'
        ENV_FILE = '.env.dev'
    }

    stages {
        stage('Notify Start') {
            when {
                anyOf {
                    branch 'develop'
                    branch 'prod'
                }
            }
            steps {
                withCredentials([string(credentialsId: 'mattermost-webhook-url', variable: 'MM_URL')]) {
                    mattermostSend(
                        endpoint: MM_URL,
                        channel: 'ci-noti',
                        color: '#439FE0',
                        message: "🚀 **빌드 시작** - `${env.JOB_NAME}` #${env.BUILD_NUMBER}\n브랜치: `${env.BRANCH_NAME}`\n<${env.BUILD_URL}|빌드 진행 보기>"
                    )
                }
            }
        }

        stage('Checkout') {
            when {
                anyOf {
                    branch 'develop'
                    branch 'prod'
                }
            }
            steps {
                checkout scm
                echo "Branch: ${env.BRANCH_NAME}"
            }
        }

        stage('Prepare Env File') {
            when {
                branch 'develop'
            }
            steps {
                withCredentials([file(credentialsId: 'env-dev', variable: 'ENV_DEV_FILE')]) {
                    sh 'cp $ENV_DEV_FILE .env.dev'
                }
            }
        }

        stage('Build & Deploy (dev)') {
            when {
                branch 'develop'
            }
            steps {
                sh '''
                    docker compose --env-file .env.dev \
                      -f docker-compose.yml -f docker-compose.dev.yml \
                      down || true

                    docker compose --env-file .env.dev \
                      -f docker-compose.yml -f docker-compose.dev.yml \
                      up -d --build
                '''
            }
        }

        stage('Cleanup') {
            when {
                anyOf {
                    branch 'develop'
                    branch 'prod'
                }
            }
            steps {
                sh 'docker image prune -f || true'
            }
        }
    }

    post {
        success {
            script {
                if (env.BRANCH_NAME == 'develop' || env.BRANCH_NAME == 'prod') {
                    withCredentials([string(credentialsId: 'mattermost-webhook-url', variable: 'MM_URL')]) {
                        def authorName = sh(script: "git show -s --pretty=%an", returnStdout: true).trim()
                        def authorEmail = sh(script: "git show -s --pretty=%ae", returnStdout: true).trim()
                        mattermostSend(
                            endpoint: MM_URL,
                            channel: 'ci-noti',
                            color: 'good',
                            message: "✅ **빌드 성공** - `${env.JOB_NAME}` #${env.BUILD_NUMBER}\n브랜치: `${env.BRANCH_NAME}`\n작성자: ${authorName} (${authorEmail})\n<${env.BUILD_URL}|빌드 상세 보기>"
                        )
                    }
                }
            }
        }
        failure {
            script {
                if (env.BRANCH_NAME == 'develop' || env.BRANCH_NAME == 'prod') {
                    withCredentials([string(credentialsId: 'mattermost-webhook-url', variable: 'MM_URL')]) {
                        def authorName = sh(script: "git show -s --pretty=%an", returnStdout: true).trim()
                        def authorEmail = sh(script: "git show -s --pretty=%ae", returnStdout: true).trim()
                        mattermostSend(
                            endpoint: MM_URL,
                            channel: 'ci-noti',
                            color: 'danger',
                            message: "❌ **빌드 실패** - `${env.JOB_NAME}` #${env.BUILD_NUMBER}\n브랜치: `${env.BRANCH_NAME}`\n작성자: ${authorName} (${authorEmail})\n<${env.BUILD_URL}|빌드 로그 확인>"
                        )
                    }
                }
            }
        }
        always {
            sh 'rm -f .env.dev || true'
        }
    }
}