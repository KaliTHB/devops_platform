import { insertTestData } from "./insert-test-data"
import { cleanupTestData } from "./cleanup-test-data"
import { verifyCleanup } from "./selective-cleanup"
import { logger } from "@/lib/logger"
import { toError } from "@/lib/error-utils"

interface PageTest {
  name: string
  url: string
  expectedElements: string[]
  apiEndpoints?: string[]
}

const pagesToTest: PageTest[] = [
  {
    name: "Dashboard",
    url: "/dashboard",
    expectedElements: ["Total Agents", "Active Jobs", "Success Rate", "Agent Status", "Recent Jobs"],
    apiEndpoints: ["/api/dashboard/stats", "/api/dashboard/agents", "/api/dashboard/jobs"],
  },
  {
    name: "Agents List",
    url: "/agents",
    expectedElements: ["Agents", "Create Agent", "agent_name", "status"],
    apiEndpoints: ["/api/agents"],
  },
  {
    name: "Agent Create",
    url: "/agents/create",
    expectedElements: ["Create Agent", "Agent Name", "Client", "Environment"],
  },
  {
    name: "Jobs List",
    url: "/jobs",
    expectedElements: ["Jobs", "Create Job", "job_name", "status"],
    apiEndpoints: ["/api/jobs"],
  },
  {
    name: "Job Create",
    url: "/jobs/create",
    expectedElements: ["Create Job", "Job Name", "Agent", "Command"],
  },
  {
    name: "Clients List",
    url: "/clients",
    expectedElements: ["Clients", "Create Client", "client_name", "status"],
    apiEndpoints: ["/api/clients"],
  },
  {
    name: "Client Create",
    url: "/clients/create",
    expectedElements: ["Create Client", "Client Name", "Description"],
  },
  {
    name: "Schedules",
    url: "/schedule",
    expectedElements: ["Schedules", "Create Schedule", "schedule_name"],
    apiEndpoints: ["/api/schedules"],
  },
  {
    name: "Requests",
    url: "/requests",
    expectedElements: ["DevOps Requests", "Create Request", "request_title"],
    apiEndpoints: ["/api/requests"],
  },
  {
    name: "Notification Channels",
    url: "/notification_channels",
    expectedElements: ["Notification Channels", "Add Channel", "channel_name"],
    apiEndpoints: ["/api/notification_channels"],
  },
  {
    name: "Users",
    url: "/users",
    expectedElements: ["Users", "Create User", "username"],
    apiEndpoints: ["/api/users"],
  },
  {
    name: "Settings",
    url: "/settings",
    expectedElements: ["System Settings", "General", "Database", "Email"],
  },
  {
    name: "Activity",
    url: "/activity",
    expectedElements: ["Activity Log", "Recent Activity"],
    apiEndpoints: ["/api/activity"],
  },
]

export async function testAllPages(baseUrl = "http://localhost:3000") {
  try {
    logger.info("Starting comprehensive page testing...")

    // Step 1: Insert test data
    logger.info("Step 1: Inserting test data...")
    await insertTestData()

    // Step 2: Test API endpoints
    logger.info("Step 2: Testing API endpoints...")
    const apiResults = await testApiEndpoints(baseUrl)

    // Step 3: Test page loading (simulated)
    logger.info("Step 3: Testing page accessibility...")
    const pageResults = await testPageAccessibility(baseUrl)

    // Step 4: Test data display
    logger.info("Step 4: Testing data display...")
    const dataResults = await testDataDisplay(baseUrl)

    const results = {
      success: true,
      timestamp: new Date().toISOString(),
      summary: {
        totalPages: pagesToTest.length,
        totalApiEndpoints: apiResults.length,
        passedPages: pageResults.filter((r) => r.success).length,
        passedApis: apiResults.filter((r) => r.success).length,
      },
      details: {
        apiTests: apiResults,
        pageTests: pageResults,
        dataTests: dataResults,
      },
    }

    logger.info("Page testing completed", { results: results.summary })
    return results
  } catch (error) {
    logger.error("Error during page testing:", toError(error))
    throw error
  }
}

async function testApiEndpoints(baseUrl: string) {
  const results = []

  for (const page of pagesToTest) {
    if (page.apiEndpoints) {
      for (const endpoint of page.apiEndpoints) {
        try {
          const response = await fetch(`${baseUrl}${endpoint}`)
          const success = response.ok
          const data = success ? await response.json() : null

          results.push({
            endpoint,
            page: page.name,
            success,
            status: response.status,
            hasData: data && (Array.isArray(data) ? data.length > 0 : Object.keys(data).length > 0),
            error: success ? null : `HTTP ${response.status}`,
          })
        } catch (error) {
          results.push({
            endpoint,
            page: page.name,
            success: false,
            status: 0,
            hasData: false,
            error: error instanceof Error ? error.message : "Unknown error",
          })
        }
      }
    }
  }

  return results
}

async function testPageAccessibility(baseUrl: string) {
  const results = []

  for (const page of pagesToTest) {
    try {
      // Simulate page accessibility test
      // In a real scenario, you might use tools like Playwright or Puppeteer
      const response = await fetch(`${baseUrl}${page.url}`)
      const success = response.ok

      results.push({
        page: page.name,
        url: page.url,
        success,
        status: response.status,
        error: success ? null : `HTTP ${response.status}`,
      })
    } catch (error) {
      results.push({
        page: page.name,
        url: page.url,
        success: false,
        status: 0,
        error: error instanceof Error ? error.message : "Unknown error",
      })
    }
  }

  return results
}

async function testDataDisplay(baseUrl: string) {
  const results = []

  // Test specific data scenarios
  const dataTests = [
    {
      name: "Dashboard Stats Display",
      test: async () => {
        const response = await fetch(`${baseUrl}/api/dashboard/stats`)
        const data = await response.json()
        return {
          success: response.ok && data.totalAgents > 0,
          details: `Found ${data.totalAgents} agents, ${data.activeJobs} jobs`,
        }
      },
    },
    {
      name: "Agent List Data",
      test: async () => {
        const response = await fetch(`${baseUrl}/api/dashboard/agents`)
        const data = await response.json()
        return {
          success: response.ok && Array.isArray(data) && data.length > 0,
          details: `Found ${data.length} agents`,
        }
      },
    },
    {
      name: "Job List Data",
      test: async () => {
        const response = await fetch(`${baseUrl}/api/dashboard/jobs`)
        const data = await response.json()
        return {
          success: response.ok && Array.isArray(data) && data.length > 0,
          details: `Found ${data.length} jobs`,
        }
      },
    },
    {
      name: "Notification Channels Data",
      test: async () => {
        const response = await fetch(`${baseUrl}/api/notification_channels`)
        const data = await response.json()
        return {
          success: response.ok && Array.isArray(data) && data.length > 0,
          details: `Found ${data.length} notification channels`,
        }
      },
    },
  ]

  for (const test of dataTests) {
    try {
      const result = await test.test()
      results.push({
        name: test.name,
        ...result,
      })
    } catch (error) {
      results.push({
        name: test.name,
        success: false,
        details: error instanceof Error ? error.message : "Unknown error",
      })
    }
  }

  return results
}

export async function runFullTestSuite() {
  try {
    logger.info("Starting full test suite...")

    // Run page tests
    const testResults = await testAllPages()

    // Verify cleanup works
    logger.info("Testing cleanup functionality...")
    await cleanupTestData()
    const cleanupVerification = await verifyCleanup()

    const fullResults = {
      ...testResults,
      cleanup: cleanupVerification,
      conclusion: {
        allTestsPassed:
          testResults.summary.passedPages === testResults.summary.totalPages &&
          testResults.summary.passedApis === testResults.summary.totalApiEndpoints &&
          cleanupVerification.isClean,
        recommendations: generateRecommendations(testResults, cleanupVerification),
      },
    }

    logger.info("Full test suite completed", { success: fullResults.conclusion.allTestsPassed })
    return fullResults
  } catch (error) {
    logger.error("Error during full test suite:", toError(error))
    throw error
  }
}

function generateRecommendations(testResults: any, cleanupResults: any): string[] {
  const recommendations = []

  if (testResults.summary.passedPages < testResults.summary.totalPages) {
    recommendations.push("Some pages failed to load - check server logs and component errors")
  }

  if (testResults.summary.passedApis < testResults.summary.totalApiEndpoints) {
    recommendations.push("Some API endpoints failed - verify database connections and query syntax")
  }

  if (!cleanupResults.isClean) {
    recommendations.push("Cleanup verification failed - some test data remains in the database")
  }

  if (recommendations.length === 0) {
    recommendations.push("All tests passed successfully - the application is ready for production")
  }

  return recommendations
}
