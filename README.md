# Campaign Progress

Web Technologies 2 · Assignment 2 · **Variant 23 — Charity Campaigns and Volunteering**

Zhuman Mukhammed · Student ID 250485

Volunteers can manage fundraisers and check daily targets. The home page shows the first deadline among active campaigns. Open a campaign and select **Calculate progress** to copy its goal and dates into the A1 calculator.

[Desktop view](screenshots/home.png) · [Mobile view](screenshots/home-mobile.png)

## Run locally

Use Node.js 24.x and npm. From the project folder, run

```sh
npm ci
npm test
npm start
```

Open <http://localhost:3000>. Use `npm run dev` for automatic restarts during development. Express 5 and EJS are the runtime dependencies. The tests use Node's test runner and Supertest with a temporary data directory.

| Environment variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | HTTP port |
| `DATA_DIR` | project `data/` directory | Folder for campaigns and calculation history |

Both settings are optional. Set them in the shell before starting the server. The example file lists them, and the app runs without a local environment file.

## Pages

| Method | Path | Result | Errors |
| --- | --- | --- | --- |
| GET | `/` | Active fundraisers and the first deadline | |
| GET | `/campaigns` | Search, filter, sort and page through campaigns | 400 |
| GET | `/campaigns/new` | New campaign form | |
| POST | `/campaigns` | 303 to the created campaign | 400 |
| GET | `/campaigns/:id` | Campaign details | 404 |
| GET | `/campaigns/:id/edit` | Form with saved values | 404 |
| POST | `/campaigns/:id` | 303 to the updated campaign | 400, 404 |
| POST | `/campaigns/:id/delete` | Browser confirmation, then 303 to the list | 404 |
| GET | `/calculator` | A1 form, a saved result by `historyId`, or a form filled from `campaignId` | 400, 404 |
| POST | `/calculator` | Save a result and redirect with 303 | 400 |
| POST | `/calculate` | Original A1 form endpoint, returns the result with 200 | 400 |
| GET | `/about` | Student and course details | |

GET pages return 200 on success. A failed form keeps its values and shows errors next to the fields. Successful redirects use a short confirmation message. Request bodies over 10 KB return 413.

## API

| Method | Path | Result | Errors |
| --- | --- | --- | --- |
| GET | `/api/campaigns` | 200, matching campaigns as a JSON array | 400 |
| GET | `/api/campaigns/:id` | 200, a single campaign | 404 |
| GET | `/api/calculate` | 200, input, progress result and calculation time | 400 |
| GET | `/api/history` | 200, newest first, optional `limit` from 1 to 100, default 20 | 400 |
| DELETE | `/api/history` | 204, clear calculation history | |
| GET | `/api/history.csv` | 200, download all saved calculations | |

The campaign API is read-only. Both list routes accept the same filters.

- `q` searches the title, category, status and currency without matching case.
- `category` accepts animals, community, education, environment or health. `status` accepts planned, active or completed.
- `sort` accepts title, goalAmount, startDate, endDate or createdAt. The default is title in ascending order. Use `order=asc` or `order=desc`.
- `page` starts at 1. `limit` accepts 1–100. HTML shows six per page by default. The API returns all matches unless pagination is requested.

[Example filtered list](http://localhost:3000/campaigns?category=education&status=active&sort=goalAmount&order=desc) · [Example calculation](http://localhost:3000/api/calculate?goalAmount=100000&collectedAmount=45000&startDate=2026-12-01&endDate=2026-12-31&today=2026-12-10)

## Business rule

The end date must be later than the start date. The campaign service checks this on both create and update. For example, if both dates are 10 February 2027, the server returns 400 and leaves the JSON file unchanged.

A campaign has a title, category, goal, currency (KZT, USD or EUR), dates and status. The server adds a UUID and creation and update times. The 12 examples in `seeds/campaigns.json` include the AITU reading club with the student's name and ID.

Git ignores the local `data/` folder. On the first campaign request, the app copies the examples to `data/campaigns.json` if the file is missing. Existing campaigns stay intact, and a fresh copy starts with an empty calculation history.

## A1 calculator

Progress equals the amount collected divided by the goal, multiplied by 100. The expected amount grows in proportion to the elapsed days. A result is **on track** when it meets this target, **behind** when it falls short, **completed** when it reaches the goal, and **ended** after the deadline if the goal was missed. On the final day the full remaining amount is due. After an unsuccessful campaign ends, the daily target is `null`.

Calculations use one currency and are saved in `data/history.json`. They do not change the campaign's status. Only the displayed values are rounded.

## Decisions

The app uses CommonJS and exports the Express app separately so tests can import it without starting the main server. HTML and JSON routes share controllers and services, so both apply the same search and business rules. Each repository queues file changes and replaces the JSON file after the write finishes, which protects concurrent updates in a single server process. EJS reads the same field definitions as the validator to keep form limits consistent. The home calendar uses the earliest active end date and collapses to a single date on phones.

## Screenshots

### Filtered list

![Active education campaigns sorted by goal](screenshots/campaigns-filtered.png)

### Form errors

![The end date is earlier than the start date](screenshots/campaign-errors.png)

### Campaign details

![A mobile library fundraiser](screenshots/campaign-details.png)

### Missing campaign

![404 page](screenshots/campaign-404.png)

### Escaped title

The browser test created a campaign called `<script>alert(1)</script>`. Chromium displayed the title as text and showed no alert. EJS uses `<%= %>` for field values and reserves `<%- %>` for partials.

![The script appears as text in the title](screenshots/campaign-escaped.png)
