// app/api/auth/microsoft/oauth-url/route.ts
export const dynamic = "force-dynamic"

export async function GET() {
  try {
    console.log("[v0] Generating Microsoft OAuth URL")
    
    // Get environment variables
    const clientId = process.env.MICROSOFT_AD_CLIENT_ID
    const tenantId = process.env.MICROSOFT_AD_TENANT_ID
    const clientSecret = process.env.MICROSOFT_AD_CLIENT_SECRET
    const redirectUri = process.env.MICROSOFT_AD_REDIRECT_URI

    console.log("[v0] Environment check:", {
      hasClientId: !!clientId,
      hasTenantId: !!tenantId,
      hasClientSecret: !!clientSecret,
      hasRedirectUri: !!redirectUri,
      clientIdValue: clientId?.substring(0, 8) + "...",
      tenantIdValue: tenantId?.substring(0, 8) + "...",
      redirectUriValue: redirectUri,
    })

    // Check if we're in v0/development environment
    const isV0Environment =
      !clientId ||
      clientId === "your-client-id-here" ||
      !tenantId ||
      tenantId === "your-tenant-id-here" ||
      !clientSecret ||
      !redirectUri

    if (isV0Environment) {
      console.log("[v0] V0 environment detected - using fallback values")
      
      // For development/testing - use hardcoded localhost redirect
      const fallbackRedirectUri = "http://localhost:3000/api/auth/callback/microsoft"
      
      const params = new URLSearchParams({
        client_id: "your-client-id-here",
        response_type: "code",
        redirect_uri: fallbackRedirectUri,
        scope: "openid profile email User.Read",
        response_mode: "query",
        state: encodeURIComponent("/dashboard"), // Encode the redirect state
      })

      const oauthUrl = `https://login.microsoftonline.com/your-tenant-id-here/oauth2/v2.0/authorize?${params.toString()}`

      return Response.json({
        url: oauthUrl,
        message: "v0 environment - Microsoft AD not configured. Please set MICROSOFT_AD_CLIENT_ID, MICROSOFT_AD_TENANT_ID, MICROSOFT_AD_CLIENT_SECRET, and MICROSOFT_AD_REDIRECT_URI environment variables.",
        isV0: true,
      })
    }

    // Validate all required environment variables
    if (!clientId || !tenantId || !clientSecret || !redirectUri) {
      console.error("[v0] Missing Microsoft AD environment variables")
      return Response.json(
        { 
          error: "Microsoft AD authentication is not properly configured",
          missing: {
            clientId: !clientId,
            tenantId: !tenantId,
            clientSecret: !clientSecret,
            redirectUri: !redirectUri,
          }
        },
        { status: 400 }
      )
    }

    // Generate a proper state parameter for security and redirect handling
    const state = encodeURIComponent("/dashboard")

    // Construct Microsoft OAuth URL with correct parameters
    const params = new URLSearchParams({
      client_id: clientId,
      response_type: "code",
      redirect_uri: redirectUri,
      scope: "openid profile email User.Read",
      response_mode: "query",
      state: state,
      prompt: "select_account", // Force account selection for better UX
    })

    const oauthUrl = `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/authorize?${params.toString()}`

    console.log("[v0] Generated OAuth URL:", {
      url: oauthUrl,
      redirectUri,
      state,
    })

    return Response.json({ 
      url: oauthUrl,
      isV0: false,
    })
    
  } catch (error) {
    console.error("[v0] Error generating Microsoft OAuth URL:", error)
    return Response.json(
      { 
        error: "Failed to generate Microsoft OAuth URL",
        details: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    )
  }
}