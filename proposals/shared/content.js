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

  posts: [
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
      slug: "snapshotting-ebs-volumes-across-regions", sample: true,
      title: "Snapshotting every in-use EBS volume, in every region, with one Lambda",
      date: "2026-10-02", project: "cloud-automation",
      summary: "Walking regions with boto3 instead of keeping a list of volume IDs that goes stale.",
      body: `A backup job that depends on a hand-kept list of volume IDs is already out of date. This Lambda asks AWS instead.

## How it works

1. Ask EC2 for every region.
2. In each region, list the volumes whose status is \`in-use\`.
3. Create a snapshot of each one, with a description that says which function made it.

\`\`\`python
for region in regions:
    ec2 = boto3.client('ec2', region_name=region)
    result = ec2.describe_volumes(
        Filters=[{"Name": "status", "Values": ["in-use"]}]
    )
    for volume in result['Volumes']:
        ec2.create_snapshot(
            VolumeId=volume['VolumeId'],
            Description="Created by Lambda backup function: ebs-snapshots",
        )
\`\`\`

## What it still needs

- A retention rule, so old snapshots are deleted after a set number of days.
- Tags on each snapshot, so costs can be traced back to the instance.`,
    },
    {
      slug: "writing-the-tests-first", sample: true,
      title: "Writing the tests first for a product catalog API",
      date: "2026-09-14", project: "product-catalog-tdd",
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

Behave runs these against the real admin page in a browser through Selenium, so a broken button fails the build as surely as a broken route.`,
    },
  ],
};
