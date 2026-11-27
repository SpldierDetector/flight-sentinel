# Product vision (draft)

## Problem
Travelers need timely, understandable updates about booked flights without manually checking multiple sources.

## Initial audience
Personal and family use. Broader distribution is not an initial goal.

## Goals
- Track upcoming flights through Telegram.
- Report material changes using verifiable aviation data.
- Learn reliable backend development, integrations and scheduling.

## Draft MVP requirements
- Add flights by number and local departure date; disambiguate matching flights.
- List and remove tracked flights.
- Poll the provider within its limits; record source and retrieval timestamp.
- Detect delays, cancellations, rescheduling, and terminal/gate changes when available.
- Persist history, deduplicate notifications, support daily summaries and preferences.
- Treat missing or stale data as unknown, not as confirmation of an unchanged flight.

## Out of scope for MVP
PDF import, AI, Mini App, trip planning, family sharing, commercial subscriptions.

## Discovery exit criteria
- Compare existing solutions and learn which source the existing family bot uses.
- Verify provider coverage for representative Russian and international flights, update latency, field availability, pricing, payment/access feasibility and usage terms.
- Estimate request volume and operating costs.
- Define acceptance criteria and agree on architecture before implementation.

## Constraints
Independent public repository; no license selected. Never publish real passenger data, tickets, credentials or restricted provider payloads. Official airline information remains authoritative.

## Open decisions
Provider, hosting, database, scheduling mechanism, monitoring frequency, notification rules and supported routes. All technical choices remain provisional.
