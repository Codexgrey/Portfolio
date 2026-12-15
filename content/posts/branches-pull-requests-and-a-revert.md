---
title: "Branches, pull requests and one revert"
date: 2026-09-08
summary: "Twenty-nine commits across five repositories in one day of the Git and GitHub course, and what each one was practising."
---
On 8 September I made 29 commits across five repositories, all for IBM's Getting Started with Git and GitHub course. None of the code is hard. The point was the workflow around it.

## A repository that reads like a project

github-final-project holds the course's simple interest script, but most of my commits went into what surrounds it: a README with inputs and outputs, a Contributor Covenant code of conduct and a CONTRIBUTING file. Eleven of the fifteen commits are README fixes, which is what editing Markdown in the browser looks like. Next time I would preview it locally and commit once.

```bash
s=$(echo "scale=2; $p * $t * $r / 100" | bc)
```

Bash only does whole-number arithmetic, so the script hands the sum to `bc`, and `scale=2` keeps two decimal places. 5000 at 4% for 2 years gives 400.00.

One thing I would fix: the first line is ` #!/bin/bash`, with a space before the `#!`. The kernel only reads a shebang from the first two bytes of the file, so this one is ignored. The script works when run as `bash simple-interest.sh`, the way the course runs it, but not as `./simple-interest.sh`, and the file is not marked executable either.

## Branch, pull request, merge

In LogisticsShippingRates the shipping cost script went in on a branch called `Shipping_Calculation` and reached `main` through pull request #1, not a direct push.

## Undoing a change without rewriting history

In my fork of the course's shared shipping repository I added a line, added another, then took the second one back:

```bash
git revert HEAD
```

==A revert is a new commit== that applies the opposite change, so anyone who already pulled the bad commit gets the fix on their next pull. `git reset` would have rewritten history under them. A `git pull` then merged the remote copy of the branch into mine, because both had moved.
