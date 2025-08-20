# MCP Server Implementation Plan

## Project Goal
**Enable Claude web access to Todoist via secure HTTP API**

Create a production-ready web service that allows Claude (and other AI assistants) to manage Todoist tasks through a secure, authenticated HTTP interface using the Model Context Protocol.

## Target Architecture
```
Internet → Nginx (HTTPS/443) → Caddy (API validation/8902) → Todoist MCP (HTTP/8901) → Todoist API
                                          ↓                              ↓
                                  Secure API Key Validation      JSON-RPC MCP Protocol
                                  /api-key-here/todoist          (13 Todoist tools)
```

## Current Status: ✅ 100% COMPLETE
**Infrastructure**: ✅ Complete and working  
**Security**: ✅ Complete and working  
**Protocol**: ✅ JSON-RPC MCP working correctly

## What's Been Completed ✅

### 1. Infrastructure & Security
- **nginx**: HTTPS termination with Let's Encrypt SSL for `mcp.expertstudio.net`
- **Caddy**: API key validation proxy on port 8902
- **Docker**: Containerized services with isolated network
- **API Keys**: 3 production-ready 256-bit secure keys generated

### 2. API Key Management
**Production API Key** (256-bit entropy, URL-safe):
- **MCP Server**: `YOUR_API_KEY_HERE` (stored in .env file)

### 3. Working URLs (Infrastructure Ready)
- `https://mcp.expertstudio.net/YOUR_API_KEY_HERE/todoist`

**Current Behavior**: ✅ API validation works, ✅ returns JSON-RPC MCP protocol

## What Was Fixed ✅

### The Problem (SOLVED)
~~Previously using **Doist/todoist-ai** (desktop MCP server) + **MCP Inspector** (debugging tool)~~
- ~~MCP Inspector serves HTML web interface for human debugging~~
- ~~Claude expects JSON-RPC MCP protocol for programmatic access~~
- ~~**Wrong protocol**: HTML webpage ≠ MCP API~~

### The Solution (IMPLEMENTED)
Successfully converted existing MCP server from desktop (stdio) to web (HTTP) transport:
- ✅ Kept all business logic and 13 Todoist tools (90% of code)
- ✅ Replaced transport layer only (10% of code)  
- ✅ Removed MCP Inspector dependency
- ✅ Fixed Caddy path routing for proper request forwarding

## Implementation Plan

### Files to Modify (3 files only)
```
todoist/src/src/main.ts        ← Replace stdio transport with HTTP transport
todoist/src/package.json       ← Add express dependency  
todoist/Dockerfile             ← Change startup command
```

### Files to Preserve (90% of codebase)
```
✅ mcp-server.ts                 (core server setup - transport agnostic)
✅ mcp-helpers.ts                (infrastructure helpers)
✅ todoist-tool.ts               (type definitions)
✅ tool-helpers.ts               (utility functions)
✅ tools/*.ts                    (all 13 Todoist tool definitions)
```

### Steps
1. **Add Express.js** (5 minutes)
   ```bash
   cd /opt/mcp-servers/todoist/src
   npm install express @types/express
   ```

2. **Rewrite main.ts** (1-2 hours)
   ```typescript
   // Replace stdio transport with HTTP transport
   import express from 'express'
   import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
   
   const app = express()
   const transport = new StreamableHTTPServerTransport()
   app.post('/mcp', async (req, res) => {
     await transport.handleRequest(req, res, req.body)
   })
   app.listen(8901, '0.0.0.0')
   ```

3. **Update Dockerfile** (2 minutes)
   ```dockerfile
   # Replace: CMD ["npm", "start"]  
   # With:    CMD ["node", "dist/main.js"]
   ```

4. **Test** (15 minutes)
   ```bash
   docker-compose down && docker-compose build todoist-mcp && docker-compose up -d
   curl http://localhost:8902/YOUR_API_KEY_HERE/todoist
   # Expected: JSON-RPC response (not HTML)
   ```

## Success Criteria ✅ ALL COMPLETE
- ✅ Valid API keys return JSON MCP responses
- ✅ Invalid API keys return 403 Forbidden  
- ✅ All 13 Todoist tools accessible via HTTP
- ✅ Claude web can connect and manage Todoist tasks

## Final Test Results ✅
```bash
# Discovery endpoint test
curl -X GET https://mcp.expertstudio.net/YOUR_API_KEY_HERE/todoist
# Returns: {"name":"todoist-mcp-server","version":"0.1.0","protocolVersion":"2024-11-05","capabilities":{"tools":{"listChanged":true}}}

# MCP initialization test  
curl -X POST https://mcp.expertstudio.net/YOUR_API_KEY_HERE/todoist \
  -H "Content-Type: application/json" -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {"protocolVersion": "2024-11-05", "capabilities": {"tools": {}}, "clientInfo": {"name": "test-client", "version": "1.0.0"}}}'
# Returns: event: message / data: {"result":{"protocolVersion":"2024-11-05","capabilities":{"tools":{"listChanged":true}},"serverInfo":{"name":"todoist-mcp-server","version":"0.1.0"}...
```

## Environment Info

### Directory Structure
```
/opt/mcp-servers/
├── .env                        # Todoist API key
├── docker-compose.yml          # Caddy + Todoist services
├── caddy/Caddyfile            # API key validation config
├── todoist/
│   ├── Dockerfile             # Node.js 20 build
│   └── src/                   # Doist/todoist-ai source
└── scripts/validate-api-key.sh # Unused (Caddy validates inline)
```

### Port Allocation
- **80/443**: nginx (HTTPS termination)
- **8902**: Caddy (API validation proxy)  
- **8901**: Todoist MCP (HTTP server)

### Testing Commands
```bash
# Valid API key test (expect JSON)
curl http://localhost:8902/YOUR_API_KEY_HERE/todoist

# Invalid API key test (expect 403)
curl http://localhost:8902/invalid-key/todoist

# Production HTTPS test
curl https://mcp.expertstudio.net/YOUR_API_KEY_HERE/todoist
```

## Estimated Completion Time
**2-4 hours total** - Infrastructure is complete, only transport layer needs conversion.