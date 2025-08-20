FROM node:20-alpine

# Set working directory
WORKDIR /app

# Copy package files first for better layer caching
COPY src/package*.json ./

# Install dependencies
RUN npm install

# Copy source code
COPY src/ ./

# Build the TypeScript project
RUN npm run build

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S mcp -u 1001 -G nodejs

# Change ownership of app directory
RUN chown -R mcp:nodejs /app

# Switch to non-root user
USER mcp

# Expose port 8901 for MCP server
EXPOSE 8901

# Start the MCP server with HTTP transport
CMD ["node", "dist/main.js"]