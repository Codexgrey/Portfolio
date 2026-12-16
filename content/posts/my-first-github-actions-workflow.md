---
title: "My first GitHub Actions workflow, and the commit that broke it"
date: 2026-11-17
project: ci-cd-pipeline
repo: https://github.com/Codexgrey/wtecc-CICD_PracticeCode
summary: "Two commits in the CI/CD practice repository: one that could never run, and one that lints and tests every push."
---
The [continuous integration module](https://www.coursera.org/learn/continuous-integration-and-continuous-delivery-ci-cd/home/module/2) of IBM's CI/CD Tools and Practices course ends with two labs, Using GitHub Actions parts 1 and 2. You fork a practice repository, a small Flask service that keeps named counters, and give it a workflow that checks every change. The module's videos cover the pieces first: an event starts a workflow, a runner is the machine it runs on, a job is a list of steps, and a step either runs a command or uses an action someone else wrote.

It took me two commits, and the first one was broken.

## Commit one

```yaml
name: CI workflow

on:
  push:
    branches: ["main"]
  pull_request:
    branches: ["main"]

jobs:
  build:
    runs-on: ubuntu-latest
    container: python:3.9-
```

The triggers are right: every push to `main`, and every pull request that targets it. The job asks for an Ubuntu runner and, inside it, a container, so the steps run in a Python image rather than on the runner's own Python.

But the file stops in the middle of the image tag. There are no steps, and `python:3.9-` is not an image on Docker Hub. GitHub tried anyway, because the file was on `main`, and the run failed at once. It could not even read the workflow's name, so the failed run is listed under the file's path instead of "CI workflow".

## Commit two

The second commit, for part 2 of the lab, finished the job:

```yaml
    container: python:3.9-slim
    steps:
      - name: checkout
        uses: actions/checkout@v3

      - name: Install dependencies
        run: |
          python -m pip install --upgrade pip
          pip install -r requirements.txt

      - name: Lint with flakes
        run: |
          flake8 service --count --select=E9,F63,F7,F82 --show-source --statistics
          flake8 service --count --max-complexity=10 --max-line-length=127 --statistics

      - name: Run unit tests with nose
        run: nosetests -v --with-spec --spec-color --with-coverage --cover-package=app
```

Four steps: check out the code, install the requirements, lint, test. `python:3.9-slim` is the Debian-based Python image without the compilers and headers of the full one, which is enough to install pure-Python packages and much smaller to pull.

flake8 runs twice. The first pass (E9, F63, F7, F82) only catches what would crash: syntax errors, invalid comparisons and undefined names. If it finds one, the job stops there. The second enforces style, with a complexity limit of 10 and lines up to 127 characters, the width of GitHub's code view.

This run passed: nine tests, from "It should Create a counter" to "It should not Update a missing counter", in under a second.

## What the log says

Reading the log for this post turned up two warnings I had not noticed.

The first is about coverage. The workflow asks for `--cover-package=app`, but the code lives in a package called `service`, and the project's `setup.cfg` already names it. nose combined the two, so the report still covered `service`, at 99%, and coverage warned that "Module app was never imported". The command line was wrong and only the config file saved it.

The second is about the checkout action: GitHub now runs `actions/checkout@v3` on a newer Node.js than it was built for and warns that it is deprecated. Three days later, in the course's final project, the same workflow moved to checkout v4, which still warned, and then to v6, which did not. I wrote about that pipeline in [the CI workflow behind my Flask counter service](#writing/ci-workflow-for-a-flask-service).

## Lessons learnt

- Never push half a workflow to `main`. A workflow file runs the moment it lands, so check it first, on a branch with a pull request or locally with a linter such as `actionlint`.
- A green run is not the end of the review. Read the log for warnings: mine hid a coverage setting that pointed at nothing.
- Keep each setting in one place. With the package named on the command line and in `setup.cfg`, one of them was always going to be wrong.
- Pin actions to a version, and expect to bump it. `@v3` kept working, but the warning was the notice that it would not forever.
