# Flight Sentinel

Telegram bot for automated flight monitoring, schedule tracking, and flight status notifications.

> **Project status:** Product discovery / pre-MVP. The bot is not yet implemented or available for use.

## Overview

Flight Sentinel aims to help travelers stay informed about changes to their upcoming flights without repeatedly checking airline or airport websites. It is a personal, non-commercial pet project focused on learning Telegram bot development, backend engineering, external API integration, and reliable background processing.

## Planned MVP

- Add a flight by flight number and departure date.
- View and remove tracked flights.
- Periodically retrieve flight status and schedule information.
- Notify users about delays, cancellations, rescheduling, and terminal or gate changes when reported by the data provider.
- Store flight change history and avoid duplicate notifications.
- Send daily summaries and support notification preferences.

## Future ideas

- Import flight details from PDF tickets and itinerary receipts.
- Group flights into trips and assess connection risks.
- Check-in reminders, destination weather, and family access.
- Telegram Mini App and flight maps.
- AI-assisted explanations grounded in verified flight data.

## Technical direction

TypeScript, Node.js, and grammY are initial candidates. Database, scheduling, deployment, and aviation data provider decisions will be made after discovery and feasibility testing.

Flight facts must come from verifiable data sources. The service must distinguish unavailable or stale information from confirmed flight status. Users should always consult their airline for official travel decisions.

## Documentation and roadmap

- [Product brief and draft MVP scope](docs/product/vision.md)
- [Development backlog](https://github.com/SpldierDetector/flight-sentinel/issues)

## Security and privacy

Never commit credentials, API tokens, real tickets, passenger information, or production data. Use synthetic examples in documentation and tests.

## License

No license has been selected yet. Public visibility does not grant a general open-source license.
