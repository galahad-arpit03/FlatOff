# FlatOff

**More flats. More off.**

FlatOff is a group-booking app for home services in Indian housing societies. One resident starts a booking, neighbours join it, and a single verified provider serves everyone in one visit at a lower price.

**[Website](https://galahad-arpit03.github.io/FlatOff/)** · **[Open the app](https://galahad-arpit03.github.io/FlatOff/app/)** · **[Download for Android](https://github.com/galahad-arpit03/FlatOff/releases/latest)**

![FlatOff: more flats, more off](website/assets/img/share.png)

> **Status: working preview.** The resident, provider and admin apps are complete and run on your device with a sample society. Neighbours, codes and payments are simulated. The backend and database come next. Prices, percentages and targets are starting assumptions to test in a pilot.

## Try it

Open the app, enter any valid 10-digit mobile number, and use society code `PALM14`. Switch to the provider or admin view from **Profile**.

| Guide | For |
| --- | --- |
| [User guide](docs/USER_GUIDE.md) | Finding your way around the app |
| [Build and release](docs/BUILD.md) | Running, testing, signing and publishing |
| [Architecture](docs/ARCHITECTURE.md) | How the code works, and how to add the backend |
| [Pilot kit](docs/PILOT_KIT.md) | Running the first real group by hand |

## Contents

1. [Try it](#try-it)
1. [The problem](#the-problem)
2. [How it works](#how-it-works)
3. [Who benefits](#who-benefits)
4. [Services](#services)
5. [Pricing and revenue](#pricing-and-revenue)
6. [The trust promise](#the-trust-promise)
7. [MVP scope](#mvp-scope)
8. [Booking rules](#booking-rules)
9. [Technical design](#technical-design)
10. [Roadmap](#roadmap)
11. [Measuring success](#measuring-success)
12. [Risks](#risks)
13. [Open questions](#open-questions)

## The problem

Picture a society with 200 flats. Summer arrives and 20 homes need their AC serviced. One calls a technician on Monday, another on Wednesday, a third on Sunday.

- **Residents** each search, compare, book and pay full price on their own.
- **Technicians** travel to the same building again and again, for one job at a time.
- **Nobody** gets a bulk price, although together the homes are a bulk order.

A society WhatsApp group can gather names, but it doesn't verify workers, fix prices, assign time slots, collect payments or enforce a warranty.

## How it works

1. **Start.** Any resident creates a group booking, called a **drive**: "AC service, Sunday, 10 AM".
2. **Join.** Neighbours are notified and join in a few taps. The price falls as more homes join.
3. **Lock.** At the cutoff, the group closes and the final price is fixed.
4. **Assign.** One verified provider accepts the whole drive, and each flat gets a time window.
5. **Serve.** The team completes all the homes in one trip. Each resident confirms their job with an OTP.
6. **Pay and protect.** Residents pay the balance in the app, and the service warranty begins.

## Who benefits

| Who | What they get |
| --- | --- |
| **Residents** | A group discount, a verified worker, a known price and a warranty |
| **Providers** | Many jobs in one building, less travel and predictable work |
| **Society committees** | Known, traceable workers on site and less coordination |
| **FlatOff** | A commission on each completed booking |

## Services

| Service | Why it suits group booking | Phase |
| --- | --- | --- |
| AC servicing | Strong seasonal demand across many homes at once | Pilot |
| RO (water purifier) servicing | Repeats on a regular cycle | 2 |
| Pest control | More useful when neighbouring flats are treated together | 2 |
| Car wash | Vehicles are already parked in one place | 3 |
| Deep cleaning | High order value, with peaks before festivals | 3 |

The preview app includes all five. A real pilot should still start with AC servicing only, because one service done well proves the model before more are added.

## Pricing and revenue

### Fixed price tiers

Residents see every tier before joining. Everyone in a drive pays the same final rate, including those who joined early.

Example for one standard split AC service, with an assumed solo price of ₹599:

| Homes joined | Price per home | Saving per home |
| --- | --- | --- |
| Fewer than 5 | Drive does not go ahead | – |
| 5–9 | ₹539 | ₹60 |
| 10–19 | ₹489 | ₹110 |
| 20 or more | ₹449 | ₹150 |

Tiers are agreed with providers in advance, so nobody bargains at the door. Extra work, such as a gas refill, comes from a published rate card and needs the resident's approval in the app first.

### What one 20-home drive could earn

| Item | Amount |
| --- | --- |
| Total paid by residents (20 × ₹449) | ₹8,980 |
| Total saved by residents (20 × ₹150) | ₹3,000 |
| FlatOff commission (assumed 12%) | ₹1,078 |
| Payment costs (assumed 2%) | about −₹180 |
| **Left before support, warranty, marketing and tax** | **about ₹898** |

The margin per drive is small. The business depends on repeat drives in the same society, not on one-off bookings.

## The trust promise

These three commitments are conditions for launch:

1. **Fixed pricing.** The price in the app is the price paid. Extras always need approval.
2. **Verified workers.** Identity, background and skill checks come before the first job. Residents see the worker's name and photo.
3. **A proper service warranty.** Proposed: a free revisit if the same problem returns within 30 days.

## MVP scope

**Residents**
- Sign in with a phone OTP and join a society by invite code
- Start, join, leave and share a drive, including to WhatsApp
- See the live count, current price and next price tier
- Pay a deposit, then the balance
- Confirm the job, rate it, and raise a warranty claim

**Providers**
- Accept or decline a whole drive
- See the flat-by-flat schedule and assign workers
- Mark jobs started and finished, and request approval for extras

**Admin**
- Approve societies, providers and workers
- Manage services, price tiers and rate cards
- Reassign drives and handle refunds, disputes and claims

**Not in the MVP:** native iOS app, in-app chat, automatic provider bidding, subscriptions, visitor-gate integrations, and AI features.

## Booking rules

| Situation | Proposed rule |
| --- | --- |
| Joining | A ₹99 refundable deposit, adjusted in the final bill |
| Cutoff | 24 hours before the drive |
| Too few homes at cutoff | Drive is cancelled and all deposits are refunded |
| Resident leaves before cutoff | Full deposit refund |
| Resident cancels after cutoff or isn't home | Deposit is kept; other homes keep their price |
| Provider cancels | Reassign the drive, or refund everyone in full |
| Duplicate drives | Suggest joining an open drive for the same service |
| More homes than the team can serve | Add workers, extend to a second day, or open a waitlist |

**Capacity matters.** At about 45 minutes per AC, 20 homes need around 15 hours of work. That means a team of three for roughly five hours, not one technician. A drive must never accept more homes than its provider can serve.

## Technical design

### Proposed stack

| Layer | Choice | Reason |
| --- | --- | --- |
| Resident, provider and admin app (built) | React, TypeScript, Capacitor | One codebase for every browser and Android |
| Website (built) | HTML, CSS, JavaScript | Fast, with nothing to maintain |
| Backend (next) | NestJS (TypeScript), as a single service | Simple to run at pilot scale |
| Database (next) | PostgreSQL | Reliable transactions for joins and payments |
| Background jobs | Redis and BullMQ | Cutoffs, reminders and refunds |
| Payments | An Indian gateway with UPI, refunds and split payouts | Provider to be selected |
| Notifications | FCM, with WhatsApp or SMS for key updates | Reaches residents who miss push alerts |

### Planned architecture

```mermaid
flowchart LR
    R[Resident app] --> API[Backend API]
    P[Provider view] --> API
    A[Admin view] --> API
    API --> DB[(PostgreSQL)]
    API --> Q[Redis job queue]
    Q --> N[Push, WhatsApp, SMS]
    API <--> PG[Payment gateway]
```

### Drive lifecycle

```mermaid
stateDiagram-v2
    [*] --> OPEN: Resident starts drive
    OPEN --> LOCKED: Cutoff, minimum reached
    OPEN --> CANCELLED: Cutoff, too few homes
    LOCKED --> ASSIGNED: Provider accepts
    LOCKED --> CANCELLED: No provider found
    ASSIGNED --> LOCKED: Provider withdraws
    ASSIGNED --> IN_PROGRESS: First job starts
    IN_PROGRESS --> COMPLETED: All jobs closed
    COMPLETED --> [*]
    CANCELLED --> [*]
```

### Core data

| Entity | Key fields |
| --- | --- |
| `Society` | name, address, towers, invite code, status |
| `User` | name, phone, role |
| `Residence` | user, society, flat, verification status |
| `Service` | name, duration, solo price, warranty days |
| `PriceTier` | service, minimum homes, price |
| `Provider` | business name, verification status, daily capacity |
| `Worker` | provider, name, photo, verification status |
| `Drive` | society, service, creator, date, cutoff, provider, final price, status |
| `Booking` | drive, residence, quantity, time window, worker, status |
| `Payment` | booking, type, amount, gateway reference, status |
| `Claim` | booking, issue, photos, resolution |

### Planned API endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/auth/otp/request`, `/auth/otp/verify` | Sign in |
| `POST` | `/societies/join` | Join a society by invite code |
| `GET` | `/societies/:id/drives` | List a society's drives |
| `POST` | `/drives` | Start a drive |
| `POST` | `/drives/:id/bookings` | Join a drive |
| `DELETE` | `/bookings/:id` | Cancel a booking |
| `POST` | `/drives/:id/accept` | Provider accepts a drive |
| `POST` | `/bookings/:id/extras` | Request approval for extra work |
| `POST` | `/bookings/:id/complete` | Complete a job with the resident's OTP |
| `POST` | `/bookings/:id/claims` | Raise a warranty claim |
| `POST` | `/webhooks/payments` | Receive payment updates |

### Engineering rules

- Check capacity inside a database transaction, so simultaneous joins cannot overfill a drive.
- Store money as whole paise, never as decimals.
- Verify payment webhook signatures and process each event only once.
- Let residents see drives only from their own society.
- Show a provider flat numbers and contact details only after they accept, and only for that drive.
- Collect the minimum personal data, and review obligations under India's Digital Personal Data Protection Act before launch.

## Roadmap

The app for all three phases is built. What remains is the backend, the database and running the service with real people.


| Phase | Goal | Move on when |
| --- | --- | --- |
| **0. Manual test** | Run one AC drive with a form, a WhatsApp group and UPI | 10 or more homes pay, and the provider wants to do it again |
| **1. MVP pilot** | Launch the app in 3–5 societies, AC service only | Most drives reach the minimum, and societies start a second one |
| **2. Repeat use** | Add RO servicing, pest control and reminders | Residents return for a second service |
| **3. City scale** | Add car wash, deep cleaning and more providers in one city | Each drive makes money after support and warranty costs |

**Run Phase 0 before building the backend.** It tests the biggest question, whether neighbours will book and pay together. The [pilot kit](docs/PILOT_KIT.md) has everything you need.

## Measuring success

**Main measure:** completed homes per society per month.

| Metric | Pilot target |
| --- | --- |
| Drives that reach the minimum | 60% or more |
| Average homes per completed drive | 10 or more |
| Joined homes that are served | 90% or more |
| Average rating | 4.5 out of 5 or higher |
| Warranty claims | Under 5% of jobs |
| Societies running a second drive within 60 days | 40% or more |

## Risks

| Risk | Response |
| --- | --- |
| "The WhatsApp group is enough" | Work alongside it: share drives there, and add verification, payments and warranty |
| Residents and providers deal directly next time | Tie group price, warranty and support to app bookings; give good providers steady work |
| Too few neighbours join | Low minimum, visible price tiers, and a volunteer champion in each society |
| Poor work affects many homes at once | Strict onboarding, small first drives, and payouts after confirmation |
| Seasonal AC demand | Add services that repeat through the year |
| Society apps or large home-service companies copy the idea | Go deep in a few societies and build strong local provider relationships |

## Open questions

- Which city and which 3–5 societies come first?
- Do committees need to approve each drive, or only the society's first?
- Will providers accept these tiers and a 12% commission?
- Who pays for a warranty revisit: the provider, FlatOff or both?
- Should the resident who starts a successful drive get a reward?
- Is the FlatOff name available as a trademark, domain and app-store listing?
