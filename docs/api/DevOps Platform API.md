# DevOps Platform API Documentation

This document provides comprehensive documentation for all API endpoints in the DevOps Platform application.

## Table of Contents

- [Authentication APIs](./authentication.md)
- [Core Resource APIs](./core-resources.md)
- [Dashboard & Monitoring APIs](./dashboard-monitoring.md)
- [Notification APIs](./notifications.md)
- [Security & Audit APIs](./security-audit.md)
- [System Administration APIs](./system-admin.md)
- [Development & Testing APIs](./development-testing.md)

## Base URL

All API endpoints are relative to the base URL of your deployment:
- Development: `http://localhost:3000/api`
- Production: `https://your-domain.com/api`

## Authentication

Most API endpoints require authentication. Include the session token in your requests:

\`\`\`bash
curl -H "Authorization: Bearer <token>" https://your-domain.com/api/endpoint
\`\`\`

## Response Format

All API responses follow a consistent format:

\`\`\`json
{
  "success": true,
  "data": {},
  "message": "Operation completed successfully",
  "timestamp": "2025-01-15T10:30:00Z"
}
\`\`\`

## Error Handling

Error responses include detailed information:

\`\`\`json
{
  "success": false,
  "error": "Error message",
  "code": "ERROR_CODE",
  "timestamp": "2025-01-15T10:30:00Z"
}
\`\`\`

## Rate Limiting

API endpoints are rate-limited to prevent abuse:
- Standard endpoints: 100 requests per minute
- Authentication endpoints: 10 requests per minute
- Bulk operations: 20 requests per minute
