# Files to Update/Create for Reverse Tunnel Terminal

## 🆕 NEW FILES TO CREATE

### 1. **websocket-tunnel-server.js** (Project Root)
```bash
touch websocket-tunnel-server.js
```
**Action:** Create this file with the enhanced WebSocket server code from the `reverse_tunnel_websocket_server` artifact.

### 2. **database-schema-updates.sql** (Temporary file)
```bash
touch database-schema-updates.sql
```
**Action:** Create this file with the SQL code from the `database_ssh_schema` artifact, then run it:
```bash
psql "$DATABASE_URL" -f database-schema-updates.sql
```

### 3. **app/api/agents/[id]/status/route.ts**
```bash
mkdir -p app/api/agents/[id]
touch app/api/agents/[id]/status/route.ts
```
**Action:** Create this API endpoint with the code from the `agent_status_api` artifact.

##  EXISTING FILES TO UPDATE

### 4. **package.json**
**Location:** `package.json` (project root)
**Action:** Add the dependencies and scripts from the `package_json_ssh_config` artifact:

```json
{
  "scripts": {
    // Add these new scripts
    "websocket": "node websocket-tunnel-server.js",
    "dev:full": "concurrently \"npm run dev\" \"npm run websocket\"",
    "tunnel:server": "node websocket-tunnel-server.js"
  },
  "dependencies": {
    // Add these new dependencies
    "ws": "^8.16.0",
    "ssh2": "^1.15.0", 
    "pg": "^8.11.3",
    "concurrently": "^8.2.2"
  },
  "devDependencies": {
    // Add these dev dependencies
    "@types/ssh2": "^1.11.0",
    "@types/pg": "^8.10.9"
  }
}
```

### 5. **.env.local**
**Location:** `.env.local` (project root)
**Action:** Add the environment variables from the `env_template` artifact. At minimum, add:

```env
# WebSocket Configuration
NEXT_PUBLIC_WEBSOCKET_ENABLED=true
NEXT_PUBLIC_WEBSOCKET_URL=ws://localhost:3001/ws
NEXT_PUBLIC_ALLOW_DEV_WS=true

# SSH Configuration
SSH_PRIVATE_KEY_PATH=/opt/thbdevops/id_rsa
SSH_PUBLIC_KEY_PATH=/opt/thbdevops/id_rsa.pub
SSH_DEFAULT_USERNAME=devops
SSH_DEFAULT_PORT=22
SSH_HOST=your-public-server.com
SSH_PORT=22
SSH_USER=devops
```

### 6. **lib/websocket.ts**
**Location:** `lib/websocket.ts`
**Action:** Update the `shouldConnect` condition (around line 42-46):

**BEFORE:**
```typescript
const shouldConnect =
  websocketEnabled &&
  typeof window !== "undefined" &&
  websocketUrl &&
  !(websocketUrl.includes("localhost:3001") && process.env.NODE_ENV === "development")
```

**AFTER:**
```typescript
const shouldConnect =
  websocketEnabled &&
  typeof window !== "undefined" &&
  websocketUrl &&
  (process.env.NODE_ENV !== "development" || process.env.NEXT_PUBLIC_ALLOW_DEV_WS === "true")
```

### 7. **components/real-time/live-terminal.tsx**
**Location:** `components/real-time/live-terminal.tsx`
**Action:** Replace the entire file content with the code from the `updated_live_terminal` artifact.

##  SYSTEM CONFIGURATION FILES

### 8. **SSH Server Configuration** (Optional but Recommended)
**Location:** `/etc/ssh/sshd_config`
**Action:** Add/update these settings:

```bash
# Allow reverse tunnels
GatewayPorts yes
AllowTcpForwarding yes

# Security settings
PubkeyAuthentication yes
PasswordAuthentication no
PermitRootLogin no
```

**Then restart SSH:**
```bash
sudo systemctl restart sshd
```

### 9. **SSH Key Setup** (System Level)
**Action:** Run these commands:

```bash
# Create SSH key directory
sudo mkdir -p /opt/thbdevops
sudo chmod 750 /opt/thbdevops

# Generate SSH keys
sudo ssh-keygen -t rsa -b 4096 -f /opt/thbdevops/id_rsa -N ""
sudo chmod 600 /opt/thbdevops/id_rsa
sudo chmod 644 /opt/thbdevops/id_rsa.pub

# Create devops user
sudo useradd -m -s /bin/bash devops
sudo mkdir -p /home/devops/.ssh
sudo cp /opt/thbdevops/id_rsa.pub /home/devops/.ssh/authorized_keys
sudo chmod 700 /home/devops/.ssh
sudo chmod 600 /home/devops/.ssh/authorized_keys
sudo chown -R devops:devops /home/devops/.ssh
```

##  INSTALLATION CHECKLIST

### Step 1: Install Dependencies
```bash
npm install ws ssh2 pg concurrently @types/ssh2 @types/pg
```

### Step 2: Create Required Files
- [ ] Create `websocket-tunnel-server.js`
- [ ] Create `app/api/agents/[id]/status/route.ts`
- [ ] Create `database-schema-updates.sql` (temporary)

### Step 3: Update Existing Files
- [ ] Update `package.json` (add scripts and dependencies)
- [ ] Update `.env.local` (add environment variables)
- [ ] Update `lib/websocket.ts` (fix development restriction)
- [ ] Update `components/real-time/live-terminal.tsx` (replace entire file)

### Step 4: System Configuration
- [ ] Set up SSH keys (`/opt/thbdevops/id_rsa`)
- [ ] Create devops user and configure SSH access
- [ ] Update SSH server configuration
- [ ] Run database schema updates

### Step 5: Verification
- [ ] Start services: `npm run dev:full`
- [ ] Check WebSocket server starts on port 3001
- [ ] Verify database schema updates applied
- [ ] Test agent creation and JAR generation
- [ ] Test terminal connection (online/offline status)

## 🚫 FILES THAT DON'T NEED CHANGES

The following files should work as-is and don't need modifications:
- `app/agents/[id]/terminal/page.tsx` 
- `components/real-time/connection-status.tsx` 
- `hooks/use-real-time.ts` 
- Any other existing terminal-related files 

## 📂 DIRECTORY STRUCTURE AFTER UPDATES

```
project-root/
├── websocket-tunnel-server.js          # 🆕 NEW
├── package.json                        #  UPDATED
├── .env.local                          #  UPDATED
├── app/
│   └── api/
│       └── agents/
│           └── [id]/
│               └── status/
│                   └── route.ts        # 🆕 NEW
├── components/
│   └── real-time/
│       └── live-terminal.tsx           #  UPDATED
├── lib/
│   └── websocket.ts                    #  UPDATED
└── database-schema-updates.sql         # 🆕 TEMP (delete after running)
```

## ⚡ QUICK START COMMANDS

After creating/updating all files:

```bash
# 1. Install dependencies
npm install

# 2. Apply database updates
psql "$DATABASE_URL" -f database-schema-updates.sql

# 3. Set up SSH keys (run as sudo)
sudo ./setup-ssh-keys.sh  # You'll need to create this script with the SSH commands above

# 4. Start everything
npm run dev:full
```

The system will be ready when you see:
-  Next.js dev server running on port 3000
-  WebSocket server running on port 3001
-  Database connections working
-  SSH keys configured properly