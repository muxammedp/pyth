# Campaign Progress Calculator

WT2 Assignment 1, **variant 23: Charity Campaigns and Volunteering**

This project calculates how a fundraising campaign is progressing toward its goal. It uses Node.js' built-in `http` module and has no runtime dependencies.

## Requirements

- Node.js 24.x (current course baseline)
- No Express or body-parsing packages

## Install and run

```bash
npm install
npm test
npm start
```

Open <http://localhost:3000>. To choose another port, set `PORT` before starting the server. `.env.example` documents the only variable; the project does not load `.env` files or use a runtime environment package.

For development with automatic restart:

```bash
npm run dev
```

## Inputs and rules

The calculator receives a positive goal, a non-negative collected amount, campaign start and end dates, and an evaluation date. Both amounts use the same currency and unit and allow at most two decimal places. Dates are limited to 1900–2100, and the end date must be after the start date. The form defaults the evaluation date to the current date in Kazakhstan.

Progress is `collected amount ÷ goal × 100`. The expected collected amount is proportional to elapsed calendar days. A campaign is **on track** when the amount collected meets that expected amount, **behind** when it does not, **completed** when the goal is reached, and **ended** when the end date has passed without reaching the goal. The end date is the final campaign day: any remaining amount is needed that day. After the campaign ends, the required daily amount is unavailable and the API returns `null`. Amount and percentage values are rounded only for display.

## Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/` | Campaign form and latest 10 calculations |
| `GET` | `/about` | Student name, ID, variant and domain |
| `POST` | `/calculate` | Validate the form, calculate progress, save it, and show the result |
| `GET` | `/api/calculate?goalAmount=100000&collectedAmount=45000&startDate=2026-12-01&endDate=2026-12-31&today=2026-12-10` | Validate query values, save the calculation, and return JSON |
| `GET` | `/api/history?limit=20` | Return up to 20 history records as a JSON array, newest first; `limit` may be 1–100 and defaults to 20 |
| `DELETE` | `/api/history` | Clear the saved calculation history and return 204 |
| `GET` | `/api/history.csv` | Download the saved calculation history as CSV |

Successful calculation responses contain `input`, `result`, and `calculatedAt`. Invalid calculation values or history limits return HTTP 400 with a `ValidationError` and a `details` field-error map. A request body larger than 10 KB returns HTTP 413. Unknown paths return 404; a known path with an unsupported method returns 405 and an `Allow` header.

## Data and identity

Calculations are saved in `data/history.json` as records with an ID, input, result, and creation time. Writes are serialized through a promise queue so concurrent requests do not overwrite each other's history. The initial sample record identifies **Zhuman Mukhammed, student ID 250485**, as required by the course brief. The same name and ID appear in every HTML page footer.

## Screenshots

Screenshots are stored in `screenshots/`:

- `form.png` — calculator form
- `form-mobile.png` — 375-pixel-wide responsive preview
- `result.png` — successful result
- `validation-400.png` — invalid form submission
- `API-postman.png` — JSON response for `/api/calculate` in postman


### Form

![Campaign calculator form](screenshots/form.png)

### 375-pixel layout

![Campaign calculator at mobile width](screenshots/form-mobile.png)

### Successful result

![Campaign progress result](screenshots/result.png)

### Invalid submission

![HTTP 400 form validation response](screenshots/validation-400.png)

### API response

![JSON response from the calculate endpoint](screenshots/API-postman.png)

## Decisions

The application uses CommonJS consistently and the built-in `http` server so request parsing, routing, response headers, and status codes remain visible. Validation is separate from the pure calculator, which lets the formula be tested without file or network access. Campaign progress compares the collected total with a straight-line target based on elapsed calendar days; this makes the status rule deterministic and easy to explain. History writes use a promise queue, while the calculator rounds only values shown in the HTML page.

## Git and submission

The intended assignment branch is `a1` and the final tag is `a1-final`. The local project should be pushed to the student's course repository, merged through a pull request, and submitted to the LMS with the repository link and a ZIP that excludes `node_modules/`. The required live defense is separate from this code deliverable.
