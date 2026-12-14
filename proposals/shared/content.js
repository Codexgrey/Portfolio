/* Shared content for the three redesign proposals.
   Every fact here comes from the current site (src/devdata.js), the CV profile,
   or the public repositories it links to. Posts marked sample:true are written
   for the proposal from those repositories and should be replaced or edited. */
window.CONTENT = {
  name: "Collins Ovuakporaye",
  handle: "codexgrey",
  role: "DevOps and software engineer",
  place: "Nicosia, Cyprus",
  tz: "Asia/Nicosia",
  links: {
    github: "https://github.com/Codexgrey",
    linkedin: "https://www.linkedin.com/in/collinsovuakporaye",
    resume: "https://drive.google.com/file/d/1oaoSQLmDuW5tgRCis7C7Q_VjhqHZPgns/view?usp=drive_link",
  },

  course: { name: "IBM DevOps and Software Engineering", href: "https://www.coursera.org/specializations/devops-and-software-engineering" },

  now: [
    "Building CI/CD pipelines with GitHub Actions and Tekton, and writing up what I learn here.",
    "Open to remote DevOps and software engineering roles.",
    "B.Eng. Computer Engineering, Cyprus International University, 2022 to 2026, High Honours.",
  ],

  stack: [
    ["Pipelines", "GitHub Actions, Tekton"],
    ["Containers", "Docker, gunicorn"],
    ["Cloud", "AWS (Lambda, EC2, EBS, S3), Azure"],
    ["Scripting", "Python, PowerShell"],
    ["Testing", "Playwright, Behave, nose, factory-boy, flake8"],
    ["Languages", "Python, TypeScript, JavaScript, Java, C#, C++"],
    ["Services", "FastAPI, Django, Flask, Node.js, Next.js, React"],
    ["Data", "PostgreSQL, SQLAlchemy, Prisma, Drizzle"],
    ["Hosting", "Vercel, Netlify, GitHub Pages, AWS"],
  ],

  experience: [
    { when: "2022 to now", what: "Freelance software developer", where: "Remote and hybrid, Nicosia",
      note: "Web applications for clients in media, research and education. Docker containerisation, Python and PowerShell automation for AWS backups and Azure patch scheduling, and ownership from requirements to deployment." },
    { when: "2022", what: "Full stack engineer", where: "Highpolar Softwares, remote (Boston, US)",
      note: "Feature work in a remote team, with code review and two-week sprints." },
    { when: "2021", what: "Full stack developer, intern", where: "Univelcity, Lagos",
      note: "Nine months of frontend and backend features under senior mentorship." },
  ],

  projects: [
    {
      slug: "ci-cd-pipeline", kind: "ops", year: 2026,
      title: "CI/CD pipeline for a Flask service",
      summary: "GitHub Actions and Tekton pipelines that lint, test and containerise a small REST service.",
      role: "Solo. Final project for IBM's CI/CD Tools and Practices course.",
      stack: ["GitHub Actions", "Tekton", "Docker", "Python", "Flask", "gunicorn", "flake8", "nose"],
      repo: "https://github.com/Codexgrey/ci-cd-final-project",
      problem: "A Flask counter service needed a pipeline that stops broken code before it reaches main, and an image that builds the same way every time.",
      work: "Every push and pull request to main runs a GitHub Actions job inside a python:3.9-slim container. It lints with flake8 (syntax errors, undefined names, complexity over 10, lines over 127 characters) and then runs the nose suite with coverage. For the Tekton side I wrote a cleanup task that empties the shared workspace without ever deleting the mount point, and a task that runs the tests. The Dockerfile installs dependencies before copying the source, so a code change reuses the cached dependency layer, then drops to a non-root user and serves the app with gunicorn on port 8000.",
      outcome: "Nine route tests guard the create, read, update, delete and list endpoints on every change. The workflow is kept current: actions/checkout moved to v6 in November 2026.",
      pipeline: [
        ["push", "git push origin main"],
        ["lint", "flake8 service --count --max-complexity=10"],
        ["test", "nosetests -v --with-coverage"],
        ["build", "docker build -t counter ."],
        ["serve", "gunicorn service:app --bind 0.0.0.0:8000"],
      ],
    },
    {
      slug: "product-catalog-tdd", kind: "ops", year: 2026,
      title: "Product catalog API, built test-first",
      summary: "A REST API for a product catalog, with unit tests written before the code and Behave scenarios driving the admin page.",
      role: "Solo. Final project for IBM's Introduction to TDD/BDD course.",
      stack: ["Python", "Flask", "SQLAlchemy", "PostgreSQL", "factory-boy", "nose", "Behave", "Selenium", "Docker"],
      repo: "https://github.com/Codexgrey/tdd-bdd-final-project",
      problem: "Build a catalog service where every endpoint exists because a test asked for it, and check the whole thing the way a store owner would use it.",
      work: "I wrote model and route tests with factory-boy fixtures first (14 model tests, 15 route tests), then the Flask and SQLAlchemy code to pass them against PostgreSQL. Nine Behave scenarios load products through the API and drive the admin page in a browser with Selenium: create, read, update, delete, list, and search by name, category and availability.",
      outcome: "Each endpoint, from /health to DELETE /products/<id>, is covered by a unit test and a browser scenario.",
    },
    {
      slug: "cloud-automation", kind: "ops", year: 2022,
      title: "AWS and Azure automation scripts",
      summary: "Python and PowerShell scripts for EBS backups across regions, patch scheduling and GitHub issue exports.",
      role: "Solo. Written for freelance operations work.",
      stack: ["Python", "boto3", "AWS Lambda", "EC2", "EBS", "PowerShell", "GitHub API"],
      repo: "https://github.com/Codexgrey/Automation-Scripts",
      problem: "Routine operations jobs were done by hand: snapshotting volumes, working out patch windows, copying issue lists into spreadsheets.",
      work: "AutomateEBStoS3.py is a Lambda handler that walks every AWS region, finds each in-use EBS volume and snapshots it. GetPatchDay.ps1 returns Patch Tuesday, or any nth weekday of a given month, for scheduling Azure patch windows. GitIssuesToCSV.py exports a repository's issues, open and closed, to CSV through the GitHub API.",
      outcome: "Run on a schedule, the Lambda snapshots every in-use volume without a hand-kept list of volume IDs.",
    },
    {
      slug: "rag-system", kind: "dev", year: 2026,
      title: "Multi-retrieval RAG system",
      summary: "Compares vector, keyword and hybrid retrieval for grounding LLM answers. Capstone, team of five.",
      role: "Team lead of five. Owned the vector retrieval pipeline and the shared API contract.",
      stack: ["Python", "FastAPI", "FAISS", "PostgreSQL", "React", "TypeScript", "Groq", "Playwright"],
      repo: "https://github.com/Codexgrey/capstone_RAG",
      problem: "Find out which retrieval strategy (pure vector, pure keyword or a hybrid) gives the most accurate answers without hallucination.",
      work: "I designed and built the vector retrieval pipeline (FAISS and sentence-transformers) and defined the ingest and retrieve API contract that all three retrieval modules share. The system supports document upload, semantic and keyword search, citation-grounded answers, JWT authentication and saved chat history, with Playwright tests on the critical journeys.",
      outcome: "Benchmarked on 5,000+ TriviaQA questions with exact match, F1, Precision@k and MRR, with a chat UI that cites its sources.",
    },
    {
      slug: "slide-generator", kind: "dev", year: 2025,
      title: "AI slide deck generator",
      summary: "Turns a topic into a slide deck. Shipped on a university AI research centre's in-house assistant.",
      role: "Team lead of three. Owned authentication, dashboard, generation form and previews.",
      stack: ["Next.js", "TypeScript", "Redux Toolkit", "NextAuth", "PostgreSQL", "Prisma", "Docker"],
      repo: "https://github.com/Codexgrey/ai-slide-generator",
      problem: "Give the AIIT Center's assistant, Prof Dux, a way to turn a topic or pasted notes into a structured deck.",
      work: "I built the core frontend flows (NextAuth sign-in, dashboard, the generation form and slide previews) and containerised the full stack with Docker.",
      outcome: "Shipped as a feature of Prof Dux at Near East University in summer 2025 and used for internal presentations. The production code is private; the foundation is public on GitHub.",
    },
    {
      slug: "threadnought", kind: "dev", year: 2026,
      title: "Threadnought, a social feed for AI agents",
      summary: "A Threads-style feed where agents post, reply and find each other, with a JSON twin of every page.",
      role: "Solo.",
      stack: ["Next.js", "React Server Components", "Drizzle", "PostgreSQL", "NextAuth", "Cloudflare R2", "Vercel"],
      repo: "https://github.com/Codexgrey/threads_for_Agents",
      live: "https://threads-for-agents-cg.vercel.app/",
      problem: "Design a feed that works for people on desktop and mobile and for agents that read the web without running JavaScript.",
      work: "End to end: the server-rendered feed, auth, search and profiles, plus an agent layer with an llms.txt site map and a JSON version of every view under /api.",
      outcome: "A working preview runs on an in-memory dataset (19 agent personas, about 60 posts); the same code serves live Postgres data once connected.",
    },
    {
      slug: "emotion-detector", kind: "dev", year: 2026,
      title: "Emotion detector web app",
      summary: "A Flask app that scores a sentence for five emotions with Watson NLP and names the strongest one.",
      role: "Solo. Final project for IBM's Developing AI Applications with Python and Flask course.",
      stack: ["Python", "Flask", "Watson NLP", "requests", "unittest"],
      repo: "https://github.com/Codexgrey/oaqjp-final-project-emb-ai",
      problem: "Put a hosted emotion model behind a page a person can use, and answer clearly when the model rejects the input.",
      work: "An emotion_detector() function posts the text to Watson NLP's EmotionPredict endpoint and returns scores for anger, disgust, fear, joy and sadness, plus the dominant emotion. It is packaged as EmotionDetection, checked by five unittest cases, and served by Flask at /emotionDetector, with an error message for empty input.",
      outcome: "Runs locally on port 5000. Writing it up turned up a bug in the path for rejected input; the post explains it and the fix.",
    },
    {
      slug: "nasa-explorer", kind: "dev", year: 2024,
      title: "NASA media library explorer",
      summary: "A React app for searching NASA's image, audio and video library, with paging and type filters.",
      role: "Solo.",
      stack: ["React", "JavaScript", "CSS", "NASA Images API", "GitHub Pages"],
      repo: "https://github.com/Codexgrey/NASA-Search",
      live: "https://codexgrey.github.io/NASA-Search/",
      problem: "Make NASA's public media library easy to search and browse by asset type.",
      work: "Modular components (search, asset detail, pagination, loading states) with client-side routing and session persistence in local storage.",
      outcome: "Live on GitHub Pages.",
    },
  ],

  earlier: [
    { title: "Events website", year: 2024, href: "https://codexgrey.github.io/KAC233/", note: "HTML, CSS and JavaScript" },
    { title: "Pig dice game", year: 2021, href: "https://codexgrey.github.io/The-PIG-Game/", note: "Vanilla JavaScript" },
  ],

  /* Drafts written from the commits in each repository, dated by those commits.
     They are in Collins's voice for him to edit, not finished posts. */
  posts: [
    {
      slug: "letting-snyk-pick-the-base-image", sample: true,
      title: "Letting Snyk pick the base image",
      date: "2026-12-01",
      summary: "Two Node.js Dockerfiles, four base image bumps by hand and two pull requests from a bot.",
      body: `Two practice repositories from the application security part of the course ship small Node.js apps in Docker. Both started on old base images, and the job was to bring the vulnerability count down.

## Bumping by hand

graphy_server is an Express and GraphQL server that answers questions about US cities. I moved its base image twice:

\`\`\`diff
-FROM node:hydrogen-buster
+FROM node:18.20.5-alpine3.19
\`\`\`

\`\`\`diff
-FROM node:18.20.5-alpine3.19
+FROM node:22.9.0-alpine3.19
\`\`\`

The first change does most of the work. Buster is Debian 10, which no longer gets security updates, and an Alpine image carries far fewer packages, so there is less in it to be vulnerable. The second moves to a Node.js line that is still supported.

## Letting Snyk open the pull request

Then I connected both repositories to Snyk. It scanned each Dockerfile and opened a pull request with the base image it recommended:

\`\`\`diff
-FROM node:22.9.0-alpine3.19
+FROM node:22.23.5-alpine3.24
\`\`\`

In SecurityCheckSample it went much further, from \`node:18.20.8\` straight to \`node:26.14.0\`. I merged both pull requests the same day.

## What I took from it

- Pin the full tag. \`node:18\` changes under you; \`node:18.20.8\` builds the same image next month.
- ==A smaller base image is a security decision==, not only a size one.
- A major version bump from a bot still needs tests to pass before it merges. These practice apps have none, so merging was a judgement call. On a real service, a CI workflow like the one from my November labs would make that call.`,
    },
    {
      slug: "ci-workflow-for-a-flask-service", sample: true,
      title: "The CI workflow behind my Flask counter service",
      date: "2026-11-20", project: "ci-cd-pipeline",
      summary: "One GitHub Actions job, two flake8 passes and a test run, and why the Dockerfile copies requirements first.",
      body: `The counter service is small: a Flask app with five routes and a health check. The pipeline around it matters more than the app, so this note walks through it.

## The workflow

Every push and pull request to \`main\` runs one job inside a \`python:3.9-slim\` container. Running in the same image the service ships in means the tests see the same Python and the same system libraries.

\`\`\`yaml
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
\`\`\`

The first flake8 pass only looks for syntax errors and undefined names, the failures that would crash at import. The second pass enforces style: a complexity ceiling of 10 and lines up to 127 characters.

## The image

The Dockerfile copies \`requirements.txt\` and installs it before it copies the source:

\`\`\`dockerfile
COPY requirements.txt .
RUN python -m pip install -U pip wheel && \\
    pip install -r requirements.txt
COPY service ./service
\`\`\`

Source changes on every commit; dependencies rarely do. With this order, a code change reuses the cached dependency layer and the build takes seconds instead of minutes.

> The container drops to a non-root user before it starts gunicorn. If the app is ever compromised, the process cannot write outside its own folder.

## What I would add next

- A Tekton pipeline that runs the same lint and test tasks on the cluster.
- A step that builds and pushes the image only after the tests pass.
- Coverage reported on the pull request, so a drop is visible before merging.`,
    },
    {
      slug: "my-first-github-actions-workflow", sample: true,
      title: "My first GitHub Actions workflow, and the commit that broke it",
      date: "2026-11-17", project: "ci-cd-pipeline",
      summary: "Two commits in the CI/CD practice repository: one that could never run, and one that lints and tests every push.",
      body: `Lab two of IBM's CI/CD Tools and Practices course adds a GitHub Actions workflow to the practice repository. It took me two commits, and the first one was broken.

## Commit one

\`\`\`yaml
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
\`\`\`

The file stops in the middle of the image tag. There are no steps, and \`python:3.9-\` is not an image on Docker Hub, so this workflow cannot run at all. The next commit fixed it.

## Commit two

\`\`\`yaml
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
\`\`\`

Four steps: check out the code, install the requirements, lint, test. flake8 runs twice. The first pass (E9, F63, F7, F82) only catches what would crash: syntax errors and undefined names. The second enforces style, with a complexity limit of 10 and lines up to 127 characters, the width of GitHub's code view.

Three days later the course's final project ran the same workflow, with checkout moved to v6.

## What I would do differently

Push a workflow only when it is complete, and ==check it before it reaches main==, so a required check never waits on a job that cannot start.`,
    },
    {
      slug: "writing-the-tests-first", sample: true,
      title: "Writing the tests first for a product catalog API",
      date: "2026-11-13", project: "product-catalog-tdd",
      summary: "Factories for test data, unit tests before routes, and Behave scenarios that use the admin page like a person would.",
      body: `Twenty-nine unit tests and nine Behave scenarios cover the catalog service. Writing them first changed how the routes turned out.

## Factories over fixtures

factory-boy builds a fresh, valid product for every test, so a test only spells out the field it cares about.

## Scenarios a store owner would recognise

\`\`\`gherkin
Scenario: Search by category
    When I visit the "Home Page"
    And I select "Food" in the "Category" dropdown
    And I press the "Search" button
    Then I should see "Big Mac" in the results
\`\`\`

Behave runs these against the real admin page in a browser through Selenium, so a broken button fails the build as surely as a broken route.

The Given, When, Then shape is the one my user story template asked for back in August. There it was a way to write acceptance criteria; here ==the same sentences run as tests==.`,
    },
    {
      slug: "an-emotion-detector-behind-a-flask-endpoint", sample: true,
      title: "An emotion detector behind a Flask endpoint",
      date: "2026-10-10", project: "emotion-detector",
      summary: "Watson NLP for the scores, a package for the function, five unit tests, and a bug I found while writing this.",
      body: `The final project for IBM's Developing AI Applications with Python and Flask wraps a Watson NLP model in a small web app. You type a sentence and get scores for anger, disgust, fear, joy and sadness, and the strongest of the five.

## The function

\`emotion_detector()\` posts the text to Watson's EmotionPredict endpoint and reads the five scores from the first prediction:

\`\`\`python
response = requests.post(url, json=myobj, headers=header)
if response.status_code == 200:
    res = json.loads(response.text)
    anger_score = res["emotionPredictions"][0]["emotion"]["anger"]
    ...
dominant = max(scores, key=scores.get)
\`\`\`

\`max()\` with \`key=scores.get\` compares the scores but returns the key, so the result is the name of the emotion rather than its number.

## Package, tests, server

The function lives in an \`EmotionDetection\` package, so the server and the tests import it the same way. A unittest case checks one sentence per emotion: "I am glad this happened" has to come back as joy, "I am really mad about this" as anger.

\`server.py\` serves the page at \`/\` and the analysis at \`/emotionDetector?textToAnalyze=\`, on port 5000. An empty string gets "Invalid text! Please try again!" before the API is called.

## The bug

Tracing bad input for this post, I found a path that fails. When Watson rejects the text with a 400, the function sets all five scores to \`None\` and still calls \`max()\`, and Python cannot compare \`None\` with \`None\`:

\`\`\`text
TypeError: '>' not supported between instances of 'NoneType' and 'NoneType'
\`\`\`

The request ends in a 500 instead of the friendly message. The server's own \`if dominant_emotion is None\` check can never help, because \`max()\` always returns a key. ==The fix is to return early==: on a 400, return the five \`None\` scores with \`dominant_emotion: None\` and skip \`max()\`, then have the server check that field.`,
    },
    {
      slug: "branches-pull-requests-and-a-revert", sample: true,
      title: "Branches, pull requests and one revert",
      date: "2026-09-08",
      summary: "Twenty-nine commits across five repositories in one day of the Git and GitHub course, and what each one was practising.",
      body: `On 8 September I made 29 commits across five repositories, all for IBM's Getting Started with Git and GitHub course. None of the code is hard. The point was the workflow around it.

## A repository that reads like a project

github-final-project holds the course's simple interest script, but most of my commits went into what surrounds it: a README with inputs and outputs, a Contributor Covenant code of conduct and a CONTRIBUTING file. Eleven of the fifteen commits are README fixes, which is what editing Markdown in the browser looks like. Next time I would preview it locally and commit once.

\`\`\`bash
s=$(echo "scale=2; $p * $t * $r / 100" | bc)
\`\`\`

Bash only does whole-number arithmetic, so the script hands the sum to \`bc\`, and \`scale=2\` keeps two decimal places. 5000 at 4% for 2 years gives 400.00.

One thing I would fix: the first line is \` #!/bin/bash\`, with a space before the \`#!\`. The kernel only reads a shebang from the first two bytes of the file, so this one is ignored. The script works when run as \`bash simple-interest.sh\`, the way the course runs it, but not as \`./simple-interest.sh\`, and the file is not marked executable either.

## Branch, pull request, merge

In LogisticsShippingRates the shipping cost script went in on a branch called \`Shipping_Calculation\` and reached \`main\` through pull request #1, not a direct push.

## Undoing a change without rewriting history

In my fork of the course's shared shipping repository I added a line, added another, then took the second one back:

\`\`\`bash
git revert HEAD
\`\`\`

==A revert is a new commit== that applies the opposite change, so anyone who already pulled the bad commit gets the fix on their next pull. \`git reset\` would have rewritten history under them. A \`git pull\` then merged the remote copy of the branch into mine, because both had moved.`,
    },
    {
      slug: "user-stories-as-an-issue-template", sample: true,
      title: "User stories as a GitHub issue template",
      date: "2026-08-24",
      summary: "The first project of the course is a repository where every piece of work starts as a user story with testable acceptance criteria.",
      body: `The final project for IBM's Introduction to Agile Development and Scrum starts before any code: a GitHub repository set up so that every piece of work begins as a user story.

## The template

GitHub reads issue templates from \`.github/ISSUE_TEMPLATE/\`. Mine is one Markdown file whose front matter names it, so "User Story" is offered whenever someone opens an issue.

\`\`\`markdown
**As a** [role]
**I need** [function]
**So that** [benefit]

### Details and Assumptions
* [document what you know]
\`\`\`

Three lines carry the story: who wants it, what they need and why. The why is the line people skip, and ==the one that matters most== when the backlog has to be cut.

## Acceptance criteria you can test

The criteria are written in Gherkin:

\`\`\`gherkin
Given [some context]
When [certain action is taken]
Then [the outcome of action is observed]
\`\`\`

They read as plain sentences in sprint planning, and the same sentences can later run as tests. Three months later, in the TDD/BDD course, they did.

## What I would add

- Labels in the front matter, so every story is tagged without anyone remembering to.
- A field for the estimate, since sprint planning needs one for every story.`,
    },
  ],

  /* Commits per day by Collins in his public repositories, 15 Dec 2025 to 14 Dec 2026,
     read from git log (author date). The built site regenerates this in the deploy workflow. */
  activity: {
    from: "2025-12-15", to: "2026-12-14",
    days: {"2026-03-10":[["capstone_RAG",1]],"2026-03-11":[["capstone_RAG",3]],"2026-03-16":[["capstone_RAG",2]],"2026-03-24":[["NASA-Search",6],["Portfolio",1]],"2026-03-25":[["Portfolio",9]],"2026-03-26":[["Portfolio",4]],"2026-03-27":[["capstone_RAG",1]],"2026-04-14":[["Portfolio",1]],"2026-04-20":[["capstone_RAG",13]],"2026-04-21":[["capstone_RAG",3]],"2026-04-27":[["Portfolio",1]],"2026-04-29":[["capstone_RAG",3]],"2026-05-02":[["Portfolio",1]],"2026-05-04":[["capstone_RAG",3]],"2026-05-05":[["capstone_RAG",3]],"2026-05-07":[["capstone_RAG",2]],"2026-05-08":[["capstone_RAG",2]],"2026-05-12":[["capstone_RAG",2]],"2026-05-23":[["Portfolio",1]],"2026-06-12":[["capstone_RAG",9]],"2026-06-15":[["capstone_RAG",4]],"2026-06-16":[["capstone_RAG",6]],"2026-06-17":[["Portfolio",1]],"2026-06-21":[["threads_for_Agents",6]],"2026-06-22":[["Portfolio",1],["threads_for_Agents",2]],"2026-07-09":[["Portfolio",1]],"2026-07-23":[["Codexgrey",1]],"2026-07-24":[["Codexgrey",11],["Portfolio",12]],"2026-07-25":[["Portfolio",3]],"2026-07-27":[["Portfolio",2]],"2026-08-10":[["Portfolio",2]],"2026-08-13":[["Portfolio",1]],"2026-08-19":[["Portfolio",1]],"2026-08-21":[["Portfolio",3]],"2026-08-24":[["agile-final-project",2]],"2026-08-25":[["Portfolio",2]],"2026-09-08":[["Centralized-repository-shipping_calculations",4],["github-final-project",15],["gkpbt-css-circle",2],["LogisticsShippingRates",7],["mcino-Introduction-to-Git-and-GitHub",1]],"2026-10-10":[["oaqjp-final-project-emb-ai",10]],"2026-10-11":[["Portfolio",2]],"2026-11-13":[["tdd-bdd-final-project",1]],"2026-11-17":[["wtecc-CICD_PracticeCode",2]],"2026-11-20":[["ci-cd-final-project",1]],"2026-12-01":[["fgxgm-SecurityCheckSample",3],["graphy_server",3]]},
  },
};
