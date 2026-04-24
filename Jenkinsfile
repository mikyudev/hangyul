pipeline {
    agent any

    environment {
        COMPOSE_PROJECT = 's14p31f207'
        ENV_FILE = '.env.dev'
    }

    stages {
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
            echo "✅ Build success: ${env.BRANCH_NAME}"
        }
        failure {
            echo "❌ Build failure: ${env.BRANCH_NAME}"
        }
        always {
            sh 'rm -f .env.dev || true'
        }
    }
}