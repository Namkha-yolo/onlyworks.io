// lib/analytics/export.ts

import { format, startOfDay, endOfDay, eachDayOfInterval, eachHourOfInterval } from 'date-fns';
import { Parser } from 'json2csv';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';

// ============================================================================
// Types
// ============================================================================

export interface ExportOptions {
  format: 'csv' | 'json' | 'xlsx' | 'pdf' | 'html';
  dateRange: {
    start: Date;
    end: Date;
  };
  includeCharts?: boolean;
  includeRawData?: boolean;
  groupBy?: 'hour' | 'day' | 'week' | 'month';
  filters?: ExportFilters;
  columns?: string[];
  customFields?: Record<string, any>;
  template?: string;
  compression?: boolean;
}

export interface ExportFilters {
  eventTypes?: string[];
  categories?: string[];
  users?: string[];
  sessions?: string[];
  minProductivity?: number;
  maxProductivity?: number;
  applications?: string[];
  websites?: string[];
}

export interface ExportData {
  metadata: ExportMetadata;
  summary: ExportSummary;
  data: any[];
  charts?: ChartData[];
}

export interface ExportMetadata {
  exportId: string;
  exportedAt: string;
  exportedBy: string;
  format: string;
  rowCount: number;
  fileSize?: number;
  filters: ExportFilters;
  version: string;
}

export interface ExportSummary {
  totalEvents: number;
  uniqueUsers: number;
  uniqueSessions: number;
  averageProductivity: number;
  totalDuration: number;
  topEvents: Array<{ type: string; count: number }>;
  topApplications: Array<{ name: string; duration: number }>;
  dateRange: {
    start: string;
    end: string;
  };
}

export interface ChartData {
  type: 'line' | 'bar' | 'pie' | 'area' | 'scatter';
  title: string;
  data: any;
  options?: any;
}

export interface ExportResult {
  success: boolean;
  filename: string;
  data?: Blob | string;
  url?: string;
  size: number;
  error?: string;
}

// ============================================================================
// Analytics Exporter Class
// ============================================================================

export class AnalyticsExporter {
  private data: any[] = [];
  private metadata: ExportMetadata | null = null;
  private summary: ExportSummary | null = null;

  /**
   * Export analytics data
   */
  async export(
    data: any[],
    options: ExportOptions
  ): Promise<ExportResult> {
    try {
      // Filter and prepare data
      this.data = this.filterData(data, options.filters);
      
      // Generate metadata and summary
      this.metadata = this.generateMetadata(options);
      this.summary = this.generateSummary(this.data, options);

      // Export based on format
      switch (options.format) {
        case 'csv':
          return await this.exportToCSV(options);
        case 'json':
          return await this.exportToJSON(options);
        case 'xlsx':
          return await this.exportToExcel(options);
        case 'pdf':
          return await this.exportToPDF(options);
        case 'html':
          return await this.exportToHTML(options);
        default:
          throw new Error(`Unsupported export format: ${options.format}`);
      }
    } catch (error) {
      console.error('Export error:', error);
      return {
        success: false,
        filename: '',
        size: 0,
        error: error instanceof Error ? error.message : 'Export failed',
      };
    }
  }

  /**
   * Export to CSV
   */
  private async exportToCSV(options: ExportOptions): Promise<ExportResult> {
    const filename = this.generateFilename('csv', options);
    
    // Prepare data for CSV
    const csvData = this.prepareDataForExport(this.data, options);
    
    // Define fields
    const fields = options.columns || this.getDefaultColumns(this.data);
    
    // Create CSV
    const json2csvParser = new Parser({ fields });
    const csv = json2csvParser.parse(csvData);
    
    // Add summary header if requested
    let finalCsv = csv;
    if (!options.includeRawData) {
      const summaryHeader = this.generateCSVSummary();
      finalCsv = summaryHeader + '\n\n' + csv;
    }
    
    // Create blob
    const blob = new Blob([finalCsv], { type: 'text/csv;charset=utf-8;' });
    
    return {
      success: true,
      filename,
      data: blob,
      url: URL.createObjectURL(blob),
      size: blob.size,
    };
  }

  /**
   * Export to JSON
   */
  private async exportToJSON(options: ExportOptions): Promise<ExportResult> {
    const filename = this.generateFilename('json', options);
    
    const exportData: ExportData = {
      metadata: this.metadata!,
      summary: this.summary!,
      data: options.includeRawData 
        ? this.data 
        : this.prepareDataForExport(this.data, options),
    };
    
    // Add charts if requested
    if (options.includeCharts) {
      exportData.charts = this.generateChartData(this.data, options);
    }
    
    // Create JSON string
    const json = JSON.stringify(exportData, null, 2);
    
    // Compress if requested
    let finalData: Blob;
    if (options.compression) {
      const compressed = await this.compressData(json);
      finalData = new Blob([compressed], { type: 'application/gzip' });
    } else {
      finalData = new Blob([json], { type: 'application/json' });
    }
    
    return {
      success: true,
      filename: options.compression ? `${filename}.gz` : filename,
      data: finalData,
      url: URL.createObjectURL(finalData),
      size: finalData.size,
    };
  }

  /**
   * Export to Excel
   */
  private async exportToExcel(options: ExportOptions): Promise<ExportResult> {
    const filename = this.generateFilename('xlsx', options);
    
    // Create workbook
    const wb = XLSX.utils.book_new();
    
    // Add summary sheet
    const summaryData = this.generateExcelSummary();
    const summarySheet = XLSX.utils.json_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, summarySheet, 'Summary');
    
    // Add data sheet
    const mainData = this.prepareDataForExport(this.data, options);
    const dataSheet = XLSX.utils.json_to_sheet(mainData);
    
    // Auto-size columns
    const maxWidth = 50;
    const cols = Object.keys(mainData[0] || {}).map(key => ({
      wch: Math.min(maxWidth, Math.max(key.length, ...mainData.map(row => 
        String(row[key] || '').length
      )))
    }));
    dataSheet['!cols'] = cols;
    
    XLSX.utils.book_append_sheet(wb, dataSheet, 'Data');
    
    // Add grouped data sheets
    if (options.groupBy) {
      const groupedData = this.groupData(this.data, options.groupBy);
      
      Object.entries(groupedData).forEach(([group, data]) => {
        const sheet = XLSX.utils.json_to_sheet(data as any);
        XLSX.utils.book_append_sheet(wb, sheet, group);
      });
    }
    
    // Add charts sheet if requested
    if (options.includeCharts) {
      const chartsData = this.generateChartData(this.data, options);
      const chartsSheet = XLSX.utils.json_to_sheet(
        chartsData.map(chart => ({
          Title: chart.title,
          Type: chart.type,
          DataPoints: JSON.stringify(chart.data),
        }))
      );
      XLSX.utils.book_append_sheet(wb, chartsSheet, 'Charts');
    }
    
    // Write workbook
    const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([excelBuffer], { 
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
    });
    
    return {
      success: true,
      filename,
      data: blob,
      url: URL.createObjectURL(blob),
      size: blob.size,
    };
  }

  /**
   * Export to PDF
   */
  private async exportToPDF(options: ExportOptions): Promise<ExportResult> {
    const filename = this.generateFilename('pdf', options);
    
    // Create PDF document
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4',
    });
    
    // Add header
    doc.setFontSize(20);
    doc.text('Analytics Report', 20, 20);
    
    // Add metadata
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 20, 30);
    doc.text(`Period: ${format(options.dateRange.start, 'yyyy-MM-dd')} to ${format(options.dateRange.end, 'yyyy-MM-dd')}`, 20, 35);
    
    // Add summary section
    doc.setFontSize(14);
    doc.text('Summary', 20, 45);
    
    doc.setFontSize(10);
    const summaryY = 50;
    const summaryLines = [
      `Total Events: ${this.summary?.totalEvents || 0}`,
      `Unique Users: ${this.summary?.uniqueUsers || 0}`,
      `Unique Sessions: ${this.summary?.uniqueSessions || 0}`,
      `Average Productivity: ${this.summary?.averageProductivity?.toFixed(1) || 0}%`,
      `Total Duration: ${this.formatDuration(this.summary?.totalDuration || 0)}`,
    ];
    
    summaryLines.forEach((line, index) => {
      doc.text(line, 20, summaryY + (index * 5));
    });
    
    // Add data table
    const tableData = this.prepareDataForExport(this.data, options);
    const columns = options.columns || this.getDefaultColumns(this.data);
    
    (doc as any).autoTable({
      head: [columns],
      body: tableData.map(row => columns.map(col => row[col])),
      startY: 80,
      styles: { fontSize: 8 },
      headStyles: { fillColor: [66, 139, 202] },
    });
    
    // Add charts if requested
    if (options.includeCharts) {
      doc.addPage();
      doc.setFontSize(14);
      doc.text('Analytics Charts', 20, 20);
      
      // Add chart placeholders (actual chart rendering would require additional libraries)
      const charts = this.generateChartData(this.data, options);
      let chartY = 30;
      
      charts.forEach((chart, index) => {
        doc.setFontSize(12);
        doc.text(chart.title, 20, chartY);
        doc.setFontSize(10);
        doc.text(`Type: ${chart.type}`, 20, chartY + 5);
        doc.text(`Data points: ${chart.data.length}`, 20, chartY + 10);
        chartY += 20;
        
        if (chartY > 250) {
          doc.addPage();
          chartY = 20;
        }
      });
    }
    
    // Save PDF
    const pdfBlob = doc.output('blob');
    
    return {
      success: true,
      filename,
      data: pdfBlob,
      url: URL.createObjectURL(pdfBlob),
      size: pdfBlob.size,
    };
  }

  /**
   * Export to HTML
   */
  private async exportToHTML(options: ExportOptions): Promise<ExportResult> {
    const filename = this.generateFilename('html', options);
    
    // Generate HTML
    const html = this.generateHTMLReport(options);
    
    // Create blob
    const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
    
    return {
      success: true,
      filename,
      data: blob,
      url: URL.createObjectURL(blob),
      size: blob.size,
    };
  }

  /**
   * Generate HTML report
   */
  private generateHTMLReport(options: ExportOptions): string {
    const tableData = this.prepareDataForExport(this.data, options);
    const columns = options.columns || this.getDefaultColumns(this.data);
    
    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Analytics Report</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      background: #f5f5f5;
      padding: 20px;
    }
    
    .container {
      max-width: 1200px;
      margin: 0 auto;
      background: white;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      overflow: hidden;
    }
    
    .header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 30px;
    }
    
    .header h1 {
      font-size: 2.5em;
      margin-bottom: 10px;
    }
    
    .header .meta {
      opacity: 0.9;
      font-size: 0.9em;
    }
    
    .summary {
      padding: 30px;
      background: #f8f9fa;
      border-bottom: 1px solid #dee2e6;
    }
    
    .summary h2 {
      margin-bottom: 20px;
      color: #495057;
    }
    
    .summary-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 20px;
    }
    
    .summary-card {
      background: white;
      padding: 15px;
      border-radius: 8px;
      box-shadow: 0 1px 3px rgba(0,0,0,0.1);
    }
    
    .summary-card .label {
      font-size: 0.85em;
      color: #6c757d;
      margin-bottom: 5px;
    }
    
    .summary-card .value {
      font-size: 1.5em;
      font-weight: bold;
      color: #212529;
    }
    
    .data-section {
      padding: 30px;
    }
    
    .data-section h2 {
      margin-bottom: 20px;
      color: #495057;
    }
    
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 20px;
    }
    
    th, td {
      text-align: left;
      padding: 12px;
      border-bottom: 1px solid #dee2e6;
    }
    
    th {
      background: #f8f9fa;
      font-weight: 600;
      color: #495057;
      position: sticky;
      top: 0;
    }
    
    tr:hover {
      background: #f8f9fa;
    }
    
    .chart-container {
      padding: 30px;
      border-top: 1px solid #dee2e6;
    }
    
    .chart-container h2 {
      margin-bottom: 20px;
      color: #495057;
    }
    
    .chart-placeholder {
      background: #f8f9fa;
      padding: 40px;
      text-align: center;
      border-radius: 8px;
      color: #6c757d;
    }
    
    .footer {
      padding: 20px 30px;
      background: #f8f9fa;
      text-align: center;
      color: #6c757d;
      font-size: 0.9em;
    }
    
    @media print {
      body {
        background: white;
        padding: 0;
      }
      
      .container {
        box-shadow: none;
      }
      
      .header {
        background: none;
        color: black;
      }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Analytics Report</h1>
      <div class="meta">
        <div>Generated: ${new Date().toLocaleString()}</div>
        <div>Period: ${format(options.dateRange.start, 'yyyy-MM-dd')} to ${format(options.dateRange.end, 'yyyy-MM-dd')}</div>
      </div>
    </div>
    
    <div class="summary">
      <h2>Summary</h2>
      <div class="summary-grid">
        <div class="summary-card">
          <div class="label">Total Events</div>
          <div class="value">${this.summary?.totalEvents.toLocaleString() || 0}</div>
        </div>
        <div class="summary-card">
          <div class="label">Unique Users</div>
          <div class="value">${this.summary?.uniqueUsers.toLocaleString() || 0}</div>
        </div>
        <div class="summary-card">
          <div class="label">Unique Sessions</div>
          <div class="value">${this.summary?.uniqueSessions.toLocaleString() || 0}</div>
        </div>
        <div class="summary-card">
          <div class="label">Avg. Productivity</div>
          <div class="value">${this.summary?.averageProductivity?.toFixed(1) || 0}%</div>
        </div>
        <div class="summary-card">
          <div class="label">Total Duration</div>
          <div class="value">${this.formatDuration(this.summary?.totalDuration || 0)}</div>
        </div>
      </div>
    </div>
    
    <div class="data-section">
      <h2>Data</h2>
      <table>
        <thead>
          <tr>
            ${columns.map(col => `<th>${col}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${tableData.slice(0, 100).map(row => `
            <tr>
              ${columns.map(col => `<td>${row[col] || ''}</td>`).join('')}
            </tr>
          `).join('')}
        </tbody>
      </table>
      ${tableData.length > 100 ? `<p style="margin-top: 20px; color: #6c757d;">Showing first 100 of ${tableData.length} rows</p>` : ''}
    </div>
    
    ${options.includeCharts ? `
    <div class="chart-container">
      <h2>Charts</h2>
      <div class="chart-placeholder">
        Charts would be rendered here with a charting library
      </div>
    </div>
    ` : ''}
    
    <div class="footer">
      <div>OnlyWorks Analytics Report</div>
      <div>© ${new Date().getFullYear()} All rights reserved</div>
    </div>
  </div>
</body>
</html>
    `;
    
    return html;
  }

  /**
   * Filter data based on options
   */
  private filterData(data: any[], filters?: ExportFilters): any[] {
    if (!filters) return data;
    
    let filtered = [...data];
    
    if (filters.eventTypes?.length) {
      filtered = filtered.filter(item => 
        filters.eventTypes!.includes(item.type)
      );
    }
    
    if (filters.categories?.length) {
      filtered = filtered.filter(item => 
        filters.categories!.includes(item.category)
      );
    }
    
    if (filters.users?.length) {
      filtered = filtered.filter(item => 
        filters.users!.includes(item.user_id)
      );
    }
    
    if (filters.minProductivity !== undefined) {
      filtered = filtered.filter(item => 
        item.productivity_score >= filters.minProductivity!
      );
    }
    
    if (filters.applications?.length) {
      filtered = filtered.filter(item => 
        filters.applications!.includes(item.application)
      );
    }
    
    return filtered;
  }

  /**
   * Prepare data for export
   */
  private prepareDataForExport(data: any[], options: ExportOptions): any[] {
    return data.map(item => {
      const prepared: any = {};
      
      // Select only specified columns
      if (options.columns) {
        options.columns.forEach(col => {
          prepared[col] = item[col];
        });
      } else {
        Object.assign(prepared, item);
      }
      
      // Format dates
      if (prepared.timestamp) {
        prepared.timestamp = format(new Date(prepared.timestamp), 'yyyy-MM-dd HH:mm:ss');
      }
      
      if (prepared.created_at) {
        prepared.created_at = format(new Date(prepared.created_at), 'yyyy-MM-dd HH:mm:ss');
      }
      
      // Format duration
      if (prepared.duration) {
        prepared.duration_formatted = this.formatDuration(prepared.duration);
      }
      
      // Add custom fields
      if (options.customFields) {
        Object.assign(prepared, options.customFields);
      }
      
      return prepared;
    });
  }

  /**
   * Group data by specified interval
   */
  private groupData(data: any[], groupBy: string): Record<string, any[]> {
    const grouped: Record<string, any[]> = {};
    
    data.forEach(item => {
      const date = new Date(item.timestamp || item.created_at);
      let key: string;
      
      switch (groupBy) {
        case 'hour':
          key = format(date, 'yyyy-MM-dd HH:00');
          break;
        case 'day':
          key = format(date, 'yyyy-MM-dd');
          break;
        case 'week':
          key = `Week ${format(date, 'w, yyyy')}`;
          break;
        case 'month':
          key = format(date, 'yyyy-MM');
          break;
        default:
          key = 'all';
      }
      
      if (!grouped[key]) {
        grouped[key] = [];
      }
      
      grouped[key].push(item);
    });
    
    return grouped;
  }

  /**
   * Generate metadata
   */
  private generateMetadata(options: ExportOptions): ExportMetadata {
    return {
      exportId: this.generateExportId(),
      exportedAt: new Date().toISOString(),
      exportedBy: 'user', // Would be actual user ID
      format: options.format,
      rowCount: this.data.length,
      filters: options.filters || {},
      version: '1.0.0',
    };
  }

  /**
   * Generate summary
   */
  private generateSummary(data: any[], options: ExportOptions): ExportSummary {
    const users = new Set(data.map(d => d.user_id).filter(Boolean));
    const sessions = new Set(data.map(d => d.session_id).filter(Boolean));
    
    const eventCounts = data.reduce((acc, item) => {
      acc[item.type] = (acc[item.type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    const appDurations = data.reduce((acc, item) => {
      if (item.application && item.duration) {
        acc[item.application] = (acc[item.application] || 0) + item.duration;
      }
      return acc;
    }, {} as Record<string, number>);
    
    const topEvents = Object.entries(eventCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([type, count]) => ({ type, count }));
    
    const topApplications = Object.entries(appDurations)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, duration]) => ({ name, duration }));
    
    const productivityScores = data
      .map(d => d.productivity_score)
      .filter(score => score !== undefined && score !== null);
    
    const averageProductivity = productivityScores.length > 0
      ? productivityScores.reduce((a, b) => a + b, 0) / productivityScores.length
      : 0;
    
    const totalDuration = data
      .map(d => d.duration || 0)
      .reduce((a, b) => a + b, 0);
    
    return {
      totalEvents: data.length,
      uniqueUsers: users.size,
      uniqueSessions: sessions.size,
      averageProductivity,
      totalDuration,
      topEvents,
      topApplications,
      dateRange: {
        start: format(options.dateRange.start, 'yyyy-MM-dd'),
        end: format(options.dateRange.end, 'yyyy-MM-dd'),
      },
    };
  }

  /**
   * Generate chart data
   */
  private generateChartData(data: any[], options: ExportOptions): ChartData[] {
    const charts: ChartData[] = [];
    
    // Productivity over time
    const productivityByDay = this.groupData(
      data.filter(d => d.productivity_score !== undefined),
      'day'
    );
    
    charts.push({
      type: 'line',
      title: 'Productivity Over Time',
      data: Object.entries(productivityByDay).map(([date, items]) => ({
        x: date,
        y: (items as any[]).reduce((sum, item) => sum + item.productivity_score, 0) / items.length,
      })),
    });
    
    // Event distribution
    const eventCounts = data.reduce((acc, item) => {
      acc[item.type] = (acc[item.type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    charts.push({
      type: 'pie',
      title: 'Event Distribution',
      data: Object.entries(eventCounts).map(([type, count]) => ({
        label: type,
        value: count,
      })),
    });
    
    // Activity timeline
    const activityByHour = this.groupData(data, 'hour');
    
    charts.push({
      type: 'bar',
      title: 'Activity Timeline',
      data: Object.entries(activityByHour).map(([hour, items]) => ({
        x: hour,
        y: items.length,
      })),
    });
    
    return charts;
  }

  /**
   * Generate CSV summary
   */
  private generateCSVSummary(): string {
    const lines = [
      '# Analytics Report Summary',
      `# Generated: ${new Date().toLocaleString()}`,
      `# Total Events: ${this.summary?.totalEvents || 0}`,
      `# Unique Users: ${this.summary?.uniqueUsers || 0}`,
      `# Unique Sessions: ${this.summary?.uniqueSessions || 0}`,
      `# Average Productivity: ${this.summary?.averageProductivity?.toFixed(1) || 0}%`,
      '#',
    ];
    
    return lines.join('\n');
  }

  /**
   * Generate Excel summary
   */
  private generateExcelSummary(): any[] {
    return [
      { Metric: 'Total Events', Value: this.summary?.totalEvents || 0 },
      { Metric: 'Unique Users', Value: this.summary?.uniqueUsers || 0 },
      { Metric: 'Unique Sessions', Value: this.summary?.uniqueSessions || 0 },
      { Metric: 'Average Productivity', Value: `${this.summary?.averageProductivity?.toFixed(1) || 0}%` },
      { Metric: 'Total Duration', Value: this.formatDuration(this.summary?.totalDuration || 0) },
      { Metric: 'Date Range', Value: `${this.summary?.dateRange.start} to ${this.summary?.dateRange.end}` },
    ];
  }

  /**
   * Get default columns
   */
  private getDefaultColumns(data: any[]): string[] {
    if (data.length === 0) return [];
    
    const sample = data[0];
    return Object.keys(sample).filter(key => 
      !key.startsWith('_') && 
      typeof sample[key] !== 'object'
    );
  }

  /**
   * Generate filename
   */
  private generateFilename(extension: string, options: ExportOptions): string {
    const dateStr = format(new Date(), 'yyyy-MM-dd_HH-mm-ss');
    const rangeStr = `${format(options.dateRange.start, 'yyyyMMdd')}-${format(options.dateRange.end, 'yyyyMMdd')}`;
    
    return `analytics_export_${rangeStr}_${dateStr}.${extension}`;
  }

  /**
   * Generate export ID
   */
  private generateExportId(): string {
    return `export-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Format duration
   */
  private formatDuration(milliseconds: number): string {
    const seconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    
    if (days > 0) {
      return `${days}d ${hours % 24}h`;
    } else if (hours > 0) {
      return `${hours}h ${minutes % 60}m`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`;
    } else {
      return `${seconds}s`;
    }
  }

  /**
   * Compress data
   */
  private async compressData(data: string): Promise<ArrayBuffer> {
    const encoder = new TextEncoder();
    const stream = new CompressionStream('gzip');
    const writer = stream.writable.getWriter();
    
    writer.write(encoder.encode(data));
    writer.close();
    
    const compressed = [];
    const reader = stream.readable.getReader();
    
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      compressed.push(value);
    }
    
    const totalLength = compressed.reduce((acc, arr) => acc + arr.length, 0);
    const result = new Uint8Array(totalLength);
    let offset = 0;
    
    for (const arr of compressed) {
      result.set(arr, offset);
      offset += arr.length;
    }
    
    return result.buffer;
  }
}

// ============================================================================
// Export Functions
// ============================================================================

/**
 * Quick export function
 */
export async function quickExport(
  data: any[],
  format: 'csv' | 'json' | 'xlsx' = 'csv',
  dateRange?: { start: Date; end: Date }
): Promise<ExportResult> {
  const exporter = new AnalyticsExporter();
  
  return exporter.export(data, {
    format,
    dateRange: dateRange || {
      start: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      end: new Date(),
    },
  });
}

/**
 * Export with template
 */
export async function exportWithTemplate(
  data: any[],
  template: string,
  options: Partial<ExportOptions> = {}
): Promise<ExportResult> {
  const exporter = new AnalyticsExporter();
  
  // Load template configuration
  const templateConfig = getExportTemplate(template);
  
  return exporter.export(data, {
    ...templateConfig,
    ...options,
    template,
  } as ExportOptions);
}

/**
 * Get export template
 */
function getExportTemplate(template: string): Partial<ExportOptions> {
  const templates: Record<string, Partial<ExportOptions>> = {
    daily_report: {
      format: 'pdf',
      includeCharts: true,
      groupBy: 'hour',
      columns: ['timestamp', 'type', 'application', 'productivity_score', 'duration'],
    },
    weekly_summary: {
      format: 'xlsx',
      includeCharts: true,
      groupBy: 'day',
      includeRawData: false,
    },
    detailed_export: {
      format: 'json',
      includeRawData: true,
      compression: true,
    },
  };
  
  return templates[template] || {};
}