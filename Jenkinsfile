// fk-dv: builds a branch's image and deploys it to dev. Started by hand. See web/README.md, Deploying.
pipeline {
	agent { label 'lm-deploy' }

	options {
		timestamps()
		disableConcurrentBuilds()
		copyArtifactPermission('fk-prod')
	}

	parameters {
		string(name: 'BRANCH', defaultValue: 'master', trim: true, description: 'Branch to build and deploy to dev. Only master builds can be promoted to prod.')
	}

	stages {
		stage('Build image') {
			steps {
				script {
					if (!(params.BRANCH ==~ /[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)*/)) error("Invalid branch name: ${params.BRANCH}")
					currentBuild.description = params.BRANCH
					writeFile file: 'deploy-branch.txt', text: params.BRANCH
				}
				sh 'scripts/build-deploy-image.sh'
				script { env.FK_IMAGE = readFile('deploy-web-image.txt').trim() }
			}
		}

		stage('Deploy dev') {
			steps {
				sh 'scripts/deploy-compose.sh dv'
			}
		}
	}

	post {
		success {
			archiveArtifacts artifacts: 'deploy-web-image.txt,deploy-branch.txt', fingerprint: true
		}
	}
}
