# CivicPulse AI — Next

A redesigned civic grievance prototype, based on the newer React project.

## Open the site

Extract this ZIP and open `index.html` in Chrome or Edge. No installation,
Internet connection or build command is necessary for Smart Demo AI mode.
All fonts, the hero concept image and runtime libraries are local.

The separately provided `CivicPulse-Next.html` is also a self-contained
version. To rebuild it after changing source, run `node build.mjs` from
this folder (Node.js is only required for bundling).

## Explore

- Home: layered riverfront motion graphics, animated network paths and
  compass rings, scenario-driven triage, ledger, interactive ward intelligence,
  department routing and an SLA simulation. Select a map pin or ward index row,
  then use Open ward queue to inspect that ward. The map is schematic and not
  intended for geographic navigation. Background motion can be paused from
  either the hero or the map; system reduced-motion preferences are respected.
- Report Issue: file a sample grievance, receive an AI-triaged dispatch ticket.
- Track Ticket: inspect a ticket's current status, priority and timeline.
- Officer Command: filter, inspect and update tickets; simulate SLA breaches.
- Analytics: explore the current demo ledger and KPIs.

All case data is browser-local. This is not an official municipal service;
the riverfront image is AI-generated concept artwork and illustrative comparison
benchmarks are not measured production results.

The existing Live Gemini option is available from the engine settings.
Smart Demo AI works without a key. Live API requests require a valid key and
network connection, and send the complaint text to the provider. No API key is
bundled. For a public deployment, place the key and AI calls on a secured
server rather than distributing a browser-side key.
