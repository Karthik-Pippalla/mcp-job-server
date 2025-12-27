# MCP Job Server

Node.js + Express server implementing Model Context Protocol flows for a job-application assistant.

Principles:
- Server is the only place where agents live
- Client sends state and executes actions
- Event-driven, confidence scores on decisions
- No DOM logic, no hardcoded job sites
- No AI calls yet (placeholders)

## Endpoints

- POST /mcp/resume/upload
- POST /mcp/profile/submit
- POST /mcp/application/detect
- POST /mcp/application/feedback

## Run

```bash
npm install
npm start
```

## Extend
- Replace in-memory stores with a DB
- Add vector DB for evidence tracking
- Plug real parsers and models into agents
