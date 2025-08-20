import express from 'express'
import { randomUUID } from 'node:crypto'
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import dotenv from 'dotenv'
import { getMcpServer } from './mcp-server.js'

function main() {
    const todoistApiKey = process.env.TODOIST_API_KEY
    if (!todoistApiKey) {
        throw new Error('TODOIST_API_KEY is not set')
    }

    // We'll create server instances per request for proper session handling
    
    // Create Express app for HTTP handling
    const app = express()
    app.use(express.json())
    
    // Health check endpoint
    app.get('/health', (_req, res) => {
        res.json({ status: 'healthy', service: 'todoist-mcp' })
    })
    
    // Create stateless MCP endpoints
    
    // Store active sessions
    const sessions = new Map()
    
    // Handle simple GET for MCP endpoint discovery (must come before POST handler)
    app.get('/', (_req, res) => {
        // Return basic MCP server info for discovery
        res.setHeader('Content-Type', 'application/json')
        res.json({
            name: 'todoist-mcp-server',
            version: '0.1.0',
            protocolVersion: '2025-03-26',
            capabilities: {
                tools: { listChanged: true }
            }
        })
    })
    
    // Handle MCP protocol requests (POST only)
    app.post('/', async (req, res) => {
        try {
            console.log(`${req.method} ${req.url} - Headers:`, req.headers)
            
            // Get or create session
            let sessionId = req.headers['mcp-session-id'] as string
            if (!sessionId) {
                sessionId = randomUUID()
            }
            
            let session = sessions.get(sessionId)
            if (!session) {
                // Create new session
                const transport = new StreamableHTTPServerTransport({
                    sessionIdGenerator: () => sessionId
                })
                const server = getMcpServer({ todoistApiKey })
                await server.connect(transport)
                
                session = { transport, server }
                sessions.set(sessionId, session)
                
                console.log(`Created new session: ${sessionId}`)
            }
            
            // Handle the request with the session transport
            await session.transport.handleRequest(req, res, req.body)
            
        } catch (error) {
            console.error('Error handling MCP request:', error)
            if (!res.headersSent) {
                res.status(500).json({
                    jsonrpc: '2.0',
                    error: {
                        code: -32603,
                        message: 'Internal error'
                    }
                })
            }
        }
    })

    // Start HTTP server
    app.listen(8901, '0.0.0.0', () => {
        console.error('MCP HTTP server started on port 8901')
    })
}

dotenv.config()
main()