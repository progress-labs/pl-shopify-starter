# Reviewing a finished page or feature

"Built" and "approved" are different things. Whoever builds a page can say it's **ready for review**. Only the project lead can say it's **approved**.

| Status           | Meaning                                                  | Who sets it  |
| :--------------- | :------------------------------------------------------- | :----------- |
| Building         | Work in progress                                         | Builder      |
| Ready for review | On the preview theme, and every self-check below is done | Builder      |
| Changes asked    | Feedback is waiting to be fixed                          | Project lead |
| Approved         | Matches what we agreed                                   | Project lead |
| Client approved  | The client has seen it and agreed                        | Client       |

## 1. The builder checks it first

Don't ask for a review of something you haven't looked at yourself. Merging updates the preview, and the preview can differ from the code: Shopify can skip a template it doesn't accept, and app scripts only run there. So check twice, before the merge and again on the preview.

**Every page**

- [ ] The merge passed CI and the preview theme has the change
- [ ] No Liquid errors or missing sections, and no new console errors
- [ ] Compared with live, or the design, side by side on desktop (1440px) and phone (375px)
- [ ] Compared the fonts, weights, sizes and colors of matching text, not only the pictures. Similar heights can hide a wrong font
- [ ] Every link and button goes somewhere, and works with the keyboard
- [ ] Every section can be edited in the theme editor, as the section plan says
- [ ] App sections show, or are listed as something you couldn't see

**Every feature, as well**

- [ ] Tried the whole path a shopper takes, not only the first click
- [ ] Tried what applies: empty, loading, error, sold out, one item, many items, very long text, signed out, signed in, discounted, subscription, another country
- [ ] Anything that touches the cart was tested in a real cart on the preview, with the price checked
- [ ] Events fire once, checked without sending test data to the client's accounts
- [ ] Its row in the feature list is updated

## 2. The builder hands it over

One message per batch: one feature, or up to about five pages of the same kind. Use this shape:

```md
**Ready for review: <page or feature>**

Preview: <link that opens the exact page>
Live: <link to compare with>
Side by side: <desktop and phone pictures>

Please try: <two to five things to click, in order>

Different from live on purpose: <each one, and why>
Not tested: <what, why, and who can test it>
Questions: <only ones that affect this page>
```

"Not tested" is never left out. If everything was tested, say so.

## 3. The project lead reviews

Go through it in this order, so that small details don't hide big problems:

1. **Does it work?** Do the "please try" list, on a phone too.
2. **Does it match?** Compare with live or the design, whichever was agreed.
3. **Can it be edited?** Change a few settings in the theme editor. Shopify saves those edits to the repo, so undo test changes.
4. **Does it feel right?** Spacing, motion, wording. Bigger ideas can wait for the polish step.

Answer each page with **approved** or **changes asked**. Loose notes and screenshots are fine: sorting them is the builder's job.

## 4. Feedback becomes fixes

Keep one review log for the project, a shared page or sheet with a row for each page and feature: its status, links, feedback, and what was done about each point. Update it after every review, fix and answer.

The builder sorts every point:

| Kind           | Example                                 | What happens                                                                                   |
| :------------- | :-------------------------------------- | :--------------------------------------------------------------------------------------------- |
| Mistake        | Broken, or doesn't match what we agreed | Fix it, and look for the same mistake on other pages                                           |
| Rule           | "Never show a single thumbnail"         | Apply it everywhere and write it with the project's rules                                      |
| Change of mind | "Smaller than live, actually"           | Do it, and note it as different from live on purpose                                           |
| New request    | A feature live doesn't have             | Add it to the feature list and agree when to build it. It doesn't hold up this page's approval |
| Unclear        | "Feels off"                             | Ask, with one or two concrete options                                                          |

Then:

- [ ] Fix the points together, check them on the preview, and reply to each one: fixed, not changed and why, or a question
- [ ] The lead looks only at what changed. A page goes round until the lead approves it. After two rounds on the same point, talk it through or show options side by side
- [ ] If a later change touches an approved page, such as the header or a shared section, check that page again. If it looks or behaves differently, it goes back to **ready for review**
- [ ] If the problem would hit any store, fix it in the starter too

## 5. The client's review

The client reviews at three points, not after every page, and only sees what the project lead has approved:

1. **After home and one product page**: is this the right direction?
2. **When every template is built**, with the content they need to move or rewrite.
3. **Before launch**, on the finished preview. This is the final approval.

Send the preview link, what to look at, what is different on purpose, what isn't finished, and the date you need an answer by. Collect feedback from one person on their side, put it in the same log, and sort it the same way. New requests go to the project lead before anyone agrees to them.
