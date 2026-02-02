export const manualTestChecklist = {
  dashboard: {
    title: "Dashboard Page Testing",
    url: "/dashboard",
    tests: [
      " Stats cards display correct numbers from database",
      " Agent status grid shows real agent data with heartbeat info",
      " Recent jobs list displays actual job executions",
      " Activity feed shows recent system activities",
      " All components load without errors",
      " Loading states work properly",
      " Error boundaries catch and display errors gracefully",
    ],
  },
  agents: {
    title: "Agents Page Testing",
    url: "/agents",
    tests: [
      " Agent list displays all agents from database",
      " Agent status badges reflect actual status",
      " UUID display and copy functionality works",
      " Create agent form submits successfully",
      " Agent details page shows complete information",
      " Pagination works with large datasets",
      " Search and filtering functions properly",
    ],
  },
  jobs: {
    title: "Jobs Page Testing",
    url: "/jobs",
    tests: [
      " Job list shows all jobs with correct job_name",
      " Job status reflects actual execution state",
      " Create job form links to real agents",
      " Job execution history displays properly",
      " Schedule integration works correctly",
      " Notification channel assignment functions",
    ],
  },
  clients: {
    title: "Clients Page Testing",
    url: "/clients",
    tests: [
      " Client list displays with UUID and client_name",
      " Client details show associated agents",
      " Create/edit client forms work properly",
      " Client status updates reflect in database",
      " Agent assignment to clients functions correctly",
    ],
  },
  notifications: {
    title: "Notification Channels Testing",
    url: "/notification_channels",
    tests: [
      " Channel list displays all configured channels",
      " Channel type-specific configuration forms work",
      " Test notification functionality works",
      " Channel status toggles update database",
      " Integration with email settings functions",
    ],
  },
  settings: {
    title: "System Settings Testing",
    url: "/settings",
    tests: [
      " Email configuration saves to app_config table",
      " Password encryption/decryption works properly",
      " Database bootstrap functionality works",
      " System health monitoring displays correctly",
      " Configuration changes persist after restart",
    ],
  },
}

export function generateTestReport(results: any) {
  const report = {
    timestamp: new Date().toISOString(),
    summary: {
      totalTests: 0,
      passedTests: 0,
      failedTests: 0,
      successRate: "0%",
    },
    details: results,
    recommendations: [],
  }

  // Calculate summary statistics
  if (results.details) {
    const { apiTests, pageTests, dataTests } = results.details
    const allTests = [...(apiTests || []), ...(pageTests || []), ...(dataTests || [])]

    report.summary.totalTests = allTests.length
    report.summary.passedTests = allTests.filter((test) => test.success).length
    report.summary.failedTests = allTests.filter((test) => !test.success).length
    report.summary.successRate = `${Math.round((report.summary.passedTests / report.summary.totalTests) * 100)}%`
  }

  return report
}
