import React, { useState, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  Edit, 
  Eye, 
  Trash2, 
  Clock, 
  User, 
  FileText, 
  AlertCircle, 
  MoreHorizontal,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Mail
} from 'lucide-react';

// Helper function to format relative time
const formatDistanceToNow = (date: Date) => {
  const now = new Date();
  const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
  
  if (diffInMinutes < 1) return 'just now';
  if (diffInMinutes < 60) return `${diffInMinutes}m`;
  
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours}h`;
  
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 30) return `${diffInDays}d`;
  
  const diffInMonths = Math.floor(diffInDays / 30);
  return `${diffInMonths}mo`;
};

interface Request {
  id: number;
  title: string;
  description?: string;
  status: string;
  priority: string;
  requested_by?: number;
  assigned_to?: number;
  requested_by_name?: string;
  requested_by_email?: string;
  assigned_to_name?: string;
  assigned_to_email?: string;
  created_at: string;
  updated_at: string;
}

interface RequestListProps {
  filters: {
    status: string;
    priority: string;
    search: string;
  };
  onStatusCountsChange?: (counts: any) => void;
}

// Define valid status and priority types
type ValidStatus = 'pending' | 'in_progress' | 'completed' | 'rejected';
type ValidPriority = 'low' | 'medium' | 'high' | 'critical';

// Color mappings with proper typing
const priorityColors: Record<ValidPriority, string> = {
  low: 'bg-green-100 text-green-800',
  medium: 'bg-yellow-100 text-yellow-800',
  high: 'bg-orange-100 text-orange-800',
  critical: 'bg-red-100 text-red-800'
};

const statusColors: Record<ValidStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  in_progress: 'bg-blue-100 text-blue-800',
  completed: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800'
};

// Type guard functions
const isValidStatus = (status: string): status is ValidStatus => {
  return ['pending', 'in_progress', 'completed', 'rejected'].includes(status);
};

const isValidPriority = (priority: string): priority is ValidPriority => {
  return ['low', 'medium', 'high', 'critical'].includes(priority);
};

// Helper functions - defined first so they can be used by other functions
const formatStatus = (status: string | null | undefined): string => {
  if (!status) return 'pending';
  return status.replace(/_/g, ' ').toLowerCase();
};

const formatPriority = (priority: string | null | undefined): string => {
  if (!priority) return 'medium';
  return priority.toLowerCase();
};

const getStatusIcon = (status: string) => {
  switch (status.toLowerCase()) {
    case 'completed':
      return <CheckCircle className="h-4 w-4" />;
    case 'rejected':
      return <XCircle className="h-4 w-4" />;
    case 'in_progress':
      return <AlertTriangle className="h-4 w-4" />;
    case 'pending':
    default:
      return <Clock className="h-4 w-4" />;
  }
};

const getStatusColor = (status: string): string => {
  const validStatus = formatStatus(status);
  if (isValidStatus(validStatus)) {
    return statusColors[validStatus];
  }
  return 'bg-gray-100 text-gray-800'; // fallback color
};

const getPriorityColor = (priority: string): string => {
  const validPriority = formatPriority(priority);
  if (isValidPriority(validPriority)) {
    return priorityColors[validPriority];
  }
  return 'bg-gray-100 text-gray-800'; // fallback color
};

export function RequestList({ filters, onStatusCountsChange }: RequestListProps) {
  const [requests, setRequests] = useState<Request[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Safe string formatting helpers
  const safeFormat = (value: string | null | undefined, fallback = 'Unknown'): string => {
    return value && typeof value === 'string' ? value : fallback;
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase();
  };

  const fetchRequests = async () => {
    setLoading(true);
    setError(null);
    
    try {
      console.log('Fetching requests from /api/requests...');
      const response = await fetch('/api/requests', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      console.log('API response:', data);
      
      if (data.success) {
        const requestsList = Array.isArray(data.requests) ? data.requests : [];
        setRequests(requestsList);

        // Calculate status counts
        const counts = {
          all: requestsList.length,
          pending: requestsList.filter((r: Request) => r.status?.toLowerCase() === 'pending').length,
          in_progress: requestsList.filter((r: Request) => r.status?.toLowerCase() === 'in_progress').length,
          completed: requestsList.filter((r: Request) => r.status?.toLowerCase() === 'completed').length,
          rejected: requestsList.filter((r: Request) => r.status?.toLowerCase() === 'rejected').length,
        };

        if (onStatusCountsChange) {
          onStatusCountsChange(counts);
        }
      } else {
        throw new Error(data.message || 'Failed to fetch requests');
      }
    } catch (err: any) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      setError(errorMessage);
      setRequests([]);
      
      // Set empty status counts on error
      if (onStatusCountsChange) {
        onStatusCountsChange({
          all: 0,
          pending: 0,
          in_progress: 0,
          completed: 0,
          rejected: 0
        });
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  // Filter requests based on current filters
  const getFilteredRequests = () => {
    return requests.filter((request) => {
      const matchesStatus = filters.status === 'all' || request.status?.toLowerCase() === filters.status;
      const matchesPriority = filters.priority === 'all' || request.priority?.toLowerCase() === filters.priority;
      const matchesSearch = !filters.search || 
        request.title?.toLowerCase().includes(filters.search.toLowerCase()) ||
        request.description?.toLowerCase().includes(filters.search.toLowerCase()) ||
        request.requested_by_name?.toLowerCase().includes(filters.search.toLowerCase()) ||
        request.assigned_to_name?.toLowerCase().includes(filters.search.toLowerCase());

      return matchesStatus && matchesPriority && matchesSearch;
    });
  };

  const filteredRequests = getFilteredRequests();

  const handleDeleteRequest = async (requestId: number, requestTitle: string) => {
    if (confirm(`Are you sure you want to delete request "${requestTitle}"? This action cannot be undone.`)) {
      try {
        const response = await fetch(`/api/requests/${requestId}`, {
          method: 'DELETE',
        });

        if (response.ok) {
          fetchRequests(); // Refresh the list
        } else {
          throw new Error('Failed to delete request');
        }
      } catch (error) {
        console.error('Error deleting request:', error);
        alert('Failed to delete request');
      }
    }
  };

  if (error) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Error Loading Requests</h3>
            <p className="text-red-600 mb-4">{error}</p>
            <Button onClick={fetchRequests} className="gap-2">
              <FileText className="h-4 w-4" />
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Requests ({filteredRequests.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="border rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Request</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Priority</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Requested By</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Assigned To</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>
                      <td colSpan={7} className="px-6 py-4">
                        <div className="h-4 bg-gray-200 rounded animate-pulse" />
                      </td>
                    </tr>
                  ))
                ) : filteredRequests.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                      {requests.length === 0 ? (
                        <div>
                          <FileText className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                          <p>No requests found. Create your first request to get started.</p>
                          <Button 
                            className="mt-2" 
                            size="sm"
                            onClick={() => window.location.href = '/requests/create'}
                          >
                            <FileText className="h-4 w-4 mr-2" />
                            Create First Request
                          </Button>
                        </div>
                      ) : (
                        <p>No requests match your current filters.</p>
                      )}
                    </td>
                  </tr>
                ) : (
                  filteredRequests.map((request) => {
                    const statusFormatted = formatStatus(request.status);
                    const priorityFormatted = formatPriority(request.priority);

                    return (
                      <tr key={request.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="font-medium text-sm">
                              {safeFormat(request.title)}
                            </div>
                            {request.description && (
                              <div className="text-xs text-gray-500 mt-1 line-clamp-2">
                                {request.description.length > 60
                                  ? `${request.description.substring(0, 60)}...`
                                  : request.description}
                              </div>
                            )}
                          </div>
                        </td>
                        
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Badge 
                            className={`${getStatusColor(statusFormatted)} text-xs flex items-center gap-1`}
                          >
                            {getStatusIcon(statusFormatted)}
                            {statusFormatted.replace('_', ' ').toUpperCase()}
                          </Badge>
                        </td>

                        <td className="px-6 py-4 whitespace-nowrap">
                          <Badge 
                            className={`${getPriorityColor(priorityFormatted)} text-xs`}
                            variant="outline"
                          >
                            {priorityFormatted.toUpperCase()}
                          </Badge>
                        </td>

                        <td className="px-6 py-4 whitespace-nowrap">
                          {request.requested_by_name ? (
                            <div className="flex items-center gap-2">
                              <Avatar className="h-6 w-6">
                                <AvatarImage src="/placeholder.svg" alt={request.requested_by_name} />
                                <AvatarFallback className="text-xs">
                                  {getInitials(request.requested_by_name)}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <div className="font-medium text-sm">{request.requested_by_name}</div>
                                <div className="text-xs text-gray-500 flex items-center gap-1">
                                  <Mail className="h-3 w-3" />
                                  {request.requested_by_email}
                                </div>
                              </div>
                            </div>
                          ) : (
                            <span className="text-gray-400 text-sm">Unknown</span>
                          )}
                        </td>

                        <td className="px-6 py-4 whitespace-nowrap">
                          {request.assigned_to_name ? (
                            <div className="flex items-center gap-2">
                              <Avatar className="h-6 w-6">
                                <AvatarImage src="/placeholder.svg" alt={request.assigned_to_name} />
                                <AvatarFallback className="text-xs">
                                  {getInitials(request.assigned_to_name)}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <div className="font-medium text-sm">{request.assigned_to_name}</div>
                                <div className="text-xs text-gray-500 flex items-center gap-1">
                                  <Mail className="h-3 w-3" />
                                  {request.assigned_to_email}
                                </div>
                              </div>
                            </div>
                          ) : (
                            <span className="text-gray-400 text-sm">Unassigned</span>
                          )}
                        </td>

                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            {formatDistanceToNow(new Date(request.created_at))}
                          </div>
                        </td>

                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => window.location.href = `/requests/${request.id}`}
                                className="flex items-center gap-2"
                              >
                                <Eye className="h-4 w-4" />
                                View
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => window.location.href = `/requests/${request.id}/edit`}
                                className="flex items-center gap-2"
                              >
                                <Edit className="h-4 w-4" />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => handleDeleteRequest(request.id, request.title)}
                                className="flex items-center gap-2 text-red-600 hover:text-red-700"
                              >
                                <Trash2 className="h-4 w-4" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}