---
title: "Letting Snyk pick the base image"
date: 2026-12-01
summary: "Two Node.js Dockerfiles, four base image bumps by hand and two pull requests from a bot."
---
Two practice repositories from the application security part of the specialization ship small Node.js apps in Docker. Both started on old base images, and the job was to bring the vulnerability count down.

## Bumping by hand

graphy_server is an Express and GraphQL server that answers questions about US cities. I moved its base image twice:

```diff
-FROM node:hydrogen-buster
+FROM node:18.20.5-alpine3.19
```

```diff
-FROM node:18.20.5-alpine3.19
+FROM node:22.9.0-alpine3.19
```

The first change does most of the work. Buster is Debian 10, which no longer gets security updates, and an Alpine image carries far fewer packages, so there is less in it to be vulnerable. The second moves to a Node.js line that is still supported.

## Letting Snyk open the pull request

Then I connected both repositories to Snyk. It scanned each Dockerfile and opened a pull request with the base image it recommended:

```diff
-FROM node:22.9.0-alpine3.19
+FROM node:22.23.5-alpine3.24
```

In SecurityCheckSample it went much further, from `node:18.20.8` straight to `node:26.14.0`. I merged both pull requests the same day.

## What I took from it

- Pin the full tag. `node:18` changes under you; `node:18.20.8` builds the same image next month.
- ==A smaller base image is a security decision==, not only a size one.
- A major version bump from a bot still needs tests to pass before it merges. These practice apps have none, so merging was a judgement call. On a real service, a CI workflow like the one from my November labs would make that call.
