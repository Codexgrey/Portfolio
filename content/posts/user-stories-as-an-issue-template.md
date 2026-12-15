---
title: "User stories as a GitHub issue template"
date: 2026-08-24
summary: "The first project of the specialization is a repository where every piece of work starts as a user story with testable acceptance criteria."
---
The final project for IBM's Introduction to Agile Development and Scrum starts before any code: a GitHub repository set up so that every piece of work begins as a user story.

## The template

GitHub reads issue templates from `.github/ISSUE_TEMPLATE/`. Mine is one Markdown file whose front matter names it, so "User Story" is offered whenever someone opens an issue.

```markdown
**As a** [role]
**I need** [function]
**So that** [benefit]

### Details and Assumptions
* [document what you know]
```

Three lines carry the story: who wants it, what they need and why. The why is the line people skip, and ==the one that matters most== when the backlog has to be cut.

## Acceptance criteria you can test

The criteria are written in Gherkin:

```gherkin
Given [some context]
When [certain action is taken]
Then [the outcome of action is observed]
```

They read as plain sentences in sprint planning, and the same sentences can later run as tests. Three months later, in the TDD/BDD course, they did.

## What I would add

- Labels in the front matter, so every story is tagged without anyone remembering to.
- A field for the estimate, since sprint planning needs one for every story.
