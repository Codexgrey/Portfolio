---
title: "An accounts service, from user stories to OpenShift"
date: 2026-12-23
project: "DevOps capstone project"
repo: https://github.com/Codexgrey/devops-capstone-project
summary: "The last course of the specialization: ten user stories, a Flask API built test first, CI that failed before it passed, security headers, a container, and a Tekton pipeline that deploys to OpenShift."
---
The [DevOps capstone](https://www.coursera.org/learn/devops-capstone-project) is course 15, the last, of the [IBM DevOps and Software Engineering](https://www.coursera.org/specializations/devops-and-software-engineering) specialization. It hands you a template repository for a customer accounts microservice, a Flask REST API on PostgreSQL, and asks you to finish it the way a team would: plan the work as user stories, build it test first, put CI around it, secure it, package it, and deliver it to Kubernetes with a pipeline. It took me nine days, from 15 to 23 December, with ten user stories and sixteen pull requests.

## Planning in issues

The repository's issue template has the same shape as [the one I wrote in August](#writing/user-stories-as-an-issue-template): As a, I need, So that, then Details and Assumptions, then acceptance criteria in Gherkin. I wrote seven stories on the first day: set up the development environment, the four account routes (read, update, delete, list), containerize the service and deploy it to Kubernetes. Three more arrived as their sprints began, for CI, for security headers and for the delivery pipeline.

Each story got its own branch and pull request, and each of those pull requests follows my template: what and why, what changed, how I tested it.

## Sprint 1: four routes, tests first

The template comes with the create route and seventeen tests. Sprint 1 adds the rest of the API:

```text
GET     /accounts        list every account     200
GET     /accounts/<id>   read one account       200, or 404
PUT     /accounts/<id>   update an account      200, 404, or 415 without JSON
DELETE  /accounts/<id>   delete an account      204, found or not
```

Sprint 1's first commit was configuration. The `[nosetests]` section of `setup.cfg` turns on spec output and coverage for the `service` package, so a bare `nosetests` in the lab terminal runs what CI will run later. `cover-package=service` is the setting [my first workflow](#writing/my-first-github-actions-workflow) got wrong on the command line.

The four routes went in on the evening of 17 December. For each one I wrote the test, ran `nosetests` in the lab terminal until it passed, and pushed the test and the route together. Three details came from reading the stories and the reviews closely:

- The delete story says the route returns 204 "whether the account existed or not". My first version answered 404 for a missing account. Deleting is idempotent: asking twice leaves the same state, so it should get the same answer. It now returns 204 either way.
- Codex reviews the pull requests on this repository. On the update route it pointed out that a body sent without a JSON content type got a 400 from Flask, where create answers 415. Update now checks the content type first, like create.
- The read route took the id as plain text, so `GET /accounts/abc` reached PostgreSQL and came back as a 500. Declaring it `<int:id>`, as update and delete already did, makes Flask answer 404 before the database sees it.

A last test checks that `DELETE /accounts` answers 405, which made 23 tests.

## Sprint 2: CI that failed first

The CI story asks for GitHub Actions to lint and test every pull request against a `postgres:alpine` database, with a build badge in the README. The job runs in a `python:3.9-slim` container, with PostgreSQL as a service container that has to answer before any step starts:

```yaml
    container: python:3.9-slim
    services:
      postgres:
        image: postgres:alpine
        ports:
          - 5432:5432
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
```

The steps are the Makefile's two flake8 passes and `nosetests`, with `DATABASE_URI` pointing at the service container by its name, `postgres`.

The first run failed, and not on the tests, which never ran. flake8 stopped it on six style errors in `routes.py` from Sprint 1: missing blank lines before functions, blank lines with spaces in them, and `account_list=` without spaces. Getting from there to green took four pull requests: I reverted the workflow, merged the lint fix on its own, reverted that as well, and then merged one pull request that undid the first revert and carried the same fix. That run passed, and so has every run since, 13 of 15 in all.

GitGuardian flagged the workflow too: the test database's password is written into it. That database lives for one job and holds nothing, but a repository secret would cost nothing and keep the scanner quiet.

## Sprint 2: security headers and CORS

The security story names two libraries: Flask-Talisman for the headers and Flask-Cors for the cross-origin policy. Each is one line in `service/__init__.py`, `Talisman(app)` and `CORS(app)`, and each has a test:

```python
headers = {
    'X-Frame-Options': 'SAMEORIGIN',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': 'default-src \'self\'; object-src \'none\'',
    'Referrer-Policy': 'strict-origin-when-cross-origin'
}
```

Between them, those headers stop other sites from framing the service, stop browsers from guessing a response's type, allow content only from the service itself, and trim the referrer sent to other origins. Talisman also redirects plain HTTP to HTTPS, so the tests send their requests with an HTTPS scheme and turn `force_https` off. The CORS test expects `Access-Control-Allow-Origin: *`. After the tests passed I started the service with `honcho start` and checked the real headers with `curl -I localhost:5000`.

## Sprint 3: an image and three replicas

The Dockerfile follows the story's three assumptions, port 8080, a non-root user and gunicorn, and the layer order from [my CI/CD project](#writing/ci-workflow-for-a-flask-service), with dependencies before code:

```dockerfile
FROM python:3.9-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY service/ ./service/
RUN useradd --uid 1000 theia && chown -R theia /app
USER theia
EXPOSE 8080
CMD ["gunicorn", "--bind=0.0.0.0:8080", "--log-level=info", "service:app"]
```

`deploy/deployment.yaml` runs three replicas of that image and gives them the database's name, user and password from a Kubernetes secret called `postgresql`, so no password sits in the manifest. `deploy/service.yaml` puts the three behind one ClusterIP service on port 8080. I applied both to the lab's OpenShift cluster with `oc create -f`, exposed the service, and checked everything with `oc get all -l app=accounts`.

## The pipeline

The last story asks for a Tekton pipeline that clones, lints, tests, builds and deploys, started by hand for this first version. The template's pipeline had two tasks: `init`, which empties the shared workspace, and `clone`. I added the other four over two pull requests.

![Diagram of the Tekton pipeline cd-pipeline: init empties the workspace, clone checks out the branch, then lint with flake8 and tests with nose on SQLite run side by side, build makes the image with buildah once both pass, and deploy runs oc apply on the deploy folder.](posts/an-accounts-service-from-stories-to-openshift/cd-pipeline.svg =760x824 "The six tasks of cd-pipeline and their order, drawn from tekton/pipeline.yaml.")

`lint` uses the flake8 task from the Tekton catalog, and it checks the whole repository, where the GitHub workflow only checks `service/`. That mattered: `tests/test_routes.py` had five style errors that CI had passed for days, and the pull request that added the task fixed them. `tests` uses a nose task I added to `tekton/tasks.yaml`, which runs the suite on SQLite, so the pipeline needs no database of its own. `build` waits for both, then buildah builds the Dockerfile and pushes the image to OpenShift's internal registry. `deploy` writes that image's name into the manifest, where `deployment.yaml` now holds a placeholder, and applies the folder:

```yaml
      - name: SCRIPT
        value: |
          sed -i "s|IMAGE_NAME_HERE|$(params.build-image)|g" deploy/deployment.yaml
          oc apply -f deploy/
          oc get pods -l app=accounts
```

I started it with `tkn pipeline start` and saved the whole run in `pipelinerun.txt`: flake8 found nothing, all 25 tests passed, buildah built the nine Dockerfile steps, and the deploy task created the deployment and the service. The log ends with three pods in `ContainerCreating`.

Codex had two notes on that pull request. `oc get pods` is a snapshot taken a moment after the apply, so the task succeeds even if the pods never start; `oc rollout status deployment/accounts` waits for them and fails if they don't come up. And my nose task runs the suite twice, once from a fixed command and once with the pipeline's arguments: two runs of about 21 seconds each in the log, where one would do.

## Lessons learnt

- Clear the lint debt before switching on the check that enforces it. The first CI run tested nothing: it failed on six whitespace errors from the sprint before, and getting it back took four pull requests.
- Lint the same files everywhere. `make lint` checks the whole repository, the workflow only `service/`, and the pipeline everything again, so style errors in the tests passed CI until the pipeline's lint task went in.
- A coverage number belongs to its environment. The same 25 tests report 96% with the lab's default settings and 94% in CI, which sets `DATABASE_URI`, so the lines that build it from its parts never run there.
- Turn every acceptance criterion into a test. "Whether the account existed or not" was in the delete story from the first day; a test that deletes a missing account holds the route to it.
- A green pipeline is not a running service. Until the deploy step waits for the rollout, a successful run only proves the manifests were accepted.
