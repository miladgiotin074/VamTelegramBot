# API

Base path: `/api`

Authenticated requests send `Authorization: tma <raw initData>`. The server checks the HMAC-SHA256 signature from the bot token, checks `auth_date`, and uses only the signed Telegram user. `initDataUnsafe` is never trusted.

In non-production, with `ALLOW_DEV_AUTH=true`, `Authorization: dev <numeric id>` creates a local user. Production rejects it.

Money values are integers in toman. Validation errors return:

```json
{ "error": { "code": "VALIDATION", "message": "پیام فارسی", "fields": { "loanAmount": "..." } } }
```

## Public

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Liveness |
| GET | `/meta` | App name and support contact |
| POST | `/calculations/preview` | Annuity or simple-interest result and schedule |
| POST | `/comparisons/preview` | Compare 2 or 3 offers |
| POST | `/planning/evaluate` | Budget estimate |
| GET | `/articles?q=&category=` | Search educational articles |
| GET | `/articles/:slug` | One article, with an educational notice |

Preview bodies use the same fields as the saved resources below. The server calculates; it does not trust a client-supplied installment amount.

### Loan input

```json
{
  "loanAmount": 200000000,
  "annualRate": 18,
  "months": 36,
  "initialPayment": 0,
  "additionalFees": 0,
  "mode": "annuity"
}
```

`mode` is `annuity` or `simple`. The initial payment must be lower than the loan amount. A zero rate is valid.

### Planning input

```json
{
  "monthlyIncome": 80000000,
  "monthlyExpenses": 35000000,
  "existingInstallments": 8000000,
  "desiredInstallment": 12000000
}
```

## Authenticated

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/auth/session` | Validate initData and return the profile |
| GET | `/me` | Current profile |
| GET, POST | `/calculations` | List or save a calculation |
| GET, DELETE | `/calculations/:id` | Read or delete one owned calculation |
| GET, POST | `/comparisons` | List or save a comparison |
| DELETE | `/comparisons/:id` | Delete one owned comparison |
| GET, POST | `/installments` | List plans or create a plan and its monthly payments |
| GET, PATCH, DELETE | `/installments/:id` | Read, rename, or delete an owned plan |
| POST | `/installments/:id/payments` | Add one payment |
| PATCH, DELETE | `/installments/:id/payments/:paymentId` | Edit, mark paid, or delete one owned payment |

Creating a plan:

```json
{
  "title": "وام مسکن",
  "installmentAmount": 8000000,
  "count": 12,
  "firstDueDate": "2026-03-21",
  "note": ""
}
```

`firstDueDate` is a Gregorian `YYYY-MM-DD` calendar date. The app generates the following due dates by Jalali month, not by a fixed 30-day step.

Marking a payment:

```json
{ "paid": true }
```

Every user-owned query includes the authenticated user id. A missing record and a record owned by someone else both return `404`, so existence of another person’s data is not revealed.

Rate limiting defaults to 120 requests per minute per IP. Authentication material is redacted from error logs. Queries go through Prisma parameters, including article search text.
