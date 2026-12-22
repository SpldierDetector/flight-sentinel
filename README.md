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

The current implementation uses synthetic booking data. Live airline monitoring and mobile notifications are not yet available.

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
experiments/        # API experiments and test fixtures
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

## Roadmap

- [x] Initial booking parser
- [x] Booking change detection engine
- [x] Notification formatter
- [x] TypeScript migration
- [x] Input validation and automated tests
- [x] Continuous integration
- [ ] Local booking storage
- [ ] Monitoring service
- [ ] Reliable live aviation data integration
- [ ] Mobile application
- [ ] Background monitoring and notifications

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