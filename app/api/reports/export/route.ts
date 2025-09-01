import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    // Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { 
      format = 'pdf',
      dateRange,
      includeScreenshots = false,
      includeInsights = true,
      reportIds
    } = body

    // Validate format
    if (!['pdf', 'csv', 'json', 'html'].includes(format)) {
      return NextResponse.json(
        { error: 'Invalid export format' },
        { status: 400 }
      )
    }

    // Check subscription tier for export features
    const { data: userData } = await supabase
      .from('users')
      .select('subscription_tier')
      .eq('id', user.id)
      .single()

    if (userData?.subscription_tier === 'free' && format === 'pdf') {
      return NextResponse.json(
        { 
          error: 'PDF export is only available for Pro and Team plans',
          upgradeRequired: true
        },
        { status: 403 }
      )
    }

    // Fetch reports
    let query = supabase
      .from('daily_reports')
      .select('*')
      .eq('user_id', user.id)

    if (reportIds && reportIds.length > 0) {
      query = query.in('id', reportIds)
    } else if (dateRange) {
      query = query
        .gte('date', dateRange.start)
        .lte('date', dateRange.end)
    } else {
      // Default to last 7 days
      const sevenDaysAgo = new Date()
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
      query = query.gte('date', sevenDaysAgo.toISOString().split('T')[0])
    }

    query = query.order('date', { ascending: true })

    const { data: reports, error: fetchError } = await query

    if (fetchError) {
      console.error('Fetch error:', fetchError)
      return NextResponse.json(
        { error: 'Failed to fetch reports' },
        { status: 500 }
      )
    }

    if (!reports || reports.length === 0) {
      return NextResponse.json(
        { error: 'No reports found for export' },
        { status: 404 }
      )
    }

    // Fetch user details for the report header
    const { data: userProfile } = await supabase
      .from('users')
      .select('full_name, email')
      .eq('id', user.id)
      .single()

    // Generate export based on format
    let exportData: any
    let contentType: string
    let fileName: string

    switch (format) {
      case 'csv':
        exportData = generateCSV(reports)
        contentType = 'text/csv'
        fileName = `productivity-report-${Date.now()}.csv`
        break

      case 'json':
        exportData = JSON.stringify({
          user: {
            name: userProfile?.full_name,
            email: userProfile?.email
          },
          reports,
          summary: generateSummary(reports),
          exportDate: new Date().toISOString()
        }, null, 2)
        contentType = 'application/json'
        fileName = `productivity-report-${Date.now()}.json`
        break

      case 'html':
        exportData = generateHTML(reports, userProfile, includeInsights)
        contentType = 'text/html'
        fileName = `productivity-report-${Date.now()}.html`
        break

      case 'pdf':
        // For PDF, we'll return the HTML and let the client convert it
        // Or we could use a service like Puppeteer in an Edge Function
        exportData = generateHTML(reports, userProfile, includeInsights)
        contentType = 'text/html'
        fileName = `productivity-report-${Date.now()}.pdf`
        
        // Note: Actual PDF generation would require additional setup
        return NextResponse.json({
          success: true,
          format: 'pdf',
          htmlContent: exportData,
          fileName,
          message: 'Use the HTML content to generate PDF client-side'
        })

      default:
        throw new Error('Unsupported format')
    }

    // Return the file as a download
    return new NextResponse(exportData, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Cache-Control': 'no-cache'
      }
    })

  } catch (error) {
    console.error('Report export error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// Helper function to generate CSV
function generateCSV(reports: any[]): string {
  const headers = [
    'Date',
    'Productivity Score',
    'Productive Time (min)',
    'Sessions',
    'Top Activity',
    'Strengths',
    'Areas for Improvement'
  ]

  const rows = reports.map(report => [
    report.date,
    report.avg_productivity_score?.toFixed(1) || '0',
    report.total_productive_time || '0',
    report.total_sessions || '0',
    report.top_activities?.[0]?.name || 'N/A',
    (report.strengths || []).join('; '),
    (report.improvement_areas || []).join('; ')
  ])

  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
  ].join('\n')

  return csvContent
}

// Helper function to generate HTML
function generateHTML(reports: any[], userProfile: any, includeInsights: boolean): string {
  const summary = generateSummary(reports)
  
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Productivity Report - OnlyWorks</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { 
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      line-height: 1.6;
      color: #333;
      padding: 40px 20px;
      max-width: 900px;
      margin: 0 auto;
    }
    .header {
      border-bottom: 3px solid #6366f1;
      padding-bottom: 20px;
      margin-bottom: 30px;
    }
    .logo {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 20px;
    }
    h1 { color: #1f2937; margin-bottom: 10px; }
    h2 { color: #4b5563; margin: 30px 0 15px; }
    .summary {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 25px;
      border-radius: 10px;
      margin-bottom: 30px;
    }
    .summary-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 20px;
      margin-top: 20px;
    }
    .summary-item {
      text-align: center;
    }
    .summary-value {
      font-size: 28px;
      font-weight: bold;
    }
    .summary-label {
      font-size: 12px;
      opacity: 0.9;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 20px 0;
    }
    th, td {
      padding: 12px;
      text-align: left;
      border-bottom: 1px solid #e5e7eb;
    }
    th {
      background: #f9fafb;
      font-weight: 600;
      color: #6b7280;
    }
    .score {
      font-weight: bold;
      padding: 4px 8px;
      border-radius: 4px;
      display: inline-block;
    }
    .score-excellent { background: #10b981; color: white; }
    .score-good { background: #3b82f6; color: white; }
    .score-average { background: #f59e0b; color: white; }
    .score-poor { background: #ef4444; color: white; }
    .insights {
      background: #f3f4f6;
      padding: 20px;
      border-radius: 8px;
      margin: 20px 0;
    }
    .footer {
      margin-top: 50px;
      padding-top: 20px;
      border-top: 1px solid #e5e7eb;
      text-align: center;
      color: #6b7280;
      font-size: 14px;
    }
    @media print {
      body { padding: 20px; }
      .summary { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="logo">
      <span style="font-size: 32px;">🌲</span>
      <span style="font-size: 24px; font-weight: bold;">OnlyWorks</span>
    </div>
    <h1>Productivity Report</h1>
    <p><strong>${userProfile?.full_name || 'User'}</strong> • ${userProfile?.email}</p>
    <p>Generated on ${new Date().toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    })}</p>
  </div>

  <div class="summary">
    <h2 style="color: white; margin-top: 0;">Summary Overview</h2>
    <div class="summary-grid">
      <div class="summary-item">
        <div class="summary-value">${summary.avgProductivity.toFixed(0)}%</div>
        <div class="summary-label">Avg Productivity</div>
      </div>
      <div class="summary-item">
        <div class="summary-value">${summary.totalHours.toFixed(1)}h</div>
        <div class="summary-label">Total Time</div>
      </div>
      <div class="summary-item">
        <div class="summary-value">${summary.totalSessions}</div>
        <div class="summary-label">Sessions</div>
      </div>
      <div class="summary-item">
        <div class="summary-value">${summary.trend}</div>
        <div class="summary-label">Trend</div>
      </div>
    </div>
  </div>

  <h2>Daily Breakdown</h2>
  <table>
    <thead>
      <tr>
        <th>Date</th>
        <th>Productivity</th>
        <th>Time</th>
        <th>Sessions</th>
        <th>Top Activity</th>
      </tr>
    </thead>
    <tbody>
      ${reports.map(report => `
        <tr>
          <td>${new Date(report.date).toLocaleDateString()}</td>
          <td>
            <span class="score ${getScoreClass(report.avg_productivity_score || 0)}">
              ${report.avg_productivity_score?.toFixed(0) || 0}%
            </span>
          </td>
          <td>${(report.total_productive_time / 60).toFixed(1)}h</td>
          <td>${report.total_sessions}</td>
          <td>${report.top_activities?.[0]?.name || 'N/A'}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>

  ${includeInsights ? `
    <div class="insights">
      <h2 style="margin-top: 0;">Key Insights</h2>
      ${reports[0]?.ai_insights ? `
        <ul>
          ${reports[0].ai_insights.map((insight: string) => `<li>${insight}</li>`).join('')}
        </ul>
      ` : '<p>No insights available</p>'}
    </div>
  ` : ''}

  <div class="footer">
    <p>© ${new Date().getFullYear()} OnlyWorks - AI-Powered Productivity Tracking</p>
    <p>This report is confidential and intended solely for ${userProfile?.full_name || 'the recipient'}</p>
  </div>
</body>
</html>
  `
}

// Helper function to generate summary
function generateSummary(reports: any[]) {
  const totalProductiveTime = reports.reduce((sum, r) => sum + (r.total_productive_time || 0), 0)
  const totalSessions = reports.reduce((sum, r) => sum + r.total_sessions, 0)
  const avgProductivity = reports.length > 0
    ? reports.reduce((sum, r) => sum + (r.avg_productivity_score || 0), 0) / reports.length
    : 0

  // Calculate trend
  let trend = 'Stable'
  if (reports.length >= 3) {
    const firstHalf = reports.slice(0, Math.floor(reports.length / 2))
    const secondHalf = reports.slice(Math.floor(reports.length / 2))
    
    const firstAvg = firstHalf.reduce((sum, r) => sum + (r.avg_productivity_score || 0), 0) / firstHalf.length
    const secondAvg = secondHalf.reduce((sum, r) => sum + (r.avg_productivity_score || 0), 0) / secondHalf.length
    
    if (secondAvg > firstAvg + 5) trend = '📈 Improving'
    else if (secondAvg < firstAvg - 5) trend = '📉 Declining'
    else trend = '➡️ Stable'
  }

  return {
    totalHours: totalProductiveTime / 60,
    totalSessions,
    avgProductivity,
    trend,
    reportCount: reports.length
  }
}

// Helper function to get score class
function getScoreClass(score: number): string {
  if (score >= 80) return 'score-excellent'
  if (score >= 60) return 'score-good'
  if (score >= 40) return 'score-average'
  return 'score-poor'
}