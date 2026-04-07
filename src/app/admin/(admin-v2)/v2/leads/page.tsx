'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { useRouter } from 'next/navigation';
import {
  AppSidebar,
} from '@/components/dashboard-v2-sidebar';
import { SiteHeader } from '@/components/dashboard-v2-header';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Users,
  UserPlus,
  Building,
  Search,
  Plus,
  Filter,
  MoreVertical,
  Edit,
  Trash2,
  Phone,
  Mail,
  Calendar,
  CheckCircle2,
} from 'lucide-react';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { format } from 'date-fns';

interface Lead {
  id: string;
  type: 'b2c' | 'b2b';
  status: 'new' | 'contacted' | 'qualified' | 'converted' | 'lost';
  source: string | null;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  phone: string | null;
  nationality: string | null;
  desired_program: string | null;
  desired_intake: string | null;
  organization_name: string | null;
  contact_person: string | null;
  organization_email: string | null;
  organization_phone: string | null;
  website: string | null;
  country: string | null;
  organization_type: string | null;
  created_at: string;
}

const statusColors = {
  new: 'bg-blue-500',
  contacted: 'bg-yellow-500',
  qualified: 'bg-green-500',
  converted: 'bg-purple-500',
  lost: 'bg-red-500',
};

const statusBadgeVariants = {
  new: 'secondary',
  contacted: 'outline',
  qualified: 'default',
  converted: 'destructive',
  lost: 'outline',
} as const;

const sourceOptions = [
  'Website',
  'Social Media',
  'Referral',
  'Event',
  'Outreach',
  'Other',
];

export default function LeadsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [activeTab, setActiveTab] = useState<'all' | 'b2c' | 'b2b'>('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [newLeadType, setNewLeadType] = useState<'b2c' | 'b2b'>('b2c');
  const [isLoading, setIsLoading] = useState(false);
  const [b2cSource, setB2cSource] = useState<string>('');
  const [b2bSource, setB2bSource] = useState<string>('');
  const [b2bOrgType, setB2bOrgType] = useState<string>('');
  
  useEffect(() => {
    if (!authLoading && (!user || user.role !== 'admin')) {
      router.push('/admin/login');
    }
  }, [user, authLoading, router]);

  const fetchLeads = async () => {
    if (!user) return;
    
    setIsLoading(true);
    try {
      const token = localStorage.getItem('sica_auth_token');
      console.log('Fetching leads with token:', token ? 'exists' : 'not found');
      
      const params = new URLSearchParams();
      if (activeTab !== 'all') params.set('type', activeTab);
      if (statusFilter && statusFilter !== 'all') params.set('status', statusFilter);
      if (sourceFilter && sourceFilter !== 'all') params.set('source', sourceFilter);
      if (searchQuery) params.set('search', searchQuery);

      const url = `/api/admin/leads?${params.toString()}`;
      console.log('Fetching from URL:', url);
      
      const res = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      console.log('Response status:', res.status);
      
      if (!res.ok) {
        const errorText = await res.text();
        console.error('Error response:', errorText);
        throw new Error(`Failed to fetch leads: ${res.status} ${errorText}`);
      }
      
      const data = await res.json();
      console.log('Leads data received:', data);
      setLeads(data);
    } catch (error) {
      console.error('Error fetching leads:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user && user.role === 'admin') {
      fetchLeads();
    }
  }, [user, activeTab, statusFilter, sourceFilter, searchQuery]);

  const handleCreateLead = async (e: React.FormEvent<HTMLFormElement>) => {
    if (!user) return;
    
    console.log('=== handleCreateLead called');
    e.preventDefault();
    
    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData);
    
    console.log('Form data:', data);
    console.log('newLeadType:', newLeadType);
    console.log('b2cSource:', b2cSource);
    console.log('b2bSource:', b2bSource);
    console.log('b2bOrgType:', b2bOrgType);
    
    try {
      const token = localStorage.getItem('sica_auth_token');
      console.log('Token exists:', !!token);
      
      interface LeadPayload {
        type: string;
        source?: string;
        organization_type?: string;
        [key: string]: unknown;
      }

      const payload: LeadPayload = {
        type: newLeadType,
        ...data
      };
      
      // Add controlled Select values
      if (newLeadType === 'b2c' && b2cSource) {
        payload.source = b2cSource;
      }
      if (newLeadType === 'b2b') {
        if (b2bSource) payload.source = b2bSource;
        if (b2bOrgType) payload.organization_type = b2bOrgType;
      }
      
      console.log('Sending payload:', payload);
      
      const res = await fetch('/api/admin/leads', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      
      console.log('Response status:', res.status);
      
      if (!res.ok) {
        const errorText = await res.text();
        console.error('Server response:', errorText);
        throw new Error(`Failed to create lead: ${res.status} - ${errorText}`);
      }
      
      const result = await res.json();
      console.log('Lead created successfully:', result);
      
      setIsCreateDialogOpen(false);
      // Reset form states
      setB2cSource('');
      setB2bSource('');
      setB2bOrgType('');
      fetchLeads();
    } catch (error) {
      console.error('Error creating lead:', error);
      alert(`Failed to create lead: ${error}`);
    }
  };

  const handleUpdateStatus = async (leadId: string, newStatus: Lead['status']) => {
    if (!user) return;
    
    try {
      const token = localStorage.getItem('sica_auth_token');
      const res = await fetch(`/api/admin/leads/${leadId}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });
      
      if (!res.ok) throw new Error('Failed to update lead');
      
      fetchLeads();
    } catch (error) {
      console.error('Error updating lead status:', error);
    }
  };

  const handleDeleteLead = async (leadId: string) => {
    if (!user) return;
    if (!confirm('Are you sure you want to delete this lead?')) return;
    
    try {
      const token = localStorage.getItem('sica_auth_token');
      const res = await fetch(`/api/admin/leads/${leadId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (!res.ok) throw new Error('Failed to delete lead');
      
      fetchLeads();
    } catch (error) {
      console.error('Error deleting lead:', error);
    }
  };

  const stats = {
    total: leads.length,
    new: leads.filter(l => l.status === 'new').length,
    contacted: leads.filter(l => l.status === 'contacted').length,
    converted: leads.filter(l => l.status === 'converted').length,
  };

  const getLeadDisplayName = (lead: Lead) => {
    if (lead.type === 'b2c') {
      return `${lead.first_name || ''} ${lead.last_name || ''}`.trim() || 'Unnamed Lead';
    }
    return lead.organization_name || 'Unnamed Organization';
  };

  const getLeadContact = (lead: Lead) => {
    if (lead.type === 'b2c') {
      return lead.email;
    }
    return lead.organization_email;
  };

  const filteredLeads = leads.filter(lead => {
    if (activeTab !== 'all' && lead.type !== activeTab) return false;
    if (statusFilter && statusFilter !== 'all' && lead.status !== statusFilter) return false;
    if (sourceFilter && sourceFilter !== 'all' && lead.source !== sourceFilter) return false;
    if (searchQuery) {
      const searchLower = searchQuery.toLowerCase();
      const displayName = getLeadDisplayName(lead).toLowerCase();
      const contact = getLeadContact(lead)?.toLowerCase() || '';
      return displayName.includes(searchLower) || contact.includes(searchLower);
    }
    return true;
  });

  return (
    <TooltipProvider>
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <SiteHeader />
          <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h1 className="text-3xl font-bold tracking-tight">Leads</h1>
                  <p className="text-muted-foreground">
                    Manage your prospective students and partners
                  </p>
                </div>
                <Dialog open={isCreateDialogOpen} onOpenChange={(open) => {
                  setIsCreateDialogOpen(open);
                  if (!open) {
                    // Reset form states when closing
                    setB2cSource('');
                    setB2bSource('');
                    setB2bOrgType('');
                  }
                }}>
                  <DialogTrigger asChild>
                    <Button>
                      <Plus className="mr-2 h-4 w-4" />
                      New Lead
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[600px]">
                    <DialogHeader>
                      <DialogTitle>Create New Lead</DialogTitle>
                      <DialogDescription>
                        Add a new prospective student or partner.
                      </DialogDescription>
                    </DialogHeader>
                    <Tabs value={newLeadType} onValueChange={(v) => setNewLeadType(v as 'b2c' | 'b2b')}>
                      <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="b2c">Student (B2C)</TabsTrigger>
                        <TabsTrigger value="b2b">Partner (B2B)</TabsTrigger>
                      </TabsList>
                      <form onSubmit={handleCreateLead}>
                        <TabsContent value="b2c" className="space-y-4 mt-4">
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label>First Name</Label>
                              <Input name="first_name" required />
                            </div>
                            <div className="space-y-2">
                              <Label>Last Name</Label>
                              <Input name="last_name" required />
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label>Email</Label>
                              <Input name="email" type="email" required />
                            </div>
                            <div className="space-y-2">
                              <Label>Phone</Label>
                              <Input name="phone" />
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label>Nationality</Label>
                              <Input name="nationality" />
                            </div>
                            <div className="space-y-2">
                              <Label>Source</Label>
                              <Select value={b2cSource} onValueChange={setB2cSource}>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select source" />
                                </SelectTrigger>
                                <SelectContent>
                                  {sourceOptions.map(s => (
                                    <SelectItem key={s} value={s}>{s}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <Label>Desired Program</Label>
                            <Input name="desired_program" placeholder="e.g., Computer Science" />
                          </div>
                          <div className="space-y-2">
                            <Label>Desired Intake</Label>
                            <Input name="desired_intake" placeholder="e.g., September 2024" />
                          </div>
                        </TabsContent>
                        <TabsContent value="b2b" className="space-y-4 mt-4">
                          <div className="space-y-2">
                            <Label>Organization Name</Label>
                            <Input name="organization_name" required />
                          </div>
                          <div className="space-y-2">
                            <Label>Contact Person</Label>
                            <Input name="contact_person" required />
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label>Email</Label>
                              <Input name="organization_email" type="email" required />
                            </div>
                            <div className="space-y-2">
                              <Label>Phone</Label>
                              <Input name="organization_phone" />
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label>Website</Label>
                              <Input name="website" placeholder="https://..." />
                            </div>
                            <div className="space-y-2">
                              <Label>Country</Label>
                              <Input name="country" />
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label>Organization Type</Label>
                              <Select value={b2bOrgType} onValueChange={setB2bOrgType}>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select type" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="consultancy">Consultancy</SelectItem>
                                  <SelectItem value="school">School</SelectItem>
                                  <SelectItem value="university">University</SelectItem>
                                  <SelectItem value="other">Other</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-2">
                              <Label>Source</Label>
                              <Select value={b2bSource} onValueChange={setB2bSource}>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select source" />
                                </SelectTrigger>
                                <SelectContent>
                                  {sourceOptions.map(s => (
                                    <SelectItem key={s} value={s}>{s}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          </div>
                        </TabsContent>
                        <div className="flex justify-end gap-2 mt-6">
                          <Button type="button" variant="secondary" onClick={() => setIsCreateDialogOpen(false)}>
                            Cancel
                          </Button>
                          <Button type="submit">
                            Create Lead
                          </Button>
                        </div>
                      </form>
                    </Tabs>
                  </DialogContent>
                </Dialog>
              </div>

              {/* Stats Cards */}
              <div className="grid gap-4 md:grid-cols-4">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Leads</CardTitle>
                    <Users className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{stats.total}</div>
                    <p className="text-xs text-muted-foreground mt-1">All time</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">New</CardTitle>
                    <UserPlus className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-blue-600">{stats.new}</div>
                    <p className="text-xs text-muted-foreground mt-1">Awaiting contact</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Contacted</CardTitle>
                    <Building className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-yellow-600">{stats.contacted}</div>
                    <p className="text-xs text-muted-foreground mt-1">In progress</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Converted</CardTitle>
                    <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-green-600">{stats.converted}</div>
                    <p className="text-xs text-muted-foreground mt-1">Successful conversions</p>
                  </CardContent>
                </Card>
              </div>

              {/* Filters */}
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div className="flex items-center gap-2">
                      <Tabs 
                        value={activeTab} 
                        onValueChange={(v) => setActiveTab(v as 'all' | 'b2c' | 'b2b')}
                        className="w-full md:w-auto"
                      >
                        <TabsList>
                          <TabsTrigger value="all">All Leads</TabsTrigger>
                          <TabsTrigger value="b2c">Students</TabsTrigger>
                          <TabsTrigger value="b2b">Partners</TabsTrigger>
                        </TabsList>
                      </Tabs>
                    </div>
                    <div className="flex flex-1 items-center gap-2">
                      <div className="relative flex-1 md:max-w-sm">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                          placeholder="Search leads..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="pl-8"
                        />
                      </div>
                      <Select value={statusFilter} onValueChange={setStatusFilter}>
                        <SelectTrigger className="w-[140px]">
                          <SelectValue placeholder="Status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Status</SelectItem>
                          <SelectItem value="new">New</SelectItem>
                          <SelectItem value="contacted">Contacted</SelectItem>
                          <SelectItem value="qualified">Qualified</SelectItem>
                          <SelectItem value="converted">Converted</SelectItem>
                          <SelectItem value="lost">Lost</SelectItem>
                        </SelectContent>
                      </Select>
                      <Select value={sourceFilter} onValueChange={setSourceFilter}>
                        <SelectTrigger className="w-[140px]">
                          <SelectValue placeholder="Source" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Sources</SelectItem>
                          {sourceOptions.map(s => (
                            <SelectItem key={s} value={s}>{s}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <div className="flex items-center justify-center py-12">
                      <p className="text-muted-foreground">Loading leads...</p>
                    </div>
                  ) : filteredLeads.length === 0 ? (
                    <div className="text-center py-12">
                      <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-semibold mb-2">No leads found</h3>
                      <p className="text-muted-foreground mb-4">
                        {searchQuery || statusFilter !== 'all' || sourceFilter !== 'all' || activeTab !== 'all' 
                          ? 'Try adjusting your filters or search query'
                          : 'Get started by creating your first lead'}
                      </p>
                      {!searchQuery && statusFilter === 'all' && sourceFilter === 'all' && activeTab === 'all' && (
                        <Button onClick={() => setIsCreateDialogOpen(true)}>
                          <Plus className="mr-2 h-4 w-4" />
                          Create Lead
                        </Button>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredLeads.map((lead) => (
                        <div 
                          key={lead.id} 
                          className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 border rounded-lg hover:bg-accent/50 transition-colors"
                        >
                          <div className="flex items-start gap-4 mb-3 sm:mb-0">
                            <div className={`w-3 h-3 rounded-full mt-1.5 ${statusColors[lead.status as keyof typeof statusColors]}`} />
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2 mb-1">
                                <h4 className="font-semibold truncate">
                                  {getLeadDisplayName(lead)}
                                </h4>
                                <Badge variant={statusBadgeVariants[lead.status as keyof typeof statusBadgeVariants]}>
                                  {lead.status}
                                </Badge>
                                <Badge variant="outline" className="capitalize">
                                  {lead.type === 'b2c' ? 'Student' : 'Partner'}
                                </Badge>
                                {lead.source && (
                                  <Badge variant="outline" className="text-xs">
                                    {lead.source}
                                  </Badge>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                                {getLeadContact(lead) && (
                                  <span className="flex items-center gap-1">
                                    <Mail className="h-3 w-3" />
                                    {getLeadContact(lead)}
                                  </span>
                                )}
                                {(lead.phone || lead.organization_phone) && (
                                  <span className="flex items-center gap-1">
                                    <Phone className="h-3 w-3" />
                                    {lead.phone || lead.organization_phone}
                                  </span>
                                )}
                                <span className="flex items-center gap-1">
                                  <Calendar className="h-3 w-3" />
                                  {format(new Date(lead.created_at), 'MMM d, yyyy')}
                                </span>
                              </div>
                              {(lead.desired_program || lead.organization_type) && (
                                <div className="mt-2 text-xs text-muted-foreground">
                                  {lead.desired_program && <span>Program: {lead.desired_program}</span>}
                                  {lead.organization_type && <span>Type: {lead.organization_type}</span>}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 w-full sm:w-auto">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="secondary" size="sm" className="flex-1 sm:flex-none">
                                  Update Status
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => handleUpdateStatus(lead.id, 'new')}>
                                  Mark as New
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleUpdateStatus(lead.id, 'contacted')}>
                                  Mark as Contacted
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleUpdateStatus(lead.id, 'qualified')}>
                                  Mark as Qualified
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleUpdateStatus(lead.id, 'converted')}>
                                  Mark as Converted
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleUpdateStatus(lead.id, 'lost')}>
                                  Mark as Lost
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem>
                                  <Edit className="h-4 w-4 mr-2" />
                                  Edit
                                </DropdownMenuItem>
                                <DropdownMenuItem 
                                  onClick={() => handleDeleteLead(lead.id)}
                                  className="text-red-600 focus:text-red-600"
                                >
                                  <Trash2 className="h-4 w-4 mr-2" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}
