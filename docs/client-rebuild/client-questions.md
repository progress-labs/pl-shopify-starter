# Questions for a client rebuild

Two lists: what the project lead is asked when a rebuild starts, and what the client is asked. Look up what you can before asking, and leave out questions already answered. Say what each answer changes when it isn't obvious.

## 1. Intake: ask these first

Ask the project lead, in this order. The first group is enough to begin the audit.

**To start**

1. What is the store's address? Is there more than one store or country?
2. Do we have the theme's code? Is it a repo, an export or a local folder, and is it the version that's live now?
3. Do we have Shopify access, and can it be connected here?
4. Are there design files? Are they the target, or only a reference?
5. What is this project: match the live site, match new designs, or improve as we go?

**Before planning**

6. Which pages and features are in scope? Is anything definitely out, or known to be broken or unwanted?
7. Where the sources disagree, which wins for the look, the content order, the logo and the wording?
8. Is there a launch date, or a sale or season to avoid?
9. Who reviews our work, and who answers for the client?
10. What should the site feel like, in one line? Are there sites or brands they like?
11. Which product page and collection matter most?

**Before building**

12. Where should the private repo live, and who can create it and connect the preview theme?
13. Can approved code merge to the unpublished preview without asking each time?
14. Who can test what automation can't: member sign-in, forms, checkout?

### When it's clear enough to move on

Write the project back in a few lines: what we're building, from which sources, what wins, what's out, and who approves. Then list:

- **Known**, and where it came from
- **Assumed**, and what changes if it's wrong
- **Still open**, and which step it blocks

Move on when the project lead agrees with the summary and nothing open blocks the next step. Repeat this at the start of each step, not only once.

Ask again whenever two sources disagree, something on live could be a bug or deliberate, a feature's purpose isn't clear, an answer could be read two ways, or a choice would be costly to undo.

## 2. Questions for the client

Pick the ones that apply, add what the audit found, and send the ones that affect the build first.

> **Your store**
>
> 1. Could you send an export of the theme that's live now? (Online Store > Themes > ⋯ > Download theme file)
> 2. Which 20 pages get the most visits? A screenshot from Shopify or Google Analytics is enough.
> 3. Which pages, sections or products can we leave behind?
> 4. What would you like to edit yourselves that you can't today?
>
> **Apps and tracking**
>
> 5. Could you send a screenshot of your installed apps? (Settings > Apps)
> 6. Which of them do you still use, and are any being replaced?
> 7. Which emails run automatically, such as abandoned cart or back in stock, and what triggers each one?
> 8. Which tracking and ad tools do you rely on, and who manages them?
> 9. Are any tests or experiments running on the site now?
>
> **Selling**
>
> 10. Which discounts, free gifts, bundles, subscriptions or member prices run now, and what controls them?
> 11. What changes by country, or for signed-in customers?
> 12. Is anything seasonal missing from the site today, such as gift messages, preorders or a holiday banner?
>
> **Brand and people**
>
> 13. Do you have brand guidelines, fonts we're licensed to use, and original logo files?
> 14. Is there anything about the current site you want to keep exactly as it is?
> 15. Who will move or rewrite content, and when could they do it?
> 16. Who gives the final approval, and are there dates we should avoid?

### Found on the live site

Put bugs in the same message, one line each: what happens, where, and whether it could be on purpose.

> On **<page>**, <what happens>. We expected <what>. Is this intended, or part of a test?

### Question log

Keep this table in the project's working doc.

| #   | Question | Asked | Blocks step | Answer | Answered by |
| :-- | :------- | :---- | :---------- | :----- | :---------- |
| 1   |          |       |             |        |             |
