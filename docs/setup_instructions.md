# Interactive Terminal Setup Instructions

## Step 1: Install Dependencies
```bash
npm install ws concurrently
```

## Step 2: Create WebSocket Server
1. Save the WebSocket server code as `websocket-server.js` in your project root
2. Update your `package.json` with the new scripts

## Step 3: Environment Configuration
Create or update your `.env.local` file:
```env
NEXT_PUBLIC_WEBSOCKET_ENABLED=true
NEXT_PUBLIC_WEBSOCKET_URL=ws://localhost:3001/ws
NEXT_PUBLIC_ALLOW_DEV_WS=true
```

## Step 4: Fix WebSocket Development Restriction
Update `lib/websocket.ts` to allow development connections (see the code fix above)

## Step 5: Run the Application

### Option A: Run both services together
```bash
npm run dev:full
```

### Option B: Run services separately
Terminal 1:
```bash
npm run dev
```

Terminal 2:
```bash
npm run websocket
```

## Step 6: Test the Terminal
1. Navigate to `/agents/{agent-id}/terminal`
2. Click "Start Session"
3. Enter commands and see real-time output

## Troubleshooting

### Common Issues:
- **Connection failed**: Check if WebSocket server is running on port 3001
- **Permission denied**: Ensure the WebSocket server has appropriate permissions
- **Commands not executing**: Verify the shell process is spawning correctly

### Debug Steps:
1. Check browser console for WebSocket connection errors
2. Check server logs for WebSocket server messages
3. Verify environment variables are loaded correctly

### Security Considerations:
- The terminal provides shell access - ensure proper authentication
- Consider limiting available commands in production
- Implement proper session timeout and cleanup
- Add input validation and sanitization

## Architecture Overview
```
Frontend (Next.js) --> WebSocket Client --> WebSocket Server (Port 3001) --> Shell Process
```

The terminal interface connects to a WebSocket server that spawns shell processes and streams input/output in real-time.