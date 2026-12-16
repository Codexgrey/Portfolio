---
title: "Branches, pull requests and one revert"
date: 2026-09-08
project: "Git and GitHub course projects"
repo: https://github.com/Codexgrey/github-final-project, https://github.com/Codexgrey/LogisticsShippingRates, https://github.com/Codexgrey/Centralized-repository-shipping_calculations, https://github.com/Codexgrey/gkpbt-css-circle, https://github.com/Codexgrey/mcino-Introduction-to-Git-and-GitHub
summary: "Twenty-nine commits across five repositories in one day of the Git and GitHub course, and what each one was practising."
---
On 8 September I made 29 commits across five repositories, all for IBM's [Getting Started with Git and GitHub](https://www.coursera.org/learn/getting-started-with-git-and-github). None of the code is hard: a CSS circle, a shipping cost calculator and a simple interest script. The point was the workflow around the code, done twice in each lab, once in GitHub's web interface and once with the `git` command line.

The commits themselves show which was which. The ones I made in the browser carry my GitHub profile name and my own time zone; the ones from the course's lab terminal carry the name I set with `git config` and the lab machine's time zone, seven hours behind. In my time, the day ran like this:

- 17:58 to 18:18, a fork of a one-page CSS demo: two commits from the terminal.
- 19:24 to 19:38, LogisticsShippingRates, the practice project, in the browser.
- 19:50 to 20:35, a fork of the course's shared shipping repository, from the terminal.
- 21:00 to 21:19, github-final-project, the final project, in the browser.
- 21:38, a fork of the course's own project repository, from the terminal.

## A repository that reads like a project

The [final project](https://www.coursera.org/learn/getting-started-with-git-and-github/home/module/3) is graded on more than the script. github-final-project has a README that explains the inputs and the output, a Contributor Covenant code of conduct, a CONTRIBUTING file and a licence, which is what a stranger needs before they can use or improve the code.

Eleven of its fifteen commits are README fixes, one after another, a minute apart. That is what editing Markdown in the browser looks like: commit, look at the rendered page, notice the list is broken, commit again. Next time I would preview it locally and commit once.

The script itself is short:

```bash
s=$(echo "scale=2; $p * $t * $r / 100" | bc)
```

Bash only does whole-number arithmetic, so the script hands the sum to `bc`, the calculator that ships with most Linux systems, and `scale=2` keeps two decimal places. 5000 at 4% for 2 years gives 400.00.

One thing I would fix: the first line is ` #!/bin/bash`, with a space before the `#!`. The kernel only treats a file as a script when its first two bytes are `#!`, so this line is ignored. The script works when run as `bash simple-interest.sh`, the way the course runs it, but not as `./simple-interest.sh`, and the file is not marked executable either.

## Branch, pull request, merge

The practice project, LogisticsShippingRates, rehearsed the same steps in the browser. The README, the code of conduct and the contribution guidelines went straight to `main`. The shipping cost script did not: it went in on a branch called `Shipping_Calculation` and reached `main` through pull request #1.

For one file that seems like ceremony. It is the habit that matters: on a shared repository, a pull request is where someone else reads the change before it lands, and where the checks run. Every later course in the specialization assumed it.

## Undoing a change without rewriting history

The command-line half of the practice project worked in my fork of the course's shared shipping repository, on a branch called `shipping_calculator_fixes`. I added a line to the calculator, added another, then took the second one back:

```bash
git revert HEAD
```

A revert is a new commit that applies the opposite change. Anyone who already pulled the bad commit gets the fix on their next pull, and the history still shows what happened and when. `git reset` would have removed the commit instead, rewriting history under anyone who had it.

The history has one more detail. The two "add a line" commits sit side by side, both starting from the same commit: my local branch never had the first one when I made the second. So the next `git pull` could not simply move my branch forward. It made a merge commit joining the remote copy of the branch with mine, because both had moved.

## Lessons learnt

- Read your own history. Author names, time zones and parent commits show how the work was really done, and `git log --graph` turns a confusing merge into a picture.
- Revert on shared branches, reset only on your own. A revert is safe for everyone who has already pulled.
- Pull before you start, and again before you push. Most surprise merges come from a branch that moved while you worked.
- Preview Markdown before committing it. Fifteen commits for one README is noise in the history.
- Check the first line of a shell script, and mark it executable with `chmod +x`, if it is meant to run on its own.
