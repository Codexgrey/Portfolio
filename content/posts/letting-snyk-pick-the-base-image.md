---
title: "Letting Snyk pick the base image"
date: 2026-12-01
project: "Application security labs"
repo: https://github.com/Codexgrey/graphy_server, https://github.com/Codexgrey/fgxgm-SecurityCheckSample
summary: "Two Node.js Dockerfiles, four base image bumps by hand, two pull requests from a bot, and what a container scan does not see."
---
IBM's Application Security for Developers and DevOps Professionals course spends its first three modules on how vulnerabilities get into software and how to find them: static and dynamic analysis, vulnerability scanning, the OWASP Top 10, and a lab that runs Snyk over source code. [The Security Best Practices module](https://www.coursera.org/learn/application-security-for-developers-devops/home/module/4), the last one, turns to fixing them: safe coding practices, keeping dependencies current and securing the development environment. It ends with two hands-on labs, a practice lab and a final lab, each built on a repository of a small Node.js app that ships in Docker.

Both repositories started on old base images, and the job was to bring the vulnerability count down.

## Why the base image matters

A container image is built on top of another one, named on the Dockerfile's first line. Everything in that base comes along: the operating system's packages, its libraries and the Node.js runtime. A scanner checks every one of them against databases of known vulnerabilities, so an old base image can bring dozens of findings into an app that has not changed a line.

## Bumping graphy_server by hand

graphy_server, the final lab, is an Express and GraphQL server that answers questions about US cities from a JSON file. The course's copy of it is built on `node:hydrogen-buster`: Node.js 18, nicknamed Hydrogen, on Debian 10, called Buster. I moved its base image twice:

```diff
-FROM node:hydrogen-buster
+FROM node:18.20.5-alpine3.19
```

```diff
-FROM node:18.20.5-alpine3.19
+FROM node:22.9.0-alpine3.19
```

The first change does most of the work. Buster no longer gets security updates, and an Alpine image carries far fewer packages, so there is less in it to be vulnerable. The second moves to a newer Node.js line.

The first change fixed something else too. The Dockerfile's `RUN` line ends with `apk update && apk upgrade`, which updates the operating system's packages while the image is built. `apk` is Alpine's package manager, and Debian does not have it, so on the Buster image that line could only fail. Back on Alpine it works, and it pulls in any package fixes released since the base image was published.

## SecurityCheckSample, the practice lab

The practice lab's app is a medical appointment system, with a React front end and an Express server. Its Dockerfile started on `node:18.12.1`, the full Debian-based image, which includes compilers and build tools an app at runtime never needs. I moved it twice within Node.js 18, to `18.17.1` and then `18.20.8`, the last release of that line.

## Letting Snyk open the pull request

Then I connected both repositories to Snyk. It reads each Dockerfile, looks up the vulnerabilities in the base image it names, and opens a pull request with the base image it recommends:

```diff
-FROM node:22.9.0-alpine3.19
+FROM node:22.23.5-alpine3.24
```

For graphy_server that was a patch release of the same Node.js line and a newer Alpine. In SecurityCheckSample it went much further, from `node:18.20.8` straight to `node:26.14.0`, eight major versions of Node.js. I merged both pull requests the same day.

## What the scan does not see

Snyk's Dockerfile check reads the `FROM` line. It does not build the image or start the app, and reading both repositories for this post showed why that matters.

graphy_server's source file opens with an instruction to the student, "Uncomment the lines of code which have been commented below to make the application secure", written as plain text rather than as a comment, so Node.js stops with a syntax error before the server starts. A few lines down, the session secret is written into the code. SecurityCheckSample's Dockerfile copies a `package.json`, an `index.js` and a `build` folder from the root of the repository, but the server's files live in `server/` and there is no `build` folder, so the build stops at that step. It also installs npm 9.1.3 globally, a 2022 release, on top of the much newer npm that Node.js 26 ships with.

Neither problem changes the scan result. Both decide whether the app runs at all.

## Lessons learnt

- Pin the full tag. `node:18` changes under you; `node:18.20.8` builds the same image next month.
- A smaller base image is a security decision, not only a size one. Alpine and slim images leave out what the app never uses.
- A clean scan is not a working app. Build the image and start it after every base image change; a few seconds of `docker build` and `docker run` would have caught both problems above.
- Secrets do not belong in code. A session secret belongs in an environment variable or a secret store, not in a file anyone with the repository can read.
- A major version bump from a bot still needs tests to pass before it merges. These practice apps have none, so merging was a judgement call. On a real service, a CI workflow like [the one from my November labs](#writing/ci-workflow-for-a-flask-service) would make that call.
