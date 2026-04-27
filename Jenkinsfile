pipeline {
    agent any

    environment {
        COMPOSE_PROJECT = 's14p31f207'
        ENV_FILE = '.env.dev'
    }

    stages {
        stage('Notification') {
            steps{
                echo 'jenkins build notification!'
            }
            post {
                success {
                    script {
                        def Author_ID = sh(script: "git show -s --pretty=%an", returnStdout: true).trim()
                        def Author_Name = sh(script: "git show -s --pretty=%ae", returnStdout: true).trim()
                        mattermostSend(color: 'good',
                            message: "빌드 성공: ${env.JOB_NAME} #${env.BUILD_NUMBER} by ${Author_ID}(${Author_Name})\n(<${env.BUILD_URL}|Details>)",
                            endpoint: 'https://meeting.ssafy.com/hooks/4rt47unqg3yh8gj5wi6n83rr1w',
                            channel: 'ym5yfb9zjf8x9bpag6199fgyth'
                                )
                    }
                }
                failure {
                    script {
                        def Author_ID = sh(script: "git show -s --pretty=%an", returnStdout: true).trim()
                        def Author_Name = sh(script: "git show -s --pretty=%ae", returnStdout: true).trim()
                        mattermostSend(color: 'danger',
                            message: "빌드 실패: ${env.JOB_NAME} #${env.BUILD_NUMBER} by ${Author_ID}(${Author_Name})\n(<${env.BUILD_URL}|Details>)",
                            endpoint: 'https://meeting.ssafy.com/hooks/4rt47unqg3yh8gj5wi6n83rr1w',
                            channel: 'ym5yfb9zjf8x9bpag6199fgyth'
                                )
                    }
                }
            }
        }

        stage('Checkout') {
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
            steps {
                sh 'docker image prune -f || true'
            }
        }
    }

    post {
        success {
            withCredentials([string(credentialsId: 'mattermost-webhook-url', variable: 'MM_URL')]) {
                mattermostSend(
                    endpoint: MM_URL,
                    color: 'good',
                    message: "✅ **빌드 성공** - `${env.JOB_NAME}` #${env.BUILD_NUMBER}\n브랜치: `${env.BRANCH_NAME}`\n<${env.BUILD_URL}|빌드 상세 보기>"
                )
            }
        }
        failure {
            withCredentials([string(credentialsId: 'mattermost-webhook-url', variable: 'MM_URL')]) {
                mattermostSend(
                    endpoint: MM_URL,
                    color: 'danger',
                    message: "❌ **빌드 실패** - `${env.JOB_NAME}` #${env.BUILD_NUMBER}\n브랜치: `${env.BRANCH_NAME}`\n<${env.BUILD_URL}|빌드 로그 확인>"
                )
            }
        }
        always {
            sh 'rm -f .env.dev || true'
        }
    }
}