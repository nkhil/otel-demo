# OTEL demo

## Setup

1. Install dependencies

```sh
cd client
npm install
cd server
npm install
```

2. Get Jaegar running

```sh
docker run --name jaeger -p 4318:4318 -p 16686:16686 jaegertracing/all-in-one:latest
```

3. Run the services

```sh
cd client
npm run start # starts on localhost:4000

cd server
npm run start # starts on localhost:4001
```

4. Complete some journeys

The text fields are optional, you may leave them blank

Visit `http://localhost:4000/enter-email` and click 'Next' on all pages to create some traces and spans.

Open devtools, and copy the 5 digit `sessionId` value in the cookie (eg: `z5T3m`)

Visit Jaegar in `http://localhost:16686/search` and search for your session ID by this search string in tags: `session.id=z5T3m`

You should see some traces like so:

![Jaegar](./jaegar-spans.png)
