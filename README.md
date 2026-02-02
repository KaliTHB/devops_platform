# DevOps Orchestration Platform

A comprehensive DevOps management platform built with Next.js, featuring agent management, job scheduling, real-time monitoring, and administrative controls.


## Features

- **Authentication System**: Multi-type authentication (Admin, AD, Email/Password)
- **Agent Management**: Register, monitor, and manage DevOps agents with JAR file generation
- **Job Scheduling**: Create, schedule, and monitor automated jobs with cron expressions
- **Real-time Monitoring**: Live agent heartbeats, metrics collection, and system monitoring
- **Log Management**: Centralized logging with retention policies and data lifecycle management
- **Security & Audit**: Comprehensive audit trails with configurable retention periods
- **Request Management**: Workflow-based request approval system
- **Role-based Access Control**: Granular permissions for different user types

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- PostgreSQL database
- Java 8+ (for agent JAR files)

### Setup Initialization

1. **Clone the repository**
   \`\`\`bash
   git clone <repository-url>
   cd devops-platform
   \`\`\`

2. **Install dependencies**
   \`\`\`bash
   npm install
   \`\`\`

3. **Environment Configuration**
   
   Set up the following environment variables:
   \`\`\`bash
   # Database Configuration
   POSTGRES_HOST=localhost
   POSTGRES_USER=your_db_user
   POSTGRES_PASSWORD=your_db_password
   POSTGRES_DATABASE=devops_platform
   PORT=5432
   
   # Application Configuration
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   SESSION_SECRET=your-secure-session-secret
   \`\`\`

4. **Database Initialization**
   
   The system includes an automated bootstrap process:
   \`\`\`bash
   npm run dev
   \`\`\`
   
   Navigate to `http://localhost:3000/setup` and run the bootstrap process which will:
   - Create all required database tables
   - Set up partitioning and indexes
   - Initialize system configuration
   - Create the admin user account

5. **Access the Platform**
   
   After bootstrap completion, you'll be redirected to the login page.
   Default admin credentials will be provided during the setup process.

## Project Structure

\`\`\`
devops-platform/
├── app/                          # Next.js app directory
│   ├── agents/                   # Agent management pages
│   │   ├── create/              # Agent creation
│   │   └── [id]/                # Agent details and terminal
│   ├── jobs/                    # Job management pages
│   │   ├── create/              # Job creation
│   │   └── [id]/                # Job details and execution
│   ├── dashboard/               # Main dashboard
│   ├── login/                   # Authentication pages
│   ├── security/                # Security monitoring
│   ├── settings/                # System settings and configuration
│   ├── setup/                   # Initial system setup
│   └── api/                     # API routes
│       ├── auth/                # Authentication endpoints
│       ├── agents/              # Agent management APIs
│       ├── jobs/                # Job management APIs
│       ├── metrics/             # Agent heartbeat and metrics
│       ├── security/            # Security and audit APIs
│       └── settings/            # Configuration APIs
├── components/                   # Reusable React components
│   ├── agents/                  # Agent-specific components
│   ├── jobs/                    # Job-specific components
│   ├── admin/                   # Admin components
│   ├── dashboard/               # Dashboard components
│   └── ui/                      # Base UI components (shadcn/ui)
├── lib/                         # Utility libraries
│   ├── postgres.ts              # Database connection
│   ├── audit-logger.ts          # Audit logging utilities
│   └── config-reader.ts         # Configuration management
├── hooks/                       # Custom React hooks
├── scripts/                     # Database scripts
│   └── 01-create-tables.sql     # Database schema
├── bootstrap/                   # Bootstrap utilities
│   ├── bootstrap.sh             # System bootstrap script
│   └── README.md                # Bootstrap documentation
├── test/                        # Test utilities
├── configs/                     # Configuration files
│   └── features.txt             # Available agent features
└── docs/                        # Documentation
    ├── api-reference.md         # Complete API documentation
    ├── log-retention.md         # Data lifecycle management
    ├── agent-heartbeat.md       # Agent management guide
    ├── jobs-schedules.md        # Job scheduling guide
    ├── requests.md              # Request management
    └── settings-security.md     # Security configuration
\`\`\`

## Key Components

### Agent Management
- **JAR Generation**: Dynamic agent JAR creation with configurable features
- **Heartbeat Monitoring**: 15-minute interval health checks
- **Feature Control**: Enable/disable log scraping, metrics collection, Docker monitoring
- **System Metrics**: CPU, memory, disk, and network monitoring

### Data Management
- **Log Retention**: Configurable retention policies (7D, 15D, 1M, 3M)
- **Partitioned Tables**: Month-based partitioning for optimal performance
- **Audit Trails**: Comprehensive logging with 5 monitoring types:
  - Security Monitoring
  - Compliance Monitoring
  - Application Monitoring
  - Performance Monitoring
  - System Logging

### Security Features
- **Multi-Authentication**: Admin, Active Directory, Email/Password
- **Audit Logging**: Detailed security event tracking
- **Session Management**: Secure session handling with automatic expiration
- **Role-based Access**: Granular permission system

## Technologies Used

- **Frontend**: Next.js 14, React, TypeScript, Tailwind CSS
- **UI Components**: shadcn/ui with custom design system
- **Authentication**: Iron-session with multi-type authentication
- **Database**: PostgreSQL with partitioning and performance optimization
- **Agent Technology**: Java-based agents with dynamic configuration
- **Real-time**: Agent heartbeat system with configurable intervals

## Development

### Running in Development
\`\`\`bash
npm run dev
\`\`\`

### Building for Production
\`\`\`bash
npm run build
npm start
\`\`\`

### Database Management
- Tables are automatically created during bootstrap
- Retention policies are configurable via the settings interface
- Manual cleanup can be triggered through the admin panel

## Documentation

Comprehensive documentation is available in the `docs/` folder:
- **API Reference**: Complete API documentation with examples
- **Feature Guides**: Detailed guides for each major feature
- **Configuration**: Setup and configuration instructions
- **Troubleshooting**: Common issues and solutions

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.
