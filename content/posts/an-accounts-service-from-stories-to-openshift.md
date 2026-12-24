---
title: "My DevOps capstone, from user stories to OpenShift"
date: 2026-12-23
project: "DevOps capstone project"
repo: https://github.com/Codexgrey/devops-capstone-project
summary: "Ten user stories in three sprints: an accounts API built test first in one evening, CI that went red before it went green, security headers, Docker, Kubernetes, and a Tekton pipeline that deploys to OpenShift. I enjoyed every bit of it."
---
The [DevOps capstone](https://www.coursera.org/learn/devops-capstone-project) is the fifteenth and last course of the [IBM DevOps and Software Engineering](https://www.coursera.org/specializations/devops-and-software-engineering) specialization, and I loved working on it. The courses before it each teach one piece on its own: agile planning, test-driven development, CI, application security, containers, Kubernetes, Tekton. The capstone hands you a half-finished customer accounts service, a Flask REST API on PostgreSQL, and asks you to bring all of those pieces together on one codebase, the way a small team would.

It took me nine days, from 15 to 23 December, and ten user stories. Here's how it went, sprint by sprint and story by story.

## Planning the work

Before writing any code, I set the repository up the agile way. First came an issue template, so that every user story has the same shape. It's the same idea as [the template I made back in August](#writing/user-stories-as-an-issue-template):

```text
As a       [role]
I need     [function]
So that    [benefit]

Details and Assumptions
  * [document what you know]

Acceptance Criteria
  Given [some context]
  When  [certain action is taken]
  Then  [the outcome of action is observed]
```

The first three lines say who wants something, what they want and why. The details hold whatever I know up front, and the acceptance criteria, written in a format called Gherkin, say how I'll know the story is done.

Then I filled the backlog. Seven stories went in on the first day, and three more came later as their sprints needed them. At the start of each sprint I moved its stories from the backlog into the sprint on the project board. From there, every story got its own branch and its own pull request, so each story below links to the pull request where the work happened.

## Sprint 1: the accounts API

The stories in this sprint:

- [Set up the development environment](https://github.com/Codexgrey/devops-capstone-project/issues/2)
- [Read an account](https://github.com/Codexgrey/devops-capstone-project/issues/3)
- [Update an account](https://github.com/Codexgrey/devops-capstone-project/issues/4)
- [Delete an account](https://github.com/Codexgrey/devops-capstone-project/issues/5)
- [List all accounts](https://github.com/Codexgrey/devops-capstone-project/issues/6)

The template comes with one working accounts route, create, and seventeen tests. Sprint 1 adds the other four, so that by the end the API looks like this:

```text
POST    /accounts        create an account      201  (already in the template)
GET     /accounts        list every account     200
GET     /accounts/<id>   read one account       200, or 404
PUT     /accounts/<id>   update an account      200, 404, or 415 without JSON
DELETE  /accounts/<id>   delete an account      204, found or not
DELETE  /accounts        not allowed            405
```

I got the whole sprint done in one evening, on 17 December, and I loved the rhythm of it. For every story:

1. Write the test.
2. Write the route.
3. Run `nosetests` in the lab terminal until everything passes.
4. Push the test and the route together and open the pull request.
5. Merge it, move the card on the board, and start the next story.

### Set up the development environment

```text
As a       developer
I need     a configured development environment with necessary dependencies
So that    I can develop, test, and run the Accounts microservice locally
```

The lab hands you most of this, and the story is done when the starting tests pass. My part, in [pull request #9](https://github.com/Codexgrey/devops-capstone-project/pull/9), was telling the test runner how to report. This is the `[nosetests]` section of `setup.cfg`:

```ini
[nosetests]
verbosity=2
with-spec=1
spec-color=1
with-coverage=1
cover-erase=1
cover-package=service
```

With that in place, a plain `nosetests` prints every test as a readable sentence, in colour, and then shows how much of the `service` package the tests cover. That last line, `cover-package=service`, is the setting [my first GitHub Actions workflow](#writing/my-first-github-actions-workflow) got wrong, so it was nice to get it right from the start this time.

### Read an account

```text
As a       customer or service consumer
I need     to retrieve an existing account by its ID
So that    I can view the account details stored in the system
```

[Pull request #10](https://github.com/Codexgrey/devops-capstone-project/pull/10) added two tests, one that creates an account and reads it back, and one that asks for account 0 and expects a 404. Then it added the route that makes them pass:

```python
account = Account.find(id)
if not account:
    abort(status.HTTP_404_NOT_FOUND, f"Account with id '{id}', not found!")
return account.serialize(), status.HTTP_200_OK
```

This was the first pull request Codex reviewed for me, and it caught something I'd missed. The route took the id as plain text, so a request with letters in it went all the way to the database and came back as a server error:

```text
GET /accounts/abc    500 Internal Server Error   (before)
GET /accounts/abc    404 Not Found               (after)
```

Later that night I declared the id as a number, `<int:id>`, to match the update and delete routes. Now Flask turns `abc` away with a 404 before the database is even asked.

### Update an account

```text
As a       customer or service consumer
I need     to update the details of an existing account
So that    I can keep customer information accurate and up to date
```

[Pull request #11](https://github.com/Codexgrey/devops-capstone-project/pull/11) tests the update by creating an account, giving it a new name and checking that the new name comes back. Test data doesn't have to be boring:

```python
new_acc = response.get_json()
new_acc["name"] = "Gollum Smaug"
res = self.client.put(
    f"{BASE_URL}/{new_acc['id']}",
    json=new_acc,
    content_type="application/json"
)
self.assertEqual(res.status_code, status.HTTP_200_OK)
```

This story turned into a proper back-and-forth with Codex. It pointed out that the two routes that take a body disagreed about requests that weren't JSON:

```text
Body sent without "Content-Type: application/json"

POST /accounts      415 Unsupported Media Type
PUT  /accounts/1    400 Bad Request              (before)
PUT  /accounts/1    415 Unsupported Media Type   (after)
```

Here's how it went:

1. I asked Codex for an example of the problem.
2. I changed the test to send the JSON content type.
3. I asked Codex to review again, and it found nothing this time.
4. I gave the update route the same content type check that create already had.

That check is one line at the top of the route:

```python
check_content_type("application/json")
```

Now both routes turn away anything that isn't JSON with the same answer.

### Delete an account

```text
As a       customer or administrator
I need     to delete an existing account from the service
So that    obsolete or requested-for-removal customer data is erased
```

The test in [pull request #12](https://github.com/Codexgrey/devops-capstone-project/pull/12) creates an account, deletes it and expects a 204, which means "done, nothing to send back". My first version answered 404 when the account didn't exist. But the story's details say 204 "whether the account existed or not". That's what makes a delete idempotent: asking twice leaves things exactly as they were, so both requests should get the same answer. Later that night I took the existence check out:

```text
DELETE /accounts/1    204   the account is deleted
DELETE /accounts/1    204   already gone, same answer
```

### List all accounts

```text
As a       administrator
I need     to retrieve a list of all accounts in the service
So that    I can view all registered accounts at once
```

[Pull request #13](https://github.com/Codexgrey/devops-capstone-project/pull/13) added the list route, which returns every account as a JSON list, or an empty list if there are none. Its test creates five accounts and checks that five come back.

Then [pull request #14](https://github.com/Codexgrey/devops-capstone-project/pull/14) added one last test, for a request the API doesn't support. A `DELETE` on the whole collection, with no id, should get a 405 (method not allowed) rather than wipe anything. That made 23 tests in all, and Sprint 1 was done.

## Sprint 2: CI and security

The stories in this sprint:

- [Automate the continuous integration checks](https://github.com/Codexgrey/devops-capstone-project/issues/15)
- [Add security headers and CORS policies](https://github.com/Codexgrey/devops-capstone-project/issues/16)

I planned Sprint 2 on 18 December, and both of its stories were new, so I wrote them that day.

### Automate the continuous integration checks

```text
As a       developer
I need     automation to build and test every pull request
So that    I do not have to rely on manual testing of each request,
           which is time-consuming
```

The story asked for GitHub Actions to lint and test every pull request against a `postgres:alpine` database, and for a build badge in the README. My workflow runs the job in a Python container and starts PostgreSQL beside it as a service container. The health check makes the job wait until the database answers:

```yaml
jobs:
  build:
    runs-on: ubuntu-latest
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

After that, the job runs four steps:

```text
1. Checkout
2. Install dependencies
3. Lint with flake8              the same two passes as "make lint"
4. Run unit tests with nose      against the PostgreSQL service
```

I opened [pull request #17](https://github.com/Codexgrey/devops-capstone-project/pull/17), merged it, and the very first run went red. Not on a test, either: the tests never got the chance to run. flake8 stopped the job on six style errors I'd left in `routes.py` during Sprint 1:

```text
E302  expected 2 blank lines                 3 times
W293  blank line contains whitespace         2 times
E225  missing whitespace around operator     1 time
```

The next half hour got a little tangled, I'll admit:

1. [Pull request #18](https://github.com/Codexgrey/devops-capstone-project/pull/18) reverted the workflow.
2. [Pull request #19](https://github.com/Codexgrey/devops-capstone-project/pull/19) fixed the six errors, but with the workflow gone from main, nothing checked it.
3. [Pull request #20](https://github.com/Codexgrey/devops-capstone-project/pull/20) reverted that fix too.
4. [Pull request #21](https://github.com/Codexgrey/devops-capstone-project/pull/21) brought the workflow back and carried the same fix in one go.

That run went green, the badge went green with it, and every run since has passed.

GitGuardian, which also scans my pull requests, flagged the test database's password in the workflow file. It's a throwaway database that only lives as long as the job, but the scanner has a point: a repository secret would do the same job without the warning.

### Add security headers and CORS policies

```text
As a       service provider
I need     my service to use security headers and CORS policies
So that    my web site is not vulnerable to CORS attacks
```

The story named the tools: Flask-Talisman for the security headers, and Flask-Cors for the cross-origin policy, which decides which other websites may call the API from a browser. [Pull request #22](https://github.com/Codexgrey/devops-capstone-project/pull/22) added them one at a time, each with its own test. Talisman went in first, with a test that checks for four headers:

```python
headers = {
    'X-Frame-Options': 'SAMEORIGIN',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': 'default-src \'self\'; object-src \'none\'',
    'Referrer-Policy': 'strict-origin-when-cross-origin'
}
```

In plain words, here's what each one does:

- `X-Frame-Options` stops other sites from showing the service inside a frame on their own pages.
- `X-Content-Type-Options` stops browsers from guessing what a response contains.
- `Content-Security-Policy` only allows content that comes from the service itself.
- `Referrer-Policy` limits what the browser tells other sites about where a visitor came from.

Talisman also redirects plain HTTP to HTTPS by default, so the tests send their requests over HTTPS and switch that redirect off with `force_https = False`.

CORS came next, with a test that expects this header on every response:

```text
Access-Control-Allow-Origin: *
```

Once both tests passed, I started the service in one terminal and asked for its headers from another:

```bash
honcho start
curl -I localhost:5000
```

It's one thing to watch a test pass. It's another to see the headers come back from the running service.

## Sprint 3: Docker, Kubernetes and a pipeline

The stories in this sprint:

- [Containerize the microservice using Docker](https://github.com/Codexgrey/devops-capstone-project/issues/7)
- [Deploy the Docker image to Kubernetes](https://github.com/Codexgrey/devops-capstone-project/issues/8)
- [Create a CD pipeline to automate deployment to Kubernetes](https://github.com/Codexgrey/devops-capstone-project/issues/23)

When I planned Sprint 3 on 22 December, I brought the Docker and Kubernetes stories in from the backlog and wrote one more, for a delivery pipeline.

### Containerize the microservice using Docker

```text
As a       developer
I need     to containerize my microservice using Docker
So that    I can deploy it easily with all of its dependencies
```

The story listed what the image needed:

- a `python:3.9-slim` base image
- every Python package in `requirements.txt`
- a user that isn't `root`
- the `gunicorn` web server as the entry point

[Pull request #24](https://github.com/Codexgrey/devops-capstone-project/pull/24) is a single Dockerfile that does exactly that. It installs the requirements before it copies the code, so changing the code doesn't reinstall every package. It's the same order I wrote about in [my CI/CD project](#writing/ci-workflow-for-a-flask-service):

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

I built the image with `docker build`, then ran it with `docker run` to check it worked.

### Deploy the Docker image to Kubernetes

```text
As a       service provider
I need     my service to run on Kubernetes
So that    I can easily scale and manage the service
```

[Pull request #25](https://github.com/Codexgrey/devops-capstone-project/pull/25) added two Kubernetes manifests in the `deploy/` folder:

- `deployment.yaml` runs three copies of the image, called replicas.
- `service.yaml` puts the three behind one address on port 8080.

The deployment reads the database's name, user and password from a Kubernetes secret called `postgresql`, so no password sits in the file:

```yaml
spec:
  replicas: 3
  ...
        env:
          - name: DATABASE_HOST
            value: postgresql
          - name: DATABASE_PASSWORD
            valueFrom:
              secretKeyRef:
                name: postgresql
                key: database-password
```

I applied both manifests to the lab's OpenShift cluster with `oc create`, exposed the service, and checked that everything was running:

```bash
oc get all -l app=accounts
```

The story's assumptions said these manifests could come in handy for a CD pipeline later. They did, the very next day.

### Create a CD pipeline to automate deployment to Kubernetes

```text
As a       developer
I need     to create a CD pipeline to automate deployment to Kubernetes
So that    the developers are not wasting their time doing it manually
```

This is the story that pulls everything together. The pipeline had to clone the code, lint it, test it, build the image and deploy it to OpenShift, started by hand for this first version. The template already had a Tekton pipeline with two tasks: `init`, which empties the shared workspace, and `clone`. I added the other four over two pull requests.

![Diagram of the Tekton pipeline cd-pipeline: init empties the workspace, clone checks out the branch, then lint with flake8 and tests with nose on SQLite run side by side, build makes the image with buildah once both pass, and deploy runs oc apply on the deploy folder.](posts/an-accounts-service-from-stories-to-openshift/cd-pipeline.svg =760x824 "The six tasks of cd-pipeline and their order, drawn from tekton/pipeline.yaml.")

[Pull request #26](https://github.com/Codexgrey/devops-capstone-project/pull/26) added `lint`, using the flake8 task from the Tekton catalog. It lints the whole repository, where my GitHub workflow only lints the `service/` folder. So the same pull request had to clean up five style errors in the tests that CI had been letting through for days.

[Pull request #27](https://github.com/Codexgrey/devops-capstone-project/pull/27) added the rest, a commit at a time:

- `tests` runs the test suite with a nose task I added to `tekton/tasks.yaml`. It runs side by side with `lint`, on SQLite, so the pipeline needs no database of its own.
- `build` waits for both, then builds the Dockerfile with buildah and pushes the image to OpenShift's internal registry.
- `deploy` writes the new image's name into `deployment.yaml`, where I'd left an `IMAGE_NAME_HERE` placeholder, and applies the whole `deploy/` folder.

Here's the script the `deploy` task runs:

```bash
echo "Updating manifest..."
sed -i "s|IMAGE_NAME_HERE|$(params.build-image)|g" deploy/deployment.yaml
cat deploy/deployment.yaml
echo "Deploying to OpenShift..."
oc apply -f deploy/
oc get pods -l app=accounts
```

Then I applied the pipeline to the cluster, started a run with `tkn pipeline start`, and watched it work through every task. I saved the whole run in the repository as `pipelinerun.txt`. These are the lines I was waiting for, one task at a time:

```text
[lint : flake8] 0
[tests : nosetests] Ran 25 tests in 22.473s
[tests : nosetests] OK
[build : build-and-push] STEP 9/9: CMD ["gunicorn", ...]
[deploy : oc] deployment.apps/accounts created
[deploy : oc] service/accounts created
[deploy : oc] NAME                        READY   STATUS              RESTARTS   AGE
[deploy : oc] accounts-5f8bf68c89-92lrv   0/1     ContainerCreating   0          0s
[deploy : oc] accounts-5f8bf68c89-d49f7   0/1     ContainerCreating   0          0s
[deploy : oc] accounts-5f8bf68c89-mcf58   0/1     ContainerCreating   0          0s
```

No lint errors, all 25 tests passing, the image built in nine steps, and three pods starting up. Eight days earlier this repository was a half-finished template, and now a pipeline I'd written was rolling it out to OpenShift. That was a really good feeling.

Codex left two good notes on that last pull request:

- `oc get pods` is only a snapshot taken a moment after the deploy, so the task passes even if the pods never start. `oc rollout status deployment/accounts` would wait for them, and fail if they don't come up.
- My nose task runs the test suite twice, once from a fixed command and once with the pipeline's arguments. That's why the full log shows two runs of about 21 seconds each, where one would do.

Both are small fixes.

## Lessons learnt

- Clear the lint debt before you switch on the check that enforces it. My first CI run didn't test anything; it failed on whitespace from the sprint before.
- Lint the same files everywhere. `make lint` and the pipeline checked the whole repository, but the GitHub workflow only checked `service/`, so style errors in the tests slipped past CI for days.
- A coverage number depends on where you measure it. The same 25 tests report 96% with the lab's default settings and 94% in CI, where the database address is set from outside, so the lines that build it never run there.
- Read the acceptance criteria as if they were tests. "Whether the account existed or not" was in the delete story from day one.
- A green pipeline isn't the same as a running service. Until the deploy step waits for the rollout, a successful run only proves the manifests were accepted.
