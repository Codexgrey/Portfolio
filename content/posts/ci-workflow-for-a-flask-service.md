---
title: "The CI workflow behind my Flask counter service"
date: 2026-11-20
project: ci-cd-pipeline
summary: "One GitHub Actions job, two flake8 passes and a test run, the checkout bump a warning asked for, and why the Dockerfile copies requirements first."
---
The [final project](https://www.coursera.org/learn/continuous-integration-and-continuous-delivery-ci-cd/home/module/5) of IBM's CI/CD Tools and Practices course hands you a sample application and an OpenShift cluster, and asks for the automation around it: a GitHub Actions workflow for continuous integration, then Tekton tasks and an OpenShift pipeline for delivery. This note covers the first half, and the start of the second.

The application is small on purpose. It is a Flask service that keeps named hit counters, with a list route, the four create, read, update and delete routes on `/counters/<name>`, an index and a health check. Nine tests cover it. The pipeline around it matters more than the app.

## A template that failed on its first push

The project starts from IBM's template repository. Its `.github/workflows/` folder already holds a file called `workflow.yml`, and the file is empty. GitHub treats any file in that folder as a workflow, so the template's first commit and my first commit after it both failed before anything ran. The failure was the first task: write the workflow that belongs there.

## The workflow

Every push and pull request to `main` runs one job inside a `python:3.9-slim` container. Running in the same image the service ships in means the tests see the same Python and the same system libraries.

![Diagram of the CI workflow: a push or pull request to main starts one job called build, on ubuntu-latest inside a python:3.9-slim container, which runs four steps in order: checkout, install dependencies, lint with flake8, and run the unit tests with nose.](posts/ci-workflow-for-a-flask-service/ci-workflow.svg =760x640 "The workflow’s one job and its four steps, drawn from workflow.yml.")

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

The first flake8 pass only looks for syntax errors and undefined names, the failures that would crash at import. The second pass enforces style: a complexity ceiling of 10 and lines up to 127 characters. Then nose runs the nine tests and reports coverage, 99% of the service's statements. (The `app` in that command is a leftover from the practice lab; [my first workflow post](#writing/my-first-github-actions-workflow) explains why it does no harm.)

## Why checkout went from v3 to v6

I wrote the workflow with `actions/checkout@v3`, as the practice lab had. It passed, with a warning: GitHub now runs that version on a newer Node.js than it was built for, and the old one is deprecated. I moved to v4, which passed with the same warning, and then to v6, which passed clean. Three runs, all green, and only the log showed the difference.

## The image

The Dockerfile copies `requirements.txt` and installs it before it copies the source:

```dockerfile
COPY requirements.txt .
RUN python -m pip install -U pip wheel && \
    pip install -r requirements.txt
COPY service ./service
```

Docker builds an image in layers and reuses a layer when nothing it depends on has changed. Source changes on every commit; dependencies rarely do. With this order, a code change reuses the cached dependency layer and the build takes seconds instead of minutes.

> The container drops to a non-root user before it starts gunicorn. If the app is ever compromised, the attacker gets a user that cannot change the system’s files or the installed packages.

The last lines create a `service` user, hand it the `/app` folder and switch to it. gunicorn then serves the app on port 8000.

## The first Tekton tasks

The delivery half starts with [Tekton](https://tekton.dev), which runs each step of a pipeline as a container on the cluster. So far the repository holds two tasks. `cleanup` empties the shared workspace before a run, carefully: it deletes ordinary and hidden files but never the workspace folder itself, which might be the root of a mounted volume. `nose` installs the requirements in a `python:3.9-slim` container and runs the tests, with the nose arguments as a parameter so a pipeline can change them.

They are the same steps as the GitHub workflow, moved to the cluster, so the code that passed CI is tested again where it is deployed.

## Lessons learnt

- An empty file can break a pipeline. Anything in `.github/workflows/` is a workflow, so a placeholder there fails every push.
- Read the warnings on a green run. The checkout bump came from a warning, not a failure.
- Order a Dockerfile by how often things change: base image, then dependencies, then code.
- The service keeps its counters in a Python dictionary, in memory. That is fine for a lab, but a restart loses them and two copies of the service would each have their own. Before it runs on a cluster with more than one pod, the counters need a database or a cache.
- Next: a Tekton pipeline that chains the tasks with a clone, a lint and a deploy, and an image that is built and pushed only after the tests pass.
