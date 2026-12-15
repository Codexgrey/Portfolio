---
title: "My first GitHub Actions workflow, and the commit that broke it"
date: 2026-11-17
project: ci-cd-pipeline
summary: "Two commits in the CI/CD practice repository: one that could never run, and one that lints and tests every push."
---
Lab two of IBM's CI/CD Tools and Practices course adds a GitHub Actions workflow to the practice repository. It took me two commits, and the first one was broken.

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

The file stops in the middle of the image tag. There are no steps, and `python:3.9-` is not an image on Docker Hub, so this workflow cannot run at all. The next commit fixed it.

## Commit two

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

Four steps: check out the code, install the requirements, lint, test. flake8 runs twice. The first pass (E9, F63, F7, F82) only catches what would crash: syntax errors and undefined names. The second enforces style, with a complexity limit of 10 and lines up to 127 characters, the width of GitHub's code view.

Three days later the course's final project ran the same workflow, with checkout moved to v6.

## What I would do differently

Push a workflow only when it is complete, and ==check it before it reaches main==, so a required check never waits on a job that cannot start.
