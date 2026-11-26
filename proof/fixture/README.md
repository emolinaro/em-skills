# retry-service

A small TypeScript service with a retry helper used by the checkout API.

The service exposes one endpoint, `POST /checkout`, and one retry rule used by
the payment client. The repository has a test file for the retry rule and a
short operations note in `docs/checkout.md`.
