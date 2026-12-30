---
name: client-rebuild
description: 'Run a client website rebuild on this starter from the first question to launch. Use whenever the user says "let''s build website X", "new client", "let''s rebuild <store>", "same process for this store", or gives a store address, theme export or designs and wants the site built on the starter, even with no other detail. Also use when picking such a project back up, asking what''s next in a rebuild, or handing over or reviewing a finished page or feature in one. Starts by asking the intake questions, and keeps asking until it''s clear enough to move forward. For only an audit use theme-audit; for one section use shopify-section-builder.'
---

# Client rebuild

The process lives in `docs/client-rebuild/`, which people follow too. This skill is how to run it with the user, who is usually the project lead.

- `docs/client-rebuild/README.md`: the 12 steps, in order
- `docs/client-rebuild/client-questions.md`: intake and client questions
- `docs/client-rebuild/section-plan.md`: the section and content plan
- `docs/client-rebuild/review.md`: how a page or feature gets approved

## When a rebuild starts

**Your first reply asks questions. Don't create a repo, write code or start an audit yet.**

1. Read `README.md` and `client-questions.md`.
2. Use what you already have: the user's message, attached files, project notes, connected tools, and the store's public home page if there's an address. Don't ask what you can look up.
3. Ask the "To start" questions that are still open, in one short numbered message. Say what you already know, so the user can correct it.
4. When those are answered, begin steps 1 and 2 with what you have, and ask the "Before planning" group. Ask the "Before building" group before step 6.

If the user doesn't know an answer, offer a default, say what it would change, and record it as an assumption.

## Keep asking until it's clear

- Before each step, sort what matters into known, assumed and still open. If something open would change what gets built, ask before building it.
- Read answers critically. If one is vague, partial, or conflicts with the code, live or an earlier answer, ask a follow-up that names the conflict. More than one round is normal.
- Ask a few questions at a time, most important first, with your suggestion and what depends on it. Don't ask about things that are easy to change later: choose, and say what you chose.
- Meanwhile, carry on with work that doesn't depend on the answer.
- Before leaving intake, write the project back in a few lines and get the user's agreement. "When it's clear enough to move on" in `client-questions.md` is the test.

## While running it

- Take the steps in order. Don't port sections before the section plan is agreed, or build other pages before home and the product page are approved.
- Use the `theme-audit` skill for step 2 and `shopify-section-builder` for sections.
- Never call a page or feature done yourself. Do the self-checks in `review.md`, hand it over in that format, and wait for approval. A yes to merging is not approval of the page.
- Record answers, rules and approvals in the project's working doc as they come, so that a new session can pick up from there. When you resume, read it first and say which step you're on.
- Draft messages to the client for the user to send. Don't contact the client yourself unless asked.
- The live store is read-only, and a person publishes.
- This starter is public: nothing about a client goes in it, including in branch names, commits and pull requests.
