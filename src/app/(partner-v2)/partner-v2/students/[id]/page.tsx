'use client';

import { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/contexts/auth-context';
import { ApplicationStatusBadge } from '@/components/partner-v2/application-status-badge';
import { PartnerNotes } from '@/components/partner-v2/partner-notes';
import {
  IconArrowLeft,
  IconMail,
  IconPhone,
  IconMapPin,
  IconCalendar,
  IconSchool,
  IconFileText,
  IconCheck,
  IconClock,
  IconX,
  IconLoader2,
  IconUsers,
  IconBuilding,
  IconExternalLink,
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
  last_sign_in_at?: string;
  profile?: {
    passport_first_name?: string;
    passport_last_name?: string;
    passport_number?: string;
    date_of_birth?: string;
    gender?: string;
    city?: string;
    province?: string;
    address?: string;
    education_level?: string;
    gpa?: number;
    language_proficiency?: Record<string, unknown>;
  };
  applications: Application[];
  stats: {
    totalApplications: number;
    accepted: number;
    rejected: number;
    pending: number;
  };
}

interface Application {
  id: string;
  status: string;
  created_at: string;
  submitted_at: string | null;
  passport_first_name: string;
  passport_last_name: string;
  nationality: string;
  highest_degree?: string;
  gpa?: number;
  programs: {
    id: string;
    name_en: string;
    name_cn?: string;
    degree_type: string;
    discipline?: string;
    duration_months?: number;
    tuition_per_year?: number;
    tuition_currency?: string;
    universities: {
      id: string;
      name_en: string;
      name_cn?: string;
      city?: string;
      province?: string;
    };
  };
}

export default function StudentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const { user } = useAuth();
  const [student, setStudent] = useState<Student | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchStudent = async () => {
      setIsLoading(true);
      try {
        const token = localStorage.getItem('sica_auth_token');
        
        const response = await fetch(`/api/partner/students/${resolvedParams.id}`, {
          headers: { 'Authorization': `Bearer ${token}` },
        });

        if (response.ok) {
          const data = await response.json();
          setStudent(data.student);
        } else {
          toast.error('Student not found');
          router.push('/partner-v2/students');
        }
      } catch (error) {
        console.error('Error fetching student:', error);
        toast.error('Failed to load student');
      } finally {
        setIsLoading(false);
      }
    };

    if (user?.role === 'partner') {
      fetchStudent();
    }
  }, [user, resolvedParams.id, router]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <IconLoader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!student) {
    return (
      <div className="text-center py-12">
        <IconUsers className="h-12 w-12 mx-auto mb-4 opacity-50" />
        <p className="text-muted-foreground">Student not found</p>
      </div>
    );
  }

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
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon-sm" asChild>
            <Link href="/partner-v2/students">
              <IconArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <Avatar className="h-16 w-16">
            <AvatarImage src={student.avatar_url} alt={student.full_name} />
            <AvatarFallback className="bg-primary/10 text-primary text-xl font-medium">
              {getInitials(student.full_name)}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <h1 className="text-2xl font-semibold">{student.full_name}</h1>
            <div className="flex items-center gap-3 text-muted-foreground text-sm mt-1">
              <span>{student.email}</span>
              {student.nationality && (
                <>
                  <span>•</span>
                  <span>{student.nationality}</span>
                </>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" asChild>
              <a href={`mailto:${student.email}`}>
                <IconMail className="h-4 w-4 mr-2" />
                Contact
              </a>
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                  <IconFileText className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{student.stats.totalApplications}</p>
                  <p className="text-xs text-muted-foreground">Applications</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-green-500/10 flex items-center justify-center">
                  <IconCheck className="h-4 w-4 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{student.stats.accepted}</p>
                  <p className="text-xs text-muted-foreground">Accepted</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-amber-500/10 flex items-center justify-center">
                  <IconClock className="h-4 w-4 text-amber-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{student.stats.pending}</p>
                  <p className="text-xs text-muted-foreground">Pending</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-red-500/10 flex items-center justify-center">
                  <IconX className="h-4 w-4 text-red-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{student.stats.rejected}</p>
                  <p className="text-xs text-muted-foreground">Rejected</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Content */}
      <div className="px-4 lg:px-6 pb-6">
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="applications">Applications</TabsTrigger>
            <TabsTrigger value="notes">Notes</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              {/* Contact Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Contact Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-3">
                    <IconMail className="h-4 w-4 text-muted-foreground" />
                    <a href={`mailto:${student.email}`} className="text-primary hover:underline">
                      {student.email}
                    </a>
                  </div>
                  {student.phone && (
                    <div className="flex items-center gap-3">
                      <IconPhone className="h-4 w-4 text-muted-foreground" />
                      <span>{student.phone}</span>
                    </div>
                  )}
                  {student.profile?.address && (
                    <div className="flex items-start gap-3">
                      <IconMapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                      <span>{student.profile.address}</span>
                    </div>
                  )}
                  {(student.profile?.city || student.profile?.province) && (
                    <div className="flex items-start gap-3">
                      <IconMapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                      <span>
                        {[student.profile.city, student.profile.province].filter(Boolean).join(', ')}
                      </span>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Personal Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Personal Information</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    {student.profile?.passport_number && (
                      <div>
                        <p className="text-muted-foreground">Passport Number</p>
                        <p className="font-medium">{student.profile.passport_number}</p>
                      </div>
                    )}
                    {student.profile?.date_of_birth && (
                      <div>
                        <p className="text-muted-foreground">Date of Birth</p>
                        <p className="font-medium">
                          {new Date(student.profile.date_of_birth).toLocaleDateString()}
                        </p>
                      </div>
                    )}
                    {student.profile?.gender && (
                      <div>
                        <p className="text-muted-foreground">Gender</p>
                        <p className="font-medium capitalize">{student.profile.gender}</p>
                      </div>
                    )}
                    {student.nationality && (
                      <div>
                        <p className="text-muted-foreground">Nationality</p>
                        <p className="font-medium">{student.nationality}</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Education */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <IconSchool className="h-4 w-4" />
                    Education
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    {student.profile?.education_level && (
                      <div>
                        <p className="text-muted-foreground">Education Level</p>
                        <p className="font-medium">{student.profile.education_level}</p>
                      </div>
                    )}
                    {student.profile?.gpa && (
                      <div>
                        <p className="text-muted-foreground">GPA</p>
                        <p className="font-medium">{student.profile.gpa}</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Account Info */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <IconCalendar className="h-4 w-4" />
                    Account Information
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Registered</p>
                      <p className="font-medium">
                        {new Date(student.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    {student.last_sign_in_at && (
                      <div>
                        <p className="text-muted-foreground">Last Login</p>
                        <p className="font-medium">
                          {new Date(student.last_sign_in_at).toLocaleDateString()}
                        </p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Applications Tab */}
          <TabsContent value="applications">
            <Card>
              <CardHeader>
                <CardTitle>Applications</CardTitle>
                <CardDescription>
                  All applications submitted by this student
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                {student.applications.length === 0 ? (
                  <div className="py-8 text-center text-muted-foreground">
                    <IconFileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No applications found</p>
                  </div>
                ) : (
                  <div className="divide-y">
                    {student.applications.map((app) => (
                      <div
                        key={app.id}
                        className="flex items-center justify-between p-4 hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-center gap-4">
                          <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                            <IconBuilding className="h-5 w-5 text-primary" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium truncate">
                              {app.programs.universities.name_en}
                            </p>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <span className="truncate max-w-[150px]">{app.programs.name_en}</span>
                              <span>•</span>
                              <span>{app.programs.degree_type}</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <ApplicationStatusBadge status={app.status} />
                          <Button variant="ghost" size="icon-sm" asChild>
                            <Link href={`/partner-v2/applications/${app.id}`}>
                              <IconExternalLink className="h-4 w-4" />
                            </Link>
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Notes Tab */}
          <TabsContent value="notes">
            <PartnerNotes 
              studentId={student.id}
              currentUserId={user?.id}
            />
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}
