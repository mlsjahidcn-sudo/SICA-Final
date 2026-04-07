'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/auth-context';
import {
  IconSearch,
  IconUsers,
  IconFileText,
  IconCheck,
  IconClock,
  IconLoader2,
  IconPlus,
} from '@tabler/icons-react';
import { toast } from 'sonner';

interface Student {
  id: string;
  email: string;
  full_name: string;
  phone?: string;
  avatar_url?: string;
  nationality?: string;
  created_at: string;
  application_count: number;
  stats: {
    total: number;
    accepted: number;
    pending: number;
  };
}

interface StudentsResponse {
  students: Student[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export default function PartnerV2StudentsPage() {
  const { user } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  const fetchStudents = useCallback(async (pageNum: number = 1, append: boolean = false) => {
    if (!append) setIsLoading(true);
    try {
      const token = localStorage.getItem('sica_auth_token');
      if (!token) {
        toast.error('Please sign in first');
        return;
      }

      const params = new URLSearchParams();
      params.append('page', pageNum.toString());
      params.append('pageSize', '20');
      if (searchQuery) params.append('search', searchQuery);

      console.log('Fetching students with params:', params.toString());
      const response = await fetch(`/api/partner/students?${params.toString()}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      console.log('Students API response status:', response.status);
      if (response.ok) {
        const data: StudentsResponse = await response.json();
        console.log('Students data:', data);
        if (append) {
          setStudents(prev => [...prev, ...data.students]);
        } else {
          setStudents(data.students || []);
        }
        setTotal(data.total || 0);
        setPage(data.page || 1);
        setHasMore(data.hasMore || false);
      } else {
        let errorMsg = 'Failed to load students';
        try {
          const errData = await response.json();
          errorMsg = errData.error || `HTTP ${response.status}: ${response.statusText}`;
        } catch (parseErr) {
          errorMsg = `HTTP ${response.status}: ${response.statusText}`;
        }
        console.error('Failed to load students:', errorMsg);
        toast.error(errorMsg);
      }
    } catch (error) {
      console.error('Error fetching students:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to load students');
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery]);

  useEffect(() => {
    if (user?.role === 'partner') {
      setPage(1);
      fetchStudents(1, false);
    }
  }, [user]);

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      if (user?.role === 'partner') {
        setPage(1);
        fetchStudents(1, false);
      }
    }, 300);
    return () => clearTimeout(debounceTimer);
  }, [searchQuery]);

  const handleLoadMore = () => {
    if (hasMore && !isLoading) {
      fetchStudents(page + 1, true);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <>
      {/* Header */}
      <div className="flex flex-col gap-4 px-4 py-4 md:gap-6 md:py-6 lg:px-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold">Students</h1>
            <p className="text-muted-foreground text-sm">
              View and manage your students
              {total > 0 && <span className="ml-1">({total} total)</span>}
            </p>
          </div>
          <Button asChild>
            <Link href="/partner-v2/students/new">
              <IconPlus className="h-4 w-4 mr-2" />
              Add Student
            </Link>
          </Button>
        </div>
        
        {/* Search */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-sm">
            <IconSearch className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, email, or nationality..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>
      </div>

      {/* Students Grid */}
      <div className="px-4 lg:px-6 pb-6">
        {isLoading && students.length === 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Card key={i}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    <div className="h-12 w-12 rounded-full bg-muted animate-pulse" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-24 bg-muted animate-pulse rounded" />
                      <div className="h-3 w-32 bg-muted animate-pulse rounded" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : students.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <IconUsers className="h-12 w-12 mx-auto mb-4 opacity-50 text-muted-foreground" />
              <p className="text-lg font-medium text-muted-foreground">No students found</p>
              <p className="text-sm text-muted-foreground">
                {searchQuery ? 'Try adjusting your search' : 'Click "Add Student" to create your first student'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {students.map((student) => (
                <Link key={student.id} href={`/partner-v2/students/${student.id}`}>
                  <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-4">
                        <Avatar className="h-12 w-12">
                          <AvatarImage src={student.avatar_url} alt={student.full_name} />
                          <AvatarFallback className="bg-primary/10 text-primary font-medium">
                            {getInitials(student.full_name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold truncate">{student.full_name}</h3>
                          <p className="text-sm text-muted-foreground truncate">{student.email}</p>
                          {student.nationality && (
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {student.nationality}
                            </p>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-4 mt-4 pt-4 border-t">
                        <div className="flex items-center gap-1.5 text-sm">
                          <IconFileText className="h-4 w-4 text-muted-foreground" />
                          <span>{student.stats.total} Applications</span>
                        </div>
                        {student.stats.accepted > 0 && (
                          <div className="flex items-center gap-1.5 text-sm text-green-600">
                            <IconCheck className="h-4 w-4" />
                            <span>{student.stats.accepted} Accepted</span>
                          </div>
                        )}
                        {student.stats.pending > 0 && (
                          <div className="flex items-center gap-1.5 text-sm text-amber-600">
                            <IconClock className="h-4 w-4" />
                            <span>{student.stats.pending} Pending</span>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
            
            {/* Load More */}
            {hasMore && (
              <div className="mt-6 text-center">
                <Button
                  variant="outline"
                  onClick={handleLoadMore}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <IconLoader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : null}
                  Load More
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
