# Section and content plan

Fill this in after the feature list and before porting anything, then talk it through with the project lead. Copy it into the project's working doc or a sheet: a filled-in plan never goes in this repo.

Start from the `sections.csv` the `theme-audit` skill makes, and list every section live uses. Unused ones go in one "drop" list at the end.

## Sections

| Live section   | Used on               | Editors can change today | Editors can't, or struggle with   | Plan    | Starter section | Settings to add or remove                             | Content work           | Who    | Agreed |
| :------------- | :-------------------- | :----------------------- | :-------------------------------- | :------ | :-------------- | :---------------------------------------------------- | :--------------------- | :----- | :----- |
| Example banner | Home, 3 landing pages | Image, heading           | Phone image, button color in code | Improve | `image-banner`  | Add phone image and text position. Remove custom HTML | 4 phone images to crop | Client | No     |
| Example promo  | Home                  | Text                     | Same job as the banner            | Merge   | `image-banner`  | None                                                  | Re-enter 1 heading     | Us     | No     |

**Plan** is one of:

- **Keep**: same content and settings, rebuilt on the starter
- **Improve**: same job, with better settings or layout
- **Merge**: another section can do this job
- **Drop**: not needed. Say who confirmed it

The audit's portability verdicts (reuse, extend, port, replace, drop) say how to build a section. This plan says what editors and shoppers get.

## Questions for each section

- What is it for, and would anyone miss it?
- What do editors ask a developer to change today? That should be a setting.
- Which settings does nobody use? Fewer is easier.
- Is text, a link or an image fixed in the code? Move it to a setting.
- Is the same content repeated on several pages? Store it once, in a metafield or metaobject.
- Does it need its own phone image, or a different order on phones?
- What happens when a setting is left empty?

## Content work

Count it, so the client can plan for it.

| Page | What to move or rewrite | How many | By hand or scripted | Who | Needed by | Done |
| :--- | :---------------------- | :------- | :------------------ | :-- | :-------- | :--- |
|      |                         |          |                     |     |           |      |

Images, products, collections, menus and custom field values stay in the store. Text and settings inside sections don't carry over by themselves, because section names and settings change.

## Agreed

- [ ] The project lead agreed every row
- [ ] The client saw the content work and said who does it
- [ ] Dropped sections and their pages are confirmed
