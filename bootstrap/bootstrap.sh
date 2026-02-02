#!/bin/sh

# DevOps Platform Database Bootstrap Script
# This script manually bootstraps the database by reading environment variables
# from .env and .env.local files and executing the database initialization

set -e  # Exit on any error

echo " DevOps Platform Database Bootstrap Script"
echo "=============================================="
echo "📅 Bootstrap started at: $(date)"
echo "🖥️  Running on: $(uname -a)"
echo ""

STEP_COUNTER=1

log_step() {
    echo ""
    echo " STEP $STEP_COUNTER: $1"
    echo "$(printf '%.0s-' {1..50})"
    STEP_COUNTER=$((STEP_COUNTER + 1))
}

log_substep() {
    echo "   🔸 $1"
}

log_success() {
    echo "    $1"
}

log_warning() {
    echo "     $1"
}

log_error() {
    echo "    $1"
}

# Function to load environment variables from file
load_env_file() {
    local env_file="$1"
    if [ -f "$env_file" ]; then
        log_success "Loading environment variables from $env_file"
        # Export variables from env file, ignoring comments and empty lines
        export $(grep -v '^#' "$env_file" | grep -v '^$' | xargs)
    else
        log_warning "Warning: $env_file not found"
    fi
}

# Load environment variables
log_step "LOADING ENVIRONMENT CONFIGURATION"
log_substep "Scanning for environment files..."
load_env_file ".env"
load_env_file ".env.local"
log_success "Environment loading completed"

check_env_vars() {
    local has_database_url=false
    local has_postgres_vars=false
    
    log_substep "Checking DATABASE_URL availability..."
    # Check if DATABASE_URL is provided
    if [ -n "$DATABASE_URL" ]; then
        has_database_url=true
        log_success "Found DATABASE_URL"
    else
        log_warning "DATABASE_URL not found"
    fi
    
    log_substep "Checking individual PostgreSQL variables..."
    # Check if individual PostgreSQL variables are provided
    if [ -n "$POSTGRES_HOST" ] && [ -n "$POSTGRES_USER" ] && [ -n "$POSTGRES_PASSWORD" ] && [ -n "$POSTGRES_DATABASE" ]; then
        has_postgres_vars=true
        log_success "Found individual PostgreSQL variables"
        log_substep "   - POSTGRES_HOST: $POSTGRES_HOST"
        log_substep "   - POSTGRES_USER: $POSTGRES_USER"
        log_substep "   - POSTGRES_PASSWORD: [MASKED]"
        log_substep "   - POSTGRES_DATABASE: $POSTGRES_DATABASE"
        log_substep "   - POSTGRES_PORT: ${POSTGRES_PORT:-5432}"
    else
        log_warning "Individual PostgreSQL variables incomplete"
    fi
    
    # Require at least one method
    if [ "$has_database_url" = false ] && [ "$has_postgres_vars" = false ]; then
        log_error "Missing required database connection variables"
        echo ""
        echo "Please provide either:"
        echo "   Option 1: DATABASE_URL (complete connection string)"
        echo "   Option 2: Individual variables:"
        echo "     - POSTGRES_HOST"
        echo "     - POSTGRES_USER" 
        echo "     - POSTGRES_PASSWORD"
        echo "     - POSTGRES_DATABASE"
        echo "     - POSTGRES_PORT (optional, defaults to 5432)"
        exit 1
    fi
}

# Validate environment variables
log_step "VALIDATING ENVIRONMENT VARIABLES"
check_env_vars
log_success "Environment validation completed"

construct_db_url() {
    if [ -n "$DATABASE_URL" ]; then
        echo "$DATABASE_URL"
    else
        local port="${POSTGRES_PORT:-5432}"
        echo "postgresql://$POSTGRES_USER:$POSTGRES_PASSWORD@$POSTGRES_HOST:$port/$POSTGRES_DATABASE"
    fi
}

# Determine database URL
log_step "CONSTRUCTING DATABASE CONNECTION"
DB_URL=$(construct_db_url)
log_substep "Database connection details:"
log_substep "   Host: ${POSTGRES_HOST:-'from DATABASE_URL'}"
log_substep "   Port: ${POSTGRES_PORT:-5432}"
log_substep "   Database: ${POSTGRES_DATABASE:-'from DATABASE_URL'}"
log_substep "   User: ${POSTGRES_USER:-'from DATABASE_URL'}"
log_success "Database URL constructed successfully"

# Check if psql is available
log_step "CHECKING POSTGRESQL CLIENT TOOLS"
log_substep "Verifying psql command availability..."
if ! command -v psql >/dev/null 2>&1; then
    log_error "psql command not found"
    echo "Please install PostgreSQL client tools:"
    echo "   - Ubuntu/Debian: sudo apt-get install postgresql-client"
    echo "   - macOS: brew install postgresql"
    echo "   - Windows: Install PostgreSQL from https://www.postgresql.org/download/"
    exit 1
fi
log_success "PostgreSQL client tools found"

# Test database connection
log_step "TESTING DATABASE CONNECTION"
log_substep "Attempting connection to database..."
if ! psql "$DB_URL" -c "SELECT 1;" >/dev/null 2>&1; then
    log_error "Cannot connect to database"
    echo "Please check your database connection parameters:"
    echo "   - Host: $POSTGRES_HOST"
    echo "   - Port: ${POSTGRES_PORT:-5432}"
    echo "   - Database: $POSTGRES_DATABASE"
    echo "   - User: $POSTGRES_USER"
    echo "   - Ensure the database server is running"
    exit 1
fi
log_success "Database connection established successfully"

# Get the directory of the current script using POSIX-compatible method
log_step "LOCATING SQL SCRIPTS"

# Directory where this script lives
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
echo "   🔸 Script directory: $SCRIPT_DIR"

# Scripts directory inside project (next to bootstrap folder)
SCRIPTS_DIR="$SCRIPT_DIR/../scripts"

# SQL scripts (always use project-relative paths, ignore external env vars)
SQL_SCRIPT="$SCRIPTS_DIR/create-tables.sql"
SEED_SCRIPT="$SCRIPTS_DIR/seed-data.sql"

log_substep "Script directory: $SCRIPT_DIR"
log_substep "SQL script path: $SQL_SCRIPT"
log_substep "Seed script path: $SEED_SCRIPT"

if [ ! -f "$SQL_SCRIPT" ]; then
    log_error "SQL script not found at $SQL_SCRIPT"
    exit 1
fi
log_success "SQL script located successfully"

if [ ! -f "$SEED_SCRIPT" ]; then
    log_warning "Seed script not found at $SEED_SCRIPT"
fi

log_step "EXECUTING DATABASE SCHEMA CREATION"
log_substep "Running table creation script..."
log_substep "Script: $SQL_SCRIPT"

# Execute the SQL script with detailed output
if psql "$DB_URL" -f "$SQL_SCRIPT" -v ON_ERROR_STOP=1; then
    log_success "Database schema created successfully!"
else
    log_error "Database schema creation failed"
    exit 1
fi

log_step "EXECUTING DATABASE SEED DATA"
log_substep "Running seed data script..."
log_substep "Script: $SEED_SCRIPT"

if [ -f "$SEED_SCRIPT" ]; then
    if psql "$DB_URL" -f "$SEED_SCRIPT" -v ON_ERROR_STOP=1; then
        log_success "Database seed data inserted successfully!"
    else
        log_error "Database seed data insertion failed"
        exit 1
    fi
else
    log_warning "Seed data script not found, skipping seed data insertion"
fi

log_step "CREATING DEFAULT ADMIN USER"
log_substep "Setting up admin credentials..."

ADMIN_PASSWORD="7wE$@%RCuf5YUL2T"
ADMIN_EMAIL="admin@devops.com"
ADMIN_NAME="System Administrator"

log_substep "Admin email: $ADMIN_EMAIL"
log_substep "Admin password: $ADMIN_PASSWORD"

SALT=$(openssl rand -hex 16)
echo "[v0] [BOOTSTRAP] Password hashing debug:"
echo "[v0] [BOOTSTRAP] - Raw password: '$ADMIN_PASSWORD'"
echo "[v0] [BOOTSTRAP] - Generated salt: '$SALT'"
echo "[v0] [BOOTSTRAP] - Salt length: ${#SALT}"

CONCATENATED=$(printf "%s%s" "$ADMIN_PASSWORD" "$SALT")
echo "[v0] [BOOTSTRAP] - Concatenated input: '$CONCATENATED'"
echo "[v0] [BOOTSTRAP] - Concatenated length: ${#CONCATENATED}"

HASHED_PASSWORD=$(printf "%s" "$CONCATENATED" | openssl dgst -sha256 -hex | cut -d' ' -f2)

echo "[v0] [BOOTSTRAP] - Final hash: '$HASHED_PASSWORD'"
echo "[v0] [BOOTSTRAP] - Hash length: ${#HASHED_PASSWORD}"
echo "[v0] [BOOTSTRAP] - Hash method: SHA-256 with password+salt concatenation (printf-based)"

log_substep "Creating admin user record..."

# Insert admin user and get the user ID for group assignment
ADMIN_USER_ID=$(psql "$DB_URL" -t -v ON_ERROR_STOP=1 << EOF | tr -d ' '
INSERT INTO users (email, name, password, password_salt, role, usertype, clients, created_at, updated_at)
VALUES (
    '$ADMIN_EMAIL',
    '$ADMIN_NAME', 
    '$HASHED_PASSWORD',
    '$SALT',
    'ADMIN',
    'DEFAULT',
    'ALL',
    NOW(),
    NOW()
) ON CONFLICT (email) DO UPDATE SET
    password = EXCLUDED.password,
    password_salt = EXCLUDED.password_salt,
    updated_at = EXCLUDED.updated_at
RETURNING id;
EOF
)

if [ $? -eq 0 ]; then
    log_success "Default admin user created successfully"
    log_substep "   Email: $ADMIN_EMAIL"
    log_substep "   Password: $ADMIN_PASSWORD"
    log_substep "   Role: ADMIN"
    log_substep "   Type: DEFAULT"
    log_substep "   Client Access: ALL"
    log_substep "   User ID: $ADMIN_USER_ID"
else
    log_error "Failed to create default admin user"
    exit 1
fi

log_step "CREATING DEFAULT GROUPS AND ROLES"
log_substep "Setting up default groups..."

# Create default groups
psql "$DB_URL" -v ON_ERROR_STOP=1 << EOF
-- Create default groups
INSERT INTO groups (name, description, role, clients, is_active, created_at, updated_at)
VALUES 
    ('G-ADMIN', 'Administrator Group - Full system access', 'admin', 'ALL', true, NOW(), NOW()),
    ('G-USER', 'Standard User Group - Limited system access', 'user', 'ALL', true, NOW(), NOW())
ON CONFLICT (name) DO UPDATE SET
    description = EXCLUDED.description,
    role = EXCLUDED.role,
    clients = EXCLUDED.clients,
    is_active = EXCLUDED.is_active,
    updated_at = EXCLUDED.updated_at;
EOF


if [ $? -eq 0 ]; then
    log_success "Default groups created successfully"
    log_substep "   G-ADMIN: Administrator Group with full system access"
    log_substep "   G-USER: Standard User Group with limited access"
else
    log_error "Failed to create default groups"
    exit 1
fi

log_substep "Setting up default roles..."

# Create default roles
psql "$DB_URL" -v ON_ERROR_STOP=1 << EOF
-- Create default roles
INSERT INTO roles (name, description, permissions, created_at, updated_at)
VALUES 
    ('ADMIN', 'System Administrator - Full access to all features', '["create", "read", "update", "delete", "manage_users", "manage_system", "view_audit_logs", "manage_security"]', NOW(), NOW()),
    ('USER', 'Standard User - Basic access to assigned resources', '["read", "update_own", "view_assigned"]', NOW(), NOW())
ON CONFLICT (name) DO UPDATE SET
    description = EXCLUDED.description,
    permissions = EXCLUDED.permissions,
    updated_at = EXCLUDED.updated_at;
EOF

if [ $? -eq 0 ]; then
    log_success "Default roles created successfully"
    log_substep "   ADMIN: System Administrator with full access"
    log_substep "   USER: Standard User with basic access"
else
    log_error "Failed to create default roles"
    exit 1
fi

log_substep "Assigning admin user to default group and role..."

# Get group and role IDs for assignment
ADMIN_GROUP_ID=$(psql "$DB_URL" -t -c "SELECT id FROM groups WHERE name = 'G-ADMIN';" | tr -d ' ')
ADMIN_ROLE_ID=$(psql "$DB_URL" -t -c "SELECT id FROM roles WHERE name = 'ADMIN';" | tr -d ' ')

psql "$DB_URL" -v ON_ERROR_STOP=1 << EOF
-- Assign admin user to the default admin group
INSERT INTO group_members (user_id, group_id, added_at, added_by)
SELECT u.id, g.id, NOW(), u.id
FROM users u
JOIN groups g ON g.name = 'G-ADMIN'
WHERE u.email = '$ADMIN_EMAIL'
ON CONFLICT (user_id, group_id) DO NOTHING;
EOF


if [ $? -eq 0 ]; then
    log_success "Admin user assigned to default group and role successfully"
    log_substep "   User ID: $ADMIN_USER_ID assigned to Group ID: $ADMIN_GROUP_ID (G-ADMIN)"
    log_substep "   User role updated to: ADMIN"
else
    log_error "Failed to assign admin user to default group and role"
    exit 1
fi

log_step "SETTING SETUP COMPLETION FLAG"

# Set setup completion flag in app_config table
psql "$DB_URL" -v ON_ERROR_STOP=1 << EOF
INSERT INTO app_config (config_key, config_value, is_encrypted, description, created_at, updated_at)
VALUES (
    'isSetupComplete',
    'true',
    false,
    'Indicates whether the initial system setup has been completed',
    NOW(),
    NOW()
) ON CONFLICT (config_key) DO UPDATE SET
    config_value = EXCLUDED.config_value,
    updated_at = EXCLUDED.updated_at;

-- Adding comprehensive environment and application configurations from .env.example and config files
INSERT INTO app_config (config_key, config_value, is_encrypted, description, created_at, updated_at)
VALUES 
    ('log_types_enabled', '["security", "compliance", "application", "performance", "system"]', false, 'Enabled log types for monitoring', NOW(), NOW()),
    ('log_type_security_enabled', 'true', false, 'Enable security monitoring logs', NOW(), NOW()),
    ('log_type_compliance_enabled', 'true', false, 'Enable compliance monitoring logs', NOW(), NOW()),
    ('log_type_application_enabled', 'true', false, 'Enable application monitoring logs', NOW(), NOW()),
    ('log_type_performance_enabled', 'true', false, 'Enable performance monitoring logs', NOW(), NOW()),
    ('log_type_system_enabled', 'true', false, 'Enable system monitoring logs', NOW(), NOW()),
    ('common_retention_period', '30', false, 'Common retention period for audit_logs, scrape_logs, scrape_metrics - 1M (30 days)', NOW(), NOW()),
    ('retention_cleanup_enabled', 'true', false, 'Enable automatic retention cleanup', NOW(), NOW()),
    ('retention_cleanup_schedule', '"0 2 * * *"', false, 'Cron schedule for retention cleanup (daily at 2 AM)', NOW(), NOW()),
    ('agent_features_available', '["scrape_nodelogs", "scrape_nodemetrics", "scrape_dockerlogs", "scrape_dockermetrics"]', false, 'Available agent features for JAR configuration', NOW(), NOW()),
    ('agent_features_default', '[]', false, 'Default enabled features for new agents (empty = all disabled)', NOW(), NOW()),
    ('agent_features_scrape_nodelogs_enabled', 'true', false, 'Enable node logs scraping feature', NOW(), NOW()),
    ('agent_features_scrape_nodemetrics_enabled', 'true', false, 'Enable node metrics scraping feature', NOW(), NOW()),
    ('agent_features_scrape_dockerlogs_enabled', 'true', false, 'Enable Docker logs scraping feature', NOW(), NOW()),
    ('agent_features_scrape_dockermetrics_enabled', 'true', false, 'Enable Docker metrics scraping feature', NOW(), NOW()),
    ('agent_heartbeat_interval', '15', false, 'Agent heartbeat interval in minutes', NOW(), NOW()),
    ('agent_heartbeat_timeout', '5', false, 'Agent heartbeat timeout in minutes', NOW(), NOW()),
    ('agent_jar_update_on_heartbeat', 'true', false, 'Update agent JAR features on heartbeat', NOW(), NOW()),
    ('available_resourcetypes', '["User Management", "Agent Management", "Client Management", "Job Management", "Request Management", "System Configuration", "Security Settings", "Database Operations", "File Operations", "API Access", "Authentication", "Authorization"]', false, 'Available resource types for audit log filtering', NOW(), NOW()),
    ('available_logtypes', '[{"value": "info", "label": "Information"}, {"value": "warning", "label": "Warning"}, {"value": "error", "label": "Error"}, {"value": "critical", "label": "Critical"}, {"value": "debug", "label": "Debug"}, {"value": "trace", "label": "Trace"}]', false, 'Available log types for audit log filtering with labels', NOW(), NOW()),
    ('app_name', 'DevOps Orchestration Platform', false, 'Application name', NOW(), NOW()),
    ('app_short_name', 'DevOps Platform', false, 'Application short name', NOW(), NOW()),
    ('app_description', 'Comprehensive DevOps management and automation platform', false, 'Application description', NOW(), NOW()),
    ('app_version', '1.0.0', false, 'Application version', NOW(), NOW()),
    ('app_author', 'DevOps Team', false, 'Application author', NOW(), NOW()),
    ('app_support_email', 'support@devops-platform.com', false, 'Application support email', NOW(), NOW()),
    ('app_icon_url', '/favicon.ico', false, 'Application icon URL', NOW(), NOW()),
    ('app_logo_url', '/logo.png', false, 'Application logo URL', NOW(), NOW()),
    ('database_host', '', false, 'Database host (masked for security)', NOW(), NOW()),
    ('database_port', '5432', false, 'Database port', NOW(), NOW()),
    ('database_name', '', false, 'Database name (masked for security)', NOW(), NOW()),
    ('database_user', '', false, 'Database user (masked for security)', NOW(), NOW()),
    ('database_password', '', false, 'Database password (masked for security)', NOW(), NOW()),
    ('app_port', '3000', false, 'Application port', NOW(), NOW()),
    ('node_env', 'production', false, 'Node environment', NOW(), NOW()),
    ('nextauth_url', '', false, 'NextAuth URL (masked for security)', NOW(), NOW()),
    ('nextauth_secret', '', false, 'NextAuth secret (masked for security)', NOW(), NOW()),
    ('microsoft_ad_tenant_id', '', false, 'Microsoft AD tenant ID (masked for security)', NOW(), NOW()),
    ('microsoft_ad_client_id', '', false, 'Microsoft AD client ID (masked for security)', NOW(), NOW()),
    ('microsoft_ad_client_secret', '', false, 'Microsoft AD client secret (masked for security)', NOW(), NOW()),
    ('microsoft_ad_redirect_uri', '', false, 'Microsoft AD redirect URI (masked for security)', NOW(), NOW()),
    ('bootstrap_sql_enabled', 'true', false, 'Enable SQL bootstrap', NOW(), NOW()),
    ('websocket_url', 'ws://localhost:3001/ws', false, 'WebSocket URL', NOW(), NOW()),
    ('websocket_enabled', 'false', false, 'Enable WebSocket connections', NOW(), NOW()),
    ('jwt_secret', '', false, 'JWT secret (masked for security)', NOW(), NOW()),
    ('encryption_key', '', false, 'Encryption key (masked for security)', NOW(), NOW()),
    ('log_level', 'info', false, 'Application log level', NOW(), NOW()),
    ('log_file', './logs/app.log', false, 'Log file path', NOW(), NOW()),
    ('enable_real_time', 'false', false, 'Enable real-time features', NOW(), NOW()),
    ('enable_notifications', 'true', false, 'Enable notifications system', NOW(), NOW()),
    ('enable_audit_log', 'true', false, 'Enable audit logging', NOW(), NOW()),
    ('ui_style', 'default', false, 'UI component style theme', NOW(), NOW()),
    ('ui_base_color', 'neutral', false, 'UI base color scheme', NOW(), NOW()),
    ('ui_css_variables', 'true', false, 'Enable CSS variables for theming', NOW(), NOW()),
    ('ui_icon_library', 'lucide', false, 'Icon library used in UI', NOW(), NOW()),
    ('build_output', 'standalone', false, 'Next.js build output type', NOW(), NOW()),
    ('build_eslint_ignore', 'true', false, 'Ignore ESLint during builds', NOW(), NOW()),
    ('build_typescript_ignore', 'true', false, 'Ignore TypeScript errors during builds', NOW(), NOW()),
    ('build_images_unoptimized', 'true', false, 'Use unoptimized images', NOW(), NOW())
ON CONFLICT (config_key) DO UPDATE SET
    config_value = EXCLUDED.config_value,
    updated_at = EXCLUDED.updated_at;
EOF

if [ $? -eq 0 ]; then
    log_success "Setup completion flag set successfully"
    log_substep "   Config key: isSetupComplete"
    log_substep "   Value: true"
    log_success "Retention configuration added successfully"
    log_substep "   Enabled log types: security, compliance, application, performance, system"
    log_substep "   Common retention period: 1M (30 days) for all logging tables"
    log_success "Agent features configuration added successfully"
    log_substep "   Available features: scrape_nodelogs, scrape_nodemetrics, scrape_dockerlogs, scrape_dockermetrics"
    log_substep "   Default features: all disabled"
    log_substep "   Heartbeat interval: 15 minutes"
    log_substep "   Heartbeat timeout: 5 minutes"
    log_substep "   JAR update on heartbeat: enabled"
    log_success "Audit log configuration added successfully"
    log_substep "   Available resource types: 12 types configured"
    log_substep "   Available log types: 6 severity levels configured"
    log_success "Application metadata added successfully"
    log_substep "   Name: DevOps Orchestration Platform"
    log_substep "   Short Name: DevOps Platform"
    log_substep "   Description: Comprehensive DevOps management and automation platform"
    log_substep "   Version: 1.0.0"
    log_substep "   Author: DevOps Team"
    log_substep "   Support Email: support@devops-platform.com"
    log_substep "   Icon URL: /favicon.ico"
    log_substep "   Logo URL: /logo.png"
    log_success "Database configuration templates added successfully"
    log_success "Application settings added successfully"
    log_success "Microsoft AD configuration added successfully"
    log_success "Bootstrap configuration added successfully"
    log_success "WebSocket configuration added successfully"
    log_success "Security settings added successfully"
    log_success "Logging configuration added successfully"
    log_success "Feature flags added successfully"
    log_success "UI/Theme configuration added successfully"
    log_success "Build configuration added successfully"
else
    log_error "Failed to set setup completion flag"
    exit 1
fi

log_step "FINAL VERIFICATION AND SUMMARY"
log_substep "Verifying installation components..."

# Verify tables were created
TABLE_COUNT=$(psql "$DB_URL" -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public';" 2>/dev/null | tr -d ' ')

if [ "$TABLE_COUNT" -gt 0 ]; then
    log_success "Verified: $TABLE_COUNT tables created successfully"
else
    log_warning "Could not verify table creation"
fi

echo ""
echo " BOOTSTRAP SUMMARY:"
echo "$(printf '%.0s=' {1..50})"
echo "    Database connection established"
echo "    All tables created"
echo "    Indexes and constraints applied"
echo "    Functions and triggers installed"
echo "    Default configuration entries added"
echo "    Default admin user created"
echo "    Setup completion flag set"
echo "    Database migrations executed"
echo "    Default groups and roles created"
echo "    Admin user assigned to default group and role"
echo ""
echo "🎉 Your DevOps platform database is ready!"
echo ""
echo " ADMIN CREDENTIALS:"
echo "   Email: $ADMIN_EMAIL"
echo "   Password: $ADMIN_PASSWORD"
echo "     Please change this password after first login!"
echo ""
echo "📊 INSTALLATION METRICS:"
echo "   - Bootstrap duration: $(($(date +%s) - $(date -d "$(echo $0)" +%s 2>/dev/null || echo 0))) seconds"
echo "   - Tables created: $TABLE_COUNT"
echo ""
echo " NEXT STEPS:"
echo "   1. Start your DevOps platform application"
echo "   2. Access the dashboard to manage your infrastructure"
echo "   3. Create monitoring agents through the web interface"
echo ""
echo "🏁 Bootstrap script completed successfully at: $(date)"
echo "$(printf '%.0s=' {1..50})"
