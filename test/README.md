# DevOps Platform Testing and Bootstrap

This directory contains testing utilities and manual bootstrap scripts for the DevOps platform.

## Bootstrap Script

### `bootstrap.sh`

A manual database bootstrap script that initializes the database schema outside of the web application.

#### Prerequisites

- PostgreSQL client tools (`psql`) installed
- Environment variables configured in `.env` and/or `.env.local` files
- Database server running and accessible

#### Usage

1. **Make the script executable:**
   \`\`\`bash
   chmod +x test/bootstrap.sh
   \`\`\`

2. **Run the bootstrap script:**
   \`\`\`bash
   ./test/bootstrap.sh
   \`\`\`

#### Environment Variables

The script supports two methods for database connection:

**Option 1: Complete Database URL**
\`\`\`bash
DATABASE_URL=postgresql://username:password@host:port/database
\`\`\`

**Option 2: Individual PostgreSQL Variables**
\`\`\`bash
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_USER=your_username
POSTGRES_PASSWORD=your_password
POSTGRES_DATABASE=your_database
\`\`\`

Set these variables in `.env` or `.env.local` files in the project root.

#### What it does

1. **Environment Setup**: Loads variables from `.env` and `.env.local` files
2. **Validation**: Checks for required environment variables and constructs connection URL
3. **Connection Test**: Verifies database connectivity before proceeding
4. **Bootstrap**: Executes the `scripts/01-create-tables.sql` script
5. **Verification**: Confirms tables were created successfully

#### Example Output

\`\`\`
 DevOps Platform Database Bootstrap Script
==============================================
 Loading environment variables...
 Loading environment variables from .env
 Loading environment variables from .env.local
 Validating environment variables...
 Found individual PostgreSQL variables
🗄️  Using PostgreSQL connection
   Host: localhost
   Port: 5432
   Database: devops_platform
🔌 Testing database connection...
 Database connection successful
📊 Executing database bootstrap script...
   Script: /path/to/scripts/01-create-tables.sql
 Database bootstrap completed successfully!
 Verifying table creation...
 Verified: 15 tables created successfully
🏁 Bootstrap script completed!
\`\`\`

#### Troubleshooting

- **psql not found**: Install PostgreSQL client tools
- **Connection failed**: Check database URL and server status
- **Permission denied**: Run `chmod +x test/bootstrap.sh`
- **SQL errors**: Check the database logs and script syntax
- **Missing variables**: Ensure all required environment variables are set

## Testing Structure

This directory is part of the comprehensive testing infrastructure that includes:

- Manual bootstrap scripts
- Database testing utilities
- System verification tools
- Development helpers
