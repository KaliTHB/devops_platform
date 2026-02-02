# Authentication APIs

## Overview

Authentication APIs handle user login, logout, session management, and user profile operations.

## Endpoints

### POST /api/auth/login

Authenticate a user and create a session.

**Request Body:**
\`\`\`json
{
  "email": "admin@devops.com",
  "password": "password123"
}
\`\`\`

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "admin@devops.com",
      "role": "ADMIN",
      "userType": "DEFAULT"
    },
    "token": "jwt-token"
  }
}
\`\`\`

**Status Codes:**
- `200` - Login successful
- `401` - Invalid credentials
- `429` - Too many login attempts

### POST /api/auth/logout

Logout the current user and invalidate session.

**Headers:**
\`\`\`
Authorization: Bearer <token>
\`\`\`

**Response:**
\`\`\`json
{
  "success": true,
  "message": "Logged out successfully"
}
\`\`\`

### GET /api/auth/session

Get current session information.

**Headers:**
\`\`\`
Authorization: Bearer <token>
\`\`\`

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "admin@devops.com",
      "role": "ADMIN"
    },
    "sessionId": "session-uuid",
    "expiresAt": "2025-01-16T10:30:00Z"
  }
}
\`\`\`

### GET /api/auth/me

Get current user profile information.

**Headers:**
\`\`\`
Authorization: Bearer <token>
\`\`\`

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "id": "uuid",
    "email": "admin@devops.com",
    "role": "ADMIN",
    "userType": "DEFAULT",
    "createdAt": "2025-01-01T00:00:00Z",
    "lastLogin": "2025-01-15T10:30:00Z"
  }
}
\`\`\`

### GET /api/profile

Get detailed user profile with preferences.

**Headers:**
\`\`\`
Authorization: Bearer <token>
\`\`\`

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "admin@devops.com",
      "role": "ADMIN",
      "userType": "DEFAULT"
    },
    "preferences": {
      "theme": "dark",
      "notifications": true,
      "timezone": "UTC"
    }
  }
}
\`\`\`

## Error Codes

- `AUTH_001` - Invalid credentials
- `AUTH_002` - Session expired
- `AUTH_003` - Account locked
- `AUTH_004` - Invalid token format
