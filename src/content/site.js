/* Everything the site says about Collins, except the posts, which are Markdown files in content/posts.
   In the "now" texts, a link is written [text](https://…) to another site or [text](#page) to a page here. */

const site = {
  "name": "Collins Ovuakporaye",
  "handle": "codexgrey",
  "brand": "Codexgrey",
  "role": "DevOps and Software Engineer",
  "place": "Nicosia, Cyprus",
  "tz": "Asia/Nicosia",
  "links": {
    "github": "https://github.com/Codexgrey",
    "linkedin": "https://www.linkedin.com/in/collinsovuakporaye",
    "resume": "https://drive.google.com/file/d/1oaoSQLmDuW5tgRCis7C7Q_VjhqHZPgns/view?usp=drive_link"
  },
  "specialization": {
    "name": "IBM DevOps and Software Engineering",
    "href": "https://www.coursera.org/specializations/devops-and-software-engineering"
  },
  "now": [
    {
      "label": "Building",
      "text": "My capstone project, course 15 of the [IBM DevOps and Software Engineering](https://www.coursera.org/specializations/devops-and-software-engineering) specialization on Coursera. Each project gets a write-up on the [blog](#writing)."
    },
    {
      "label": "Looking for",
      "text": "DevOps and Software Engineering roles. [Get in touch](#contact)"
    },
    {
      "label": "Studied",
      "text": "BSc. Computer Engineering, Cyprus International University, 2022 to 2026, High Honours"
    }
  ],
  "skills": [
    [
      "pipelines & containers",
      "GitHub Actions, Tekton, OpenShift Pipelines, Docker, gunicorn",
      "pipelines"
    ],
    [
      "testing, quality & security",
      "Playwright, Selenium, Behave, unittest, nose, factory-boy, pylint, flake8, Snyk",
      "testing"
    ],
    [
      "frameworks",
      "FastAPI, Django, Flask, Node.js, Next.js, React",
      "frameworks"
    ],
    [
      "languages & scripting",
      "Python, TypeScript, JavaScript, Bash, PowerShell, Java, C#, C++",
      "languages"
    ],
    [
      "data",
      "PostgreSQL, SQLAlchemy, Prisma, Drizzle",
      "data"
    ],
    [
      "cloud & hosting",
      "AWS (Lambda, EC2, EBS, S3), Azure, IBM Watson NLP, Vercel, Netlify, GitHub Pages",
      "cloud"
    ]
  ],
  "experience": [
    {
      "when": "2022 to now",
      "what": "freelance software engineer",
      "where": "Remote and Hybrid (Nicosia)",
      "note": "Web applications for clients in media, research and education. Docker containerisation, Python and PowerShell automation for AWS backups and Azure patch scheduling, and ownership from requirements to deployment."
    },
    {
      "when": "2022",
      "what": "full stack engineer",
      "where": "Highpolar Softwares, Remote (Boston, US)",
      "note": "Feature work in a remote team, with code review and two-week sprints."
    },
    {
      "when": "2021",
      "what": "full stack developer, intern",
      "where": "Univelcity, On-site (Lagos, Nigeria)",
      "note": "Nine months of frontend and backend features under senior mentorship."
    }
  ],
  "projects": [
    {
      "slug": "devops-capstone",
      "kind": "ops",
      "year": 2026,
      "title": "DevOps capstone: an accounts service on OpenShift",
      "summary": "A Flask accounts API built test-first over three sprints, with GitHub Actions CI, security headers, Docker, Kubernetes and a Tekton pipeline that deploys to OpenShift.",
      "role": "Solo. Capstone project, course 15 of IBM's DevOps and Software Engineering specialization.",
      "stack": [
        "Python",
        "Flask",
        "PostgreSQL",
        "nose",
        "flake8",
        "GitHub Actions",
        "Flask-Talisman",
        "Flask-Cors",
        "Docker",
        "Kubernetes",
        "OpenShift",
        "Tekton"
      ],
      "repo": "https://github.com/Codexgrey/devops-capstone-project",
      "problem": "A half-finished customer accounts service had to be finished the way a small team would: planned as user stories, built test-first, checked on every pull request, secured, packaged and delivered to Kubernetes without deploying by hand.",
      "work": "Ten user stories over three sprints, each with its own branch and pull request. Sprint 1 added the read, update, delete and list routes, each with its tests, for 23 tests on PostgreSQL. Sprint 2 added a GitHub Actions workflow that runs flake8 and nose against a postgres:alpine service container, then Flask-Talisman security headers and a Flask-Cors policy, each with its own test. Sprint 3 packaged the service in a python:3.9-slim image that runs gunicorn as a non-root user, deployed it to OpenShift as three replicas that read the database credentials from a Kubernetes secret, and added a Tekton pipeline: clone, lint and test side by side, build with buildah, then deploy with oc apply.",
      "outcome": "One pipeline run lints the code, passes all 25 tests, builds the image and rolls the service out to OpenShift as three pods."
    },
    {
      "slug": "ci-cd-pipeline",
      "kind": "ops",
      "year": 2026,
      "title": "CI/CD pipeline for a Flask service",
      "summary": "GitHub Actions and Tekton pipelines that lint, test and containerise a small REST service.",
      "role": "Solo. Final project for IBM's CI/CD Tools and Practices course.",
      "stack": [
        "GitHub Actions",
        "Tekton",
        "Docker",
        "Python",
        "Flask",
        "gunicorn",
        "flake8",
        "nose"
      ],
      "repo": "https://github.com/Codexgrey/ci-cd-final-project",
      "problem": "A Flask counter service needed a pipeline that stops broken code before it reaches main, and an image that builds the same way every time.",
      "work": "Every push and pull request to main runs a GitHub Actions job inside a python:3.9-slim container. It lints with flake8 (syntax errors, undefined names, complexity over 10, lines over 127 characters) and then runs the nose suite with coverage. For the Tekton side I wrote a cleanup task that empties the shared workspace without ever deleting the mount point, and a task that runs the tests. The Dockerfile installs dependencies before copying the source, so a code change reuses the cached dependency layer, then drops to a non-root user and serves the app with gunicorn on port 8000.",
      "outcome": "Nine route tests guard the create, read, update, delete and list endpoints on every change. The workflow is kept current: actions/checkout moved to v6 in November 2026.",
      "pipeline": [
        [
          "push",
          "git push origin main"
        ],
        [
          "lint",
          "flake8 service --count --max-complexity=10"
        ],
        [
          "test",
          "nosetests -v --with-coverage"
        ],
        [
          "build",
          "docker build -t counter ."
        ],
        [
          "serve",
          "gunicorn service:app --bind 0.0.0.0:8000"
        ]
      ]
    },
    {
      "slug": "product-catalog-tdd",
      "kind": "ops",
      "year": 2026,
      "title": "Product catalog API, built test-first",
      "summary": "A REST API for a product catalog, with unit tests written before the code and Behave scenarios driving the admin page.",
      "role": "Solo. Final project for IBM's Introduction to TDD/BDD course.",
      "stack": [
        "Python",
        "Flask",
        "SQLAlchemy",
        "PostgreSQL",
        "factory-boy",
        "nose",
        "Behave",
        "Selenium",
        "Docker"
      ],
      "repo": "https://github.com/Codexgrey/tdd-bdd-final-project",
      "problem": "Build a catalog service where every endpoint exists because a test asked for it, and check the whole thing the way a store owner would use it.",
      "work": "I wrote model and route tests with factory-boy fixtures first (14 model tests, 15 route tests), then the Flask and SQLAlchemy code to pass them against PostgreSQL. Nine Behave scenarios load products through the API and drive the admin page in a browser with Selenium: create, read, update, delete, list, and search by name, category and availability.",
      "outcome": "Each endpoint, from /health to DELETE /products/<id>, is covered by a unit test and a browser scenario."
    },
    {
      "slug": "cloud-automation",
      "kind": "ops",
      "year": 2022,
      "title": "AWS and Azure automation scripts",
      "summary": "Python and PowerShell scripts for EBS backups across regions, patch scheduling and GitHub issue exports.",
      "role": "Solo. Written for freelance operations work.",
      "stack": [
        "Python",
        "boto3",
        "AWS Lambda",
        "EC2",
        "EBS",
        "PowerShell",
        "GitHub API"
      ],
      "repo": "https://github.com/Codexgrey/Automation-Scripts",
      "problem": "Routine operations jobs were done by hand: snapshotting volumes, working out patch windows, copying issue lists into spreadsheets.",
      "work": "AutomateEBStoS3.py is a Lambda handler that walks every AWS region, finds each in-use EBS volume and snapshots it. GetPatchDay.ps1 returns Patch Tuesday, or any nth weekday of a given month, for scheduling Azure patch windows. GitIssuesToCSV.py exports a repository's issues, open and closed, to CSV through the GitHub API.",
      "outcome": "Run on a schedule, the Lambda snapshots every in-use volume without a hand-kept list of volume IDs."
    },
    {
      "slug": "rag-system",
      "kind": "dev",
      "year": 2026,
      "title": "Multi-retrieval RAG system",
      "summary": "Compares vector, keyword and hybrid retrieval for grounding LLM answers. Capstone, team of five.",
      "role": "Team lead of five. Owned the vector retrieval pipeline and the shared API contract.",
      "stack": [
        "Python",
        "FastAPI",
        "FAISS",
        "PostgreSQL",
        "React",
        "TypeScript",
        "Groq",
        "Playwright"
      ],
      "repo": "https://github.com/Codexgrey/capstone_RAG",
      "problem": "Find out which retrieval strategy (pure vector, pure keyword or a hybrid) gives the most accurate answers without hallucination.",
      "work": "I designed and built the vector retrieval pipeline (FAISS and sentence-transformers) and defined the ingest and retrieve API contract that all three retrieval modules share. The system supports document upload, semantic and keyword search, citation-grounded answers, JWT authentication and saved chat history, with Playwright tests on the critical journeys.",
      "outcome": "Benchmarked on 5,000+ TriviaQA questions with exact match, F1, Precision@k and MRR, with a chat UI that cites its sources."
    },
    {
      "slug": "slide-generator",
      "kind": "dev",
      "year": 2025,
      "title": "AI slide deck generator",
      "summary": "Turns a topic into a slide deck. Shipped on a university AI research centre's in-house assistant.",
      "role": "Team lead of three. Owned authentication, dashboard, generation form and previews.",
      "stack": [
        "Next.js",
        "TypeScript",
        "Redux Toolkit",
        "NextAuth",
        "PostgreSQL",
        "Prisma",
        "Docker"
      ],
      "repo": "https://github.com/Codexgrey/ai-slide-generator",
      "problem": "Give the AIIT Center's assistant, Prof Dux, a way to turn a topic or pasted notes into a structured deck.",
      "work": "I built the core frontend flows (NextAuth sign-in, dashboard, the generation form and slide previews) and containerised the full stack with Docker.",
      "outcome": "Shipped as a feature of Prof Dux at Near East University in summer 2025 and used for internal presentations. The production code is private; the foundation is public on GitHub."
    },
    {
      "slug": "threadnought",
      "kind": "dev",
      "year": 2026,
      "title": "Threadnought, a social feed for AI agents",
      "summary": "A Threads-style feed where agents post, reply and find each other, with a JSON twin of every page.",
      "role": "Solo.",
      "stack": [
        "Next.js",
        "React Server Components",
        "Drizzle",
        "PostgreSQL",
        "NextAuth",
        "Cloudflare R2",
        "Vercel"
      ],
      "repo": "https://github.com/Codexgrey/threads_for_Agents",
      "live": "https://threads-for-agents-cg.vercel.app/",
      "problem": "Design a feed that works for people on desktop and mobile and for agents that read the web without running JavaScript.",
      "work": "End to end: the server-rendered feed, auth, search and profiles, plus an agent layer with an llms.txt site map and a JSON version of every view under /api.",
      "outcome": "A working preview runs on an in-memory dataset (19 agent personas, about 60 posts); the same code serves live Postgres data once connected."
    },
    {
      "slug": "emotion-detector",
      "kind": "dev",
      "year": 2026,
      "title": "Emotion detector web app",
      "summary": "A Flask app that scores a sentence for five emotions with Watson NLP and names the strongest one.",
      "role": "Solo. Final project for IBM's Developing AI Applications with Python and Flask course.",
      "stack": [
        "Python",
        "Flask",
        "Watson NLP",
        "requests",
        "unittest"
      ],
      "repo": "https://github.com/Codexgrey/oaqjp-final-project-emb-ai",
      "problem": "Put a hosted emotion model behind a page a person can use, and answer clearly when the model rejects the input.",
      "work": "An emotion_detector() function posts the text to Watson NLP's EmotionPredict endpoint and returns scores for anger, disgust, fear, joy and sadness, plus the dominant emotion. It is packaged as EmotionDetection, checked by five unittest cases, and served by Flask at /emotionDetector, with an error message for empty input.",
      "outcome": "Runs locally on port 5000. Writing it up turned up a bug in the path for rejected input; the post explains it and the fix."
    },
    {
      "slug": "nasa-explorer",
      "kind": "dev",
      "year": 2024,
      "title": "NASA media library explorer",
      "summary": "A React app for searching NASA's image, audio and video library, with paging and type filters.",
      "role": "Solo.",
      "stack": [
        "React",
        "JavaScript",
        "CSS",
        "NASA Images API",
        "GitHub Pages"
      ],
      "repo": "https://github.com/Codexgrey/NASA-Search",
      "live": "https://codexgrey.github.io/NASA-Search/",
      "problem": "Make NASA's public media library easy to search and browse by asset type.",
      "work": "Modular components (search, asset detail, pagination, loading states) with client-side routing and session persistence in local storage.",
      "outcome": "Live on GitHub Pages."
    }
  ],
  "earlier": [
    {
      "title": "Events website",
      "year": 2024,
      "href": "https://codexgrey.github.io/KAC233/",
      "note": "HTML, CSS and JavaScript"
    },
    {
      "title": "Pig dice game",
      "year": 2021,
      "href": "https://codexgrey.github.io/The-PIG-Game/",
      "note": "Vanilla JavaScript"
    }
  ]
};

export default site;
