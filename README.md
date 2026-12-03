# ValuLoop | CMGT 571 Final Project

USC CMGT 571 · Artificial Intelligence and Communication Technologies · Team 4

**[Open the interactive final demo](https://tanstack-start-ts.dramatic-move.workers.dev/)**

On the simulated iPhone Home Screen, tap **ValuLoop**, then select **Continue as Guest**. The guest workspace uses sample data and opens without a Google account or inbox access.

## Presentation

| Part | Open on the iPhone Home Screen | What to review |
| --- | --- | --- |
| 1 | **ValuLoop** | Product walkthrough, subscription chat, Dashboard, Marketplace and Profile |
| 2 | **How It Works** | Receipt processing, duplicate detection, package ranking and the proposed hybrid AI architecture |
| 3 | **Why It Matters** | User problem, product value and business impact |
| 4 | **Trust Lab** | Failure examples and the checks that change the response |
| Build process | **Build Story** | Development timeline and focus-group revisions |

The **ChatGPT** icon opens a simulated duplicate-purchase scenario. Use **Home Screen** to return to the presentation, or **Restart Experience** to reset the walkthrough.

## Project materials

- [User manual and walkthrough](docs/ValuLoop_Final_Demo_User_Manual.pdf)
- [Final demo handout](docs/Team-4-Final-Demo.docx)
- [Presentation visuals](presentation/ValuLoop_Group_Full_Redesign.html) · Download the HTML and open it in a browser to view the layout.
- [Speaker notes](presentation/CMGT571_ValuLoop_Speaker_Notes.pdf) and [two-person walkthrough script](presentation/ValuLoop_Two_Person_Presentation_Script.docx)
- [Product film](presentation/media/ValuLoop_TVC_Final_30s_60fps.mp4) and [problem explainer](presentation/media/ValuLoop_Business_Problem_Explainer_V3_30s_60fps.mp4)

## Source and local setup

The application is a TanStack Start and React project. Product screens are under [`src/components/prototype`](src/components/prototype), server logic and tests under [`src/lib`](src/lib), and database migrations under [`drizzle/migrations`](drizzle/migrations).

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. The hosted demo is the fastest way to review the project. To configure account sign-in and receipt sync in your own environment, start with [`.env.example`](.env.example), configure your own OAuth project and database, and apply the migrations. The course snapshot uses illustrative balances and receipt fixtures. The public assistant answers supported questions using structured records and rules. The presentation explains where a language model could extend it.
