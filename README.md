# Flight Sentinel

[![CI](https://github.com/SpldierDetector/flight-sentinel/actions/workflows/ci.yml/badge.svg?branch=main&event=push)](https://github.com/SpldierDetector/flight-sentinel/actions/workflows/ci.yml)

Flight monitoring and booking change detection application.

> **Project status:** Active development / Pre-MVP.

## Overview

Flight Sentinel aims to help travelers stay informed about changes to their upcoming flights without repeatedly checking airline websites.

The project is moving towards a privacy-focused mobile application with local-first data storage and automated flight monitoring.

## Implemented features

- TypeScript booking domain models.
- Aeroflot booking response parser with input validation.
- Flight segment change detection.
- Detection of added and removed flight segments.
- Timezone-aware schedule comparison.
- Human-readable booking change notifications.
- Automated testing and continuous integration.
- Local JSON-based booking storage.
- Single and batch booking monitoring.
- Periodic monitoring with cancellation support.
- End-to-end console demonstration using synthetic data.
- Unified public flight data models.
- Khabarovsk airport flight board parser.
- Flight data normalization and provider interface.
- Experimental HTTP data loader.

The current implementation uses synthetic booking and airport flight data. Live data retrieval requires further validation. Mobile notifications are not yet available.

## Technology stack

- TypeScript
- Node.js 24
- Node.js Test Runner
- GitHub Actions

## Project structure

```text
.github/workflows/  # Continuous integration
src/
  domain/           # Booking models and business logic
  providers/        # Airline-specific data processing
  storage/          # Booking storage interfaces and implementations
  services/         # Booking monitoring and scheduling
experiments/        # API experiments and demonstrations
  fixtures/         # Synthetic booking data
  tests/            # Automated tests
docs/               # Project documentation
```

## Getting started

Requirements:

- Node.js 24
- npm

Install dependencies:

```bash
npm ci
```

Check TypeScript types:

```bash
npm run typecheck
```

Run automated tests:

```bash
npm test
```

Run the experimental booking parser:

```bash
node experiments/aeroflot-booking.mjs
```

## Monitoring demonstration

Run the end-to-end monitoring demo:

```bash
npm run demo
```

The demonstration runs three monitoring cycles:

1. Check the original booking snapshot.
2. Detect changes in the updated booking snapshot.
3. Verify that previously detected changes are not reported again.

The demonstration uses synthetic booking data and temporary
local JSON storage. No live airline API requests are performed.

## Roadmap

- [x] Initial booking parser
- [x] Booking change detection engine
- [x] Notification formatter
- [x] TypeScript migration
- [x] Input validation and automated tests
- [x] Continuous integration
- [x] Local booking storage prototype
- [x] Single and batch monitoring service
- [x] Periodic monitoring loop
- [x] End-to-end console demonstration
- [ ] Reliable live aviation data integration
- [ ] Mobile application
- [ ] Secure mobile data storage
- [ ] Background monitoring and notifications
- [ ] Initial public release

## Security and privacy

The planned architecture prioritizes local storage of personal booking information and minimizes data collection.

Never commit real tickets, passenger information, credentials, API tokens or restricted provider data.

Flight information must come from verifiable sources. Travelers should always consult their airline for official travel decisions.

## Documentation

- [Initial product vision](docs/product/vision.md)
- [Development backlog](https://github.com/SpldierDetector/flight-sentinel/issues)
- [Continuous integration](https://github.com/SpldierDetector/flight-sentinel/actions)

## License

A repository-wide license decision is pending.