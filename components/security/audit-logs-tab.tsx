"use client"

import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Download, 
  Filter, 
  RefreshCw, 
  Search, 
  User,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Info,
  FileText,
  ChevronLeft,
  ChevronRight,
  Calendar
} from 'lucide-react';

interface AuditLog {
  id: string;
  action: string;
  resource: string;
  user_id: number | null;
  user_name?: string;
  user_email?: string;
  client_id?: string;
  details: Record<string, any>;
  ip_address?: string;
  user_agent?: string;
  location_country?: string;
  location_state?: string;
  location_city?: string;
  location_full?: string;
  severity: 'info' | 'warning' | 'critical' | 'error';
  log_type: 'security' | 'compliance' | 'application' | 'performance' | 'system';
  created_at: string;
}

interface AuditLogsResponse {
  success: boolean;
  logs: AuditLog[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// Time filter options
const timeFilters = [
  { value: 'all', label: 'All Time' },
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'Last 30 Days' },
  { value: 'current_month', label: 'Current Month' },
  { value: '3m', label: 'Last 3 Months' },
  { value: '6m', label: 'Last 6 Months' },
];

const resourceTypes = [
  { value: 'authentication', label: 'Authentication' },
  { value: 'job_management', label: 'Job Management' },
  { value: 'agent_management', label: 'Agent Management' },
  { value: 'user_management', label: 'User Management' },
  { value: 'system_settings', label: 'System Settings' },
  { value: 'client_management', label: 'Client Management' },
  { value: 'request_management', label: 'Request Management' },
  { value: 'notification_management', label: 'Notification Management' },
];

const logTypes = [
  { value: 'security', label: 'Security Monitoring' },
  { value: 'compliance', label: 'Compliance Monitoring' },
  { value: 'application', label: 'Application Monitoring' },
  { value: 'performance', label: 'Performance Monitoring' },
  { value: 'system', label: 'System Logging' },
];

const severityColors = {
  info: 'bg-blue-100 text-blue-800 border-blue-200',
  warning: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  critical: 'bg-red-100 text-red-800 border-red-200',
  error: 'bg-red-100 text-red-800 border-red-200'
};

const logTypeColors = {
  security: 'bg-red-50 text-red-700 border-red-200',
  compliance: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  application: 'bg-blue-50 text-blue-700 border-blue-200',
  performance: 'bg-green-50 text-green-700 border-green-200',
  system: 'bg-gray-50 text-gray-700 border-gray-200'
};

const actionIcons = {
  user_login: User,
  failed_login: AlertTriangle,
  user_logout: User,
  password_changed: User,
  permission_escalation: AlertTriangle,
  default: FileText
};

interface AuditLogsTabProps {
  onRegisterRefresh?: (refreshFn: () => Promise<void>) => void;
  isConnected?: boolean;
  forceRefresh?: boolean;
}

export function AuditLogsTab({ 
  onRegisterRefresh, 
  isConnected = true, 
  forceRefresh = false 
}: AuditLogsTabProps = {}) {
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [resourceFilter, setResourceFilter] = useState('all');
  const [logTypeFilter, setLogTypeFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [timeFilter, setTimeFilter] = useState('7d'); // Default to last 7 days
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalLogs, setTotalLogs] = useState(0);
  
  // Selection and export
  const [selectedLogs, setSelectedLogs] = useState<string[]>([]);
  const [exporting, setExporting] = useState(false);

  // Helper function to safely render details object
  const renderDetails = (details: Record<string, any>) => {
    if (!details || Object.keys(details).length === 0) {
      return <span className="text-gray-400 text-xs">No details</span>;
    }

    const entries = Object.entries(details).slice(0, 3); // Show first 3 entries
    return (
      <div className="text-xs text-gray-600 space-y-1">
        {entries.map(([key, value]) => (
          <div key={key} className="flex gap-2">
            <span className="font-medium">{key}:</span>
            <span className="text-gray-500">
              {typeof value === 'object' && value !== null 
                ? JSON.stringify(value) 
                : String(value)}
            </span>
          </div>
        ))}
        {Object.keys(details).length > 3 && (
          <span className="text-gray-400">... and {Object.keys(details).length - 3} more</span>
        )}
      </div>
    );
  };

  // Helper function to calculate date range based on filter
  const getDateRange = (filter: string) => {
    const now = new Date();
    let startDate: Date | null = null;
    let endDate: Date | null = null;

    switch (filter) {
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        endDate = now;
        break;
      case '30d':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        endDate = now;
        break;
      case 'current_month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        endDate = now;
        break;
      case '3m':
        startDate = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
        endDate = now;
        break;
      case '6m':
        startDate = new Date(now.getFullYear(), now.getMonth() - 6, now.getDate());
        endDate = now;
        break;
      default:
        return { startDate: null, endDate: null };
    }

    return { 
      startDate: startDate?.toISOString().split('T')[0], 
      endDate: endDate?.toISOString().split('T')[0] 
    };
  };

  const fetchAuditLogs = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      
      if (searchQuery) params.append('search', searchQuery);
      if (resourceFilter !== 'all') params.append('resource_type', resourceFilter);
      if (logTypeFilter !== 'all') params.append('log_type', logTypeFilter);
      if (severityFilter !== 'all') params.append('severity', severityFilter);
      
      // Add date range based on time filter
      const { startDate, endDate } = getDateRange(timeFilter);
      if (startDate) params.append('start_date', startDate);
      if (endDate) params.append('end_date', endDate);
      
      params.append('page', currentPage.toString());
      params.append('limit', '20');

      const response = await fetch(`/api/security/audit-logs?${params}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data: AuditLogsResponse = await response.json();
      
      if (data.success) {
        setAuditLogs(data.logs);
        setTotalPages(data.totalPages);
        setTotalLogs(data.total);
      } else {
        throw new Error('Failed to fetch audit logs');
      }
    } catch (err) {
      console.error('Error fetching audit logs:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch audit logs');
      setAuditLogs([]);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, resourceFilter, logTypeFilter, severityFilter, timeFilter, currentPage]);

  // Initial load and refresh setup
  useEffect(() => {
    fetchAuditLogs();
  }, [currentPage, timeFilter]);

  // Register refresh function with parent component (optional)
  useEffect(() => {
    if (onRegisterRefresh) {
      onRegisterRefresh(fetchAuditLogs);
    }
  }, [onRegisterRefresh, fetchAuditLogs]);

  // Handle force refresh from parent (optional)
  useEffect(() => {
    if (forceRefresh) {
      fetchAuditLogs();
    }
  }, [forceRefresh]);

  // Auto-refresh every 2 minutes when standalone (no parent refresh system)
  useEffect(() => {
    if (!onRegisterRefresh) {
      const interval = setInterval(() => {
        if (!loading) {
          fetchAuditLogs();
        }
      }, 120000); // 2 minutes

      return () => clearInterval(interval);
    }
  }, [onRegisterRefresh, loading, fetchAuditLogs]);

  const handleSearch = () => {
    setCurrentPage(1);
    fetchAuditLogs();
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setResourceFilter('all');
    setLogTypeFilter('all');
    setSeverityFilter('all');
    setTimeFilter('7d');
    setCurrentPage(1);
    fetchAuditLogs();
  };

  const handleTimeFilterChange = (value: string) => {
    setTimeFilter(value);
    setCurrentPage(1); // Reset to first page when filter changes
  };

  const toggleLogSelection = (logId: string) => {
    setSelectedLogs(prev => 
      prev.includes(logId) 
        ? prev.filter(id => id !== logId)
        : [...prev, logId]
    );
  };

  const toggleSelectAll = () => {
    if (selectedLogs.length === auditLogs.length) {
      setSelectedLogs([]);
    } else {
      setSelectedLogs(auditLogs.map(log => log.id));
    }
  };

  const exportToCSV = async () => {
    setExporting(true);
    try {
      const logsToExport = selectedLogs.length > 0 
        ? auditLogs.filter(log => selectedLogs.includes(log.id))
        : auditLogs;

      const csvContent = [
        // CSV Header
        'Timestamp,Action,Resource,User,Email,Severity,Log Type,IP Address,Details',
        // CSV Rows
        ...logsToExport.map(log => [
          log.created_at,
          log.action,
          log.resource,
          log.user_name || 'Unknown',
          log.user_email || '',
          log.severity,
          log.log_type,
          log.ip_address || '',
          JSON.stringify(log.details).replace(/"/g, '""') // Escape quotes for CSV
        ].join(','))
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `security-audit-logs-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Error exporting CSV:', err);
    } finally {
      setExporting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Security Audit Logs
        </CardTitle>
        <CardDescription>
          Monitor and review security events, authentication attempts, and system access logs
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Filters Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg">
          {/* Time Filter */}
          <div className="space-y-2">
            <Label>Time Range</Label>
            <Select value={timeFilter} onValueChange={handleTimeFilterChange}>
              <SelectTrigger>
                <Calendar className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {timeFilters.map(option => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Search */}
          <div className="space-y-2">
            <Label>Search</Label>
            <div className="flex gap-2">
              <Input
                placeholder="Search actions, users, resources..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              />
              <Button onClick={handleSearch} size="sm">
                <Search className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Resource Type Filter */}
          <div className="space-y-2">
            <Label>Resource Type</Label>
            <Select value={resourceFilter} onValueChange={setResourceFilter}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Resources</SelectItem>
                {resourceTypes.map(type => (
                  <SelectItem key={type.value} value={type.value}>
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Severity Filter */}
          <div className="space-y-2">
            <Label>Severity</Label>
            <Select value={severityFilter} onValueChange={setSeverityFilter}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Severities</SelectItem>
                <SelectItem value="info">Info</SelectItem>
                <SelectItem value="warning">Warning</SelectItem>
                <SelectItem value="error">Error</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button onClick={handleClearFilters} variant="outline" size="sm">
              <Filter className="h-4 w-4 mr-2" />
              Clear Filters
            </Button>
            <Button 
              onClick={() => fetchAuditLogs()} 
              variant="outline" 
              size="sm"
              disabled={!isConnected || loading}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              {loading ? 'Refreshing...' : 'Refresh'}
            </Button>
            {!isConnected && (
              <Badge variant="destructive" className="text-xs">
                Offline
              </Badge>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600">
              {totalLogs} total logs • {selectedLogs.length} selected
            </span>
            <Button 
              onClick={exportToCSV} 
              variant="outline" 
              size="sm"
              disabled={exporting}
            >
              <Download className="h-4 w-4 mr-2" />
              {exporting ? 'Exporting...' : 'Export CSV'}
            </Button>
          </div>
        </div>

        {/* Stable Table Structure */}
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">
                  <Checkbox 
                    checked={selectedLogs.length === auditLogs.length && auditLogs.length > 0}
                    onCheckedChange={toggleSelectAll}
                    disabled={loading}
                  />
                </TableHead>
                <TableHead>Event</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Resource</TableHead>
                <TableHead>Details</TableHead>
                <TableHead>IP Address</TableHead>
                <TableHead>Severity</TableHead>
                <TableHead>Timestamp</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {/* Error State - Show below header */}
              {error && (
                <TableRow>
                  <TableCell colSpan={8}>
                    <div className="p-4 bg-red-50 border border-red-200 rounded-lg m-2">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="h-5 w-5 text-red-600" />
                        <div>
                          <h4 className="font-medium text-red-800">Error Loading Audit Logs</h4>
                          <p className="text-red-700 text-sm">{error}</p>
                          <Button 
                            onClick={fetchAuditLogs} 
                            variant="outline" 
                            size="sm" 
                            className="mt-2"
                          >
                            <RefreshCw className="h-4 w-4 mr-2" />
                            Retry
                          </Button>
                        </div>
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              )}

              {/* Loading State */}
              {loading && !error && (
                <>
                  {[...Array(10)].map((_, i) => (
                    <TableRow key={`loading-${i}`}>
                      <TableCell>
                        <div className="animate-pulse">
                          <div className="h-4 w-4 bg-gray-200 rounded"></div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="animate-pulse space-y-2">
                          <div className="h-4 bg-gray-200 rounded w-24"></div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="animate-pulse space-y-2">
                          <div className="h-4 bg-gray-200 rounded w-20"></div>
                          <div className="h-3 bg-gray-200 rounded w-32"></div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="animate-pulse">
                          <div className="h-6 bg-gray-200 rounded w-16"></div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="animate-pulse space-y-1">
                          <div className="h-3 bg-gray-200 rounded w-20"></div>
                          <div className="h-3 bg-gray-200 rounded w-16"></div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="animate-pulse">
                          <div className="h-4 bg-gray-200 rounded w-24"></div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="animate-pulse">
                          <div className="h-6 bg-gray-200 rounded w-16"></div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="animate-pulse space-y-1">
                          <div className="h-3 bg-gray-200 rounded w-20"></div>
                          <div className="h-3 bg-gray-200 rounded w-16"></div>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </>
              )}

              {/* Data Rows */}
              {!loading && !error && auditLogs.map((log) => {
                const Icon = actionIcons[log.action as keyof typeof actionIcons] || actionIcons.default;
                
                return (
                  <TableRow key={log.id}>
                    <TableCell>
                      <Checkbox
                        checked={selectedLogs.includes(log.id)}
                        onCheckedChange={() => toggleLogSelection(log.id)}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4 text-gray-500" />
                        <span className="font-medium">
                          {log.action.replace(/_/g, ' ')}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="font-medium">{log.user_name || 'Unknown'}</div>
                        {log.user_email && (
                          <div className="text-sm text-gray-500">{log.user_email}</div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">
                        {log.resource}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-xs">
                      {renderDetails(log.details)}
                    </TableCell>
                    <TableCell>
                      <span className="text-sm font-mono">
                        {log.ip_address || 'N/A'}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge className={`text-xs ${severityColors[log.severity]}`} variant="secondary">
                        {log.severity.toUpperCase()}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {new Date(log.created_at).toLocaleDateString()}
                      </div>
                      <div className="text-xs text-gray-500">
                        {new Date(log.created_at).toLocaleTimeString()}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}

              {/* Empty State */}
              {!loading && !error && auditLogs.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8}>
                    <div className="text-center py-12">
                      <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No audit logs found</h3>
                      <p className="text-gray-500 mb-4">
                        {searchQuery || resourceFilter !== 'all' || severityFilter !== 'all' || timeFilter !== 'all'
                          ? "No logs match your current filters. Try adjusting your search criteria."
                          : "No security events have been recorded yet."}
                      </p>
                      {(searchQuery || resourceFilter !== 'all' || severityFilter !== 'all' || timeFilter !== 'all') && (
                        <Button onClick={handleClearFilters} variant="outline">
                          Clear All Filters
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination - Always Visible */}
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-600">
            {loading ? (
              <div className="animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-48"></div>
              </div>
            ) : (
              <>
                {totalPages > 0 ? (
                  <>Showing page {currentPage} of {totalPages} ({totalLogs} total logs)</>
                ) : (
                  <>0 logs found</>
                )}
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button 
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1 || loading}
              variant="outline"
              size="sm"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>
            <Button 
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages || loading || totalPages <= 1}
              variant="outline"
              size="sm"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}