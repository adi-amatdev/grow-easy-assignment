---
type: API Endpoint
title: GET /health
description: Liveness check returning service status and timestamp.
tags: [api, monitoring]
timestamp: 2026-07-07T00:00:00Z
---

# GET /health

## Description

Simple health check endpoint for monitoring and load balancer liveness probes.

## Response (200)

```json
{
  "status": "ok",
  "timestamp": "2026-07-07T12:00:00Z"
}
```

## Implementation

```typescript
app.get("/health", (c) =>
  c.json({ status: "ok", timestamp: new Date().toISOString() })
)
```
