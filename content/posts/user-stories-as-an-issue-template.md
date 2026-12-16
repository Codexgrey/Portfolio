---
title: "User stories as a GitHub issue template"
date: 2026-08-24
project: "Agile plan for a product catalog"
repo: https://github.com/Codexgrey/agile-final-project
summary: "The first project of the specialization: an issue template for user stories, ten stories for a product catalog, and a sprint planned on a GitHub Projects board."
---
The [IBM DevOps and Software Engineering](https://www.coursera.org/professional-certificates/devops-and-software-engineering) specialization starts its project work before any code. The final project of [Introduction to Agile Development and Scrum](https://www.coursera.org/learn/agile-development-and-scrum/home/module/4) asks for an agile plan: a GitHub repository where every piece of work begins as a user story, a backlog of those stories, and a first sprint picked from it.

The product is a catalog service for an online store. Nothing in this repository runs. It holds the plan, and the plan turned out to be what I built against in the courses that followed.

## The template

GitHub reads issue templates from `.github/ISSUE_TEMPLATE/`. Mine is one Markdown file, and its front matter is what makes GitHub offer "User Story" as a choice whenever someone opens an issue:

```markdown
---
name: User Story
about: This template is for creating user stories
title: ''
labels: ''
assignees: ''
---

**As a** [role]
**I need** [function]
**So that** [benefit]

### Details and Assumptions
* [document what you know]
```

Three lines carry the story: who wants it, what they need and why. The why is the line people skip, and it is the one that matters most when the backlog has to be cut, because it is the only line that says what is lost if the story never ships.

"Details and Assumptions" is where everything else goes: what I already know, and what I am guessing. Writing the guesses down means someone can correct them before the work starts, not after.

## Acceptance criteria you can test

The template ends with acceptance criteria written in Gherkin:

```gherkin
Given [some context]
When [certain action is taken]
Then [the outcome of action is observed]
```

The story for liking a product shows what that looks like once it is filled in:

```gherkin
Given a product exists in the catalog with a like count of 0
When I make a call to like the product
Then the like count should increase to 1
```

It reads as a plain sentence in sprint planning, and it is precise enough to check: there is a starting state, one action and one result you can see.

## Ten stories

With the template in place I wrote the backlog as ten issues. Eight are features of the catalog: create, retrieve, update and delete a product, like and dislike one, list them all, and query a subset. The role in each story says who it is for: the store owner creates, retrieves, updates and deletes products, and the customer likes, dislikes, lists and searches them.

The last two are different: "Must be hosted in the cloud" and "Must have automation to deploy new changes to the cloud". Their role is a DevOps engineer, and their label is `technical debt`, which GitHub describes as "Users might not recognize value". No customer asks for a deployment pipeline, but without one every other story is harder to ship. Labelling those stories says so in the backlog, where they compete with features for a place in the sprint.

## The board

The course offers ZenHub or GitHub Projects for the planning; I used a GitHub Projects board. I added all ten issues to it, labelled them, and moved the first four into the sprint: create, retrieve, update and delete, the minimum a catalog needs before likes or queries mean anything. By the end of the day the first two stories were closed.

The same plan came back three months later. The final project of the TDD and BDD course was this catalog, and the Given, When, Then sentences became tests: I wrote about that in [writing the tests first for a product catalog API](#writing/writing-the-tests-first).

## Lessons learnt

- A template is worth the ten minutes it takes. Every story arrives with the same three parts, so nobody has to remember the format, and a story without a "so that" stands out.
- Write acceptance criteria as if they will run. Mine did, and the ones with a clear starting state were the easiest to turn into tests.
- Put technical work in the backlog as stories. Hosting and deployment are easy to forget in planning because no user asks for them; a `technical debt` label keeps them visible.
- Next time I would set labels in the template's front matter, so every story is tagged without anyone remembering to, and add a line for the estimate, since sprint planning needs one for every story.
