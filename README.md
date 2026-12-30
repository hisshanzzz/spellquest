# SpellQuest

A free spelling game by English Pro Hub, for Grades 1 to 13 and adults.

Play it here: https://spellquest-englishprohub.netlify.app

![SpellQuest home page](assets/screenshot-home.png)

## What is in the game

| Part | Details |
|---|---|
| Words | 6,000, each with a meaning, in five tracks |
| Games | Classic Bee, Letter Hive, Word Scramble, Missing Letters, Spot the Spelling, Speed Round, Daily Challenge, My Mistakes |
| Stages | 20 levels with 5 stages each, in four of the games |
| Scores | Best scores saved on the device, plus a public scoreboard |
| Spelling | British, with common American spellings accepted |

![The eight games](assets/screenshot-games.png)

## How it is built

| Part | Technology |
|---|---|
| Pages | HTML, CSS and JavaScript |
| Server | Netlify Functions (TypeScript) with Netlify Blobs for storage |
| Sign-in | WSO2 Asgardeo (OpenID Connect) |

## Run it on your computer

```
npm install
npx netlify dev
```

The teacher page needs a `TEACHER_PIN` value in the Netlify environment settings.

## Credits

Many word meanings are based on WordNet 3.0, Copyright 2006 by Princeton University. All rights reserved.

Built by Mohamed Hisshan, founder of English Pro Hub.
