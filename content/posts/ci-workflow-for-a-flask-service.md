---
title: "The CI workflow behind my Flask counter service"
date: 2026-11-20
project: ci-cd-pipeline
summary: "One GitHub Actions job, two flake8 passes and a test run, and why the Dockerfile copies requirements first."
---
The counter service is small: a Flask app with five routes and a health check. The pipeline around it matters more than the app, so this note walks through it.

## The workflow

Every push and pull request to `main` runs one job inside a `python:3.9-slim` container. Running in the same image the service ships in means the tests see the same Python and the same system libraries.

![Diagram of the CI workflow: a push or pull request to main starts one job called build, on ubuntu-latest inside a python:3.9-slim container, which runs four steps in order: checkout, install dependencies, lint with flake8, and run the unit tests with nose.](posts/ci-workflow-for-a-flask-service/ci-workflow.svg =760x640 "The workflow’s one job and its four steps, drawn from ci.yml.")

```yaml
jobs:
  build:
    runs-on: ubuntu-latest
    container: python:3.9-slim
    steps:
      - uses: actions/checkout@v6
      - name: Install dependencies
        run: |
          python -m pip install --upgrade pip
          pip install -r requirements.txt
      - name: Lint with flake8
        run: |
          flake8 service --count --select=E9,F63,F7,F82 --show-source --statistics
          flake8 service --count --max-complexity=10 --max-line-length=127 --statistics
      - name: Run unit tests with nose
        run: nosetests -v --with-spec --spec-color --with-coverage --cover-package=app
```

The first flake8 pass only looks for syntax errors and undefined names, the failures that would crash at import. The second pass enforces style: a complexity ceiling of 10 and lines up to 127 characters.

## The image

The Dockerfile copies `requirements.txt` and installs it before it copies the source:

```dockerfile
COPY requirements.txt .
RUN python -m pip install -U pip wheel && \
    pip install -r requirements.txt
COPY service ./service
```

Source changes on every commit; dependencies rarely do. With this order, a code change reuses the cached dependency layer and the build takes seconds instead of minutes.

> The container drops to a non-root user before it starts gunicorn. If the app is ever compromised, the process cannot write outside its own folder.

## What I would add next

- A Tekton pipeline that runs the same lint and test tasks on the cluster.
- A step that builds and pushes the image only after the tests pass.
- Coverage reported on the pull request, so a drop is visible before merging.
