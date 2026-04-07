'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import {
  IconArrowLeft,
  IconLoader2,
  IconUser,
  IconBook,
  IconFileText,
  IconCheck,
  IconDeviceFloppy,
  IconTrash,
  IconCloudUpload,
  IconCloudCheck,
  IconCircleCheck,
  IconCircleX,
  IconAlertCircle,
} from '@tabler/icons-react';
import { toast } from 'sonner';
import { useDraftSave } from '@/hooks/use-draft-save';
import { useFormCompletion } from '@/hooks/use-form-completion';
import { ProgressBar } from '@/components/ui/progress-bar';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

// Helper function to format time ago
function formatTimeAgo(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  
  if (diffSec < 60) return 'just now';
  if (diffMin < 60) return `${diffMin} minute${diffMin > 1 ? 's' : ''} ago`;
  
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} hour${diffHour > 1 ? 's' : ''} ago`;
  
  const diffDay = Math.floor(diffHour / 24);
  return `${diffDay} day${diffDay > 1 ? 's' : ''} ago`;
}

// Form sections configuration for completion tracking
const FORM_SECTIONS = [
  {
    name: 'Personal',
    fields: [
      { key: 'email', required: true },
      { key: 'full_name', required: true },
      { key: 'phone', required: false },
      { key: 'nationality', required: false },
      { key: 'date_of_birth', required: false },
      { key: 'gender', required: false },
      { key: 'passport_number', required: false },
      { key: 'passport_expiry_date', required: false },
      { key: 'current_address', required: false },
      { key: 'permanent_address', required: false },
      { key: 'emergency_contact_name', required: false },
      { key: 'emergency_contact_phone', required: false },
      { key: 'emergency_contact_relationship', required: false },
    ],
  },
  {
    name: 'Academic',
    fields: [
      { key: 'highest_education', required: false },
      { key: 'institution_name', required: false },
      { key: 'field_of_study', required: false },
      { key: 'graduation_date', required: false },
      { key: 'gpa', required: false },
      { key: 'hsk_level', required: false },
      { key: 'hsk_score', required: false },
      { key: 'ielts_score', required: false },
      { key: 'toefl_score', required: false },
    ],
  },
  {
    name: 'Additional',
    fields: [
      { key: 'personal_statement', required: false },
      { key: 'study_plan', required: false },
    ],
  },
];

export default function PartnerV2AddStudentPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState('personal');
  
  const initialFormData = {
    // Basic Info
    email: '',
    full_name: '',
    phone: '',
    // Personal
    nationality: '',
    date_of_birth: '',
    gender: '',
    passport_number: '',
    passport_expiry_date: '',
    current_address: '',
    permanent_address: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    emergency_contact_relationship: '',
    // Academic
    highest_education: '',
    institution_name: '',
    field_of_study: '',
    graduation_date: '',
    gpa: '',
    hsk_level: '',
    hsk_score: '',
    ielts_score: '',
    toefl_score: '',
    // Additional
    personal_statement: '',
    study_plan: '',
  };

  const {
    data: formData,
    updateField,
    saveDraft,
    clearDraft,
    hasDraft,
    lastSaved,
    isSaving,
  } = useDraftSave({
    key: 'partner-student-draft',
    initialData: initialFormData,
    debounceMs: 1000,
    onLoad: (data) => {
      toast.info('Draft loaded', {
        description: 'Your previous work has been restored',
      });
    },
  });

  // Calculate form completion
  const completion = useFormCompletion({
    data: formData,
    sections: FORM_SECTIONS,
  });

  // Get section completion by name
  const getSectionCompletion = (sectionName: string) => {
    return completion.sections.find(s => s.name === sectionName);
  };

  // Save draft before page unload
  useEffect(() => {
    const handleBeforeUnload = () => {
      saveDraft();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [saveDraft]);

  const handleInputChange = (field: string, value: string) => {
    updateField(field as any, value);
  };

  const handleSubmit = async (action: 'save' | 'save_apply' = 'save') => {
    if (!formData.email || !formData.full_name) {
      toast.error('Email and full name are required');
      return;
    }

    setIsSubmitting(true);
    try {
      const token = localStorage.getItem('sica_auth_token');
      if (!token) {
        toast.error('Please sign in first');
        router.push('/signin');
        return;
      }

      console.log('Sending request to create student...');
      const response = await fetch('/api/partner/students', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      console.log('Response status:', response.status);
      if (response.ok) {
        const data = await response.json();
        console.log('Student created successfully:', data);
        
        // Clear draft on successful submission
        clearDraft();
        
        toast.success('Student added successfully!', {
          description: `${formData.full_name} has been added to your student list.`,
        });
        
        if (action === 'save_apply') {
          router.push(`/partner-v2/applications/new?student=${data.student.id}`);
        } else {
          router.push(`/partner-v2/students`);
        }
      } else {
        let errorMsg = 'Failed to create student';
        try {
          const errData = await response.json();
          errorMsg = errData.error || `HTTP ${response.status}: ${response.statusText}`;
          console.error('Server error details:', errData);
        } catch (parseErr) {
          errorMsg = `HTTP ${response.status}: ${response.statusText}`;
        }
        console.error('Failed to create student:', errorMsg);
        toast.error(errorMsg);
      }
    } catch (error) {
      console.error('Error creating student:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to create student');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-6">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => router.back()}>
              <IconArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-semibold">Add New Student</h1>
              <p className="text-muted-foreground text-sm">Add a student record. They can claim their account later using their email.</p>
            </div>
          </div>
          
          {/* Draft Status & Actions */}
          <div className="flex items-center gap-2">
            {isSaving && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <IconCloudUpload className="h-4 w-4 animate-pulse" />
                <span>Saving...</span>
              </div>
            )}
            {!isSaving && hasDraft && lastSaved && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <IconCloudCheck className="h-4 w-4 text-green-500" />
                <span>Draft saved {formatTimeAgo(lastSaved)}</span>
              </div>
            )}
            
            {hasDraft && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-destructive">
                    <IconTrash className="h-4 w-4 mr-2" />
                    Clear Draft
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Clear Draft?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will delete all your unsaved changes. This action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={clearDraft} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                      Clear Draft
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        </div>

        {/* Progress Bar & Completion Stats */}
        <Card className="p-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {completion.canSubmit ? (
                  <IconCircleCheck className="h-5 w-5 text-green-500" />
                ) : (
                  <IconAlertCircle className="h-5 w-5 text-yellow-500" />
                )}
                <span className="font-medium">
                  {completion.canSubmit ? 'Ready to Submit' : 'Incomplete Form'}
                </span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <span className="text-muted-foreground">
                  <span className="font-medium text-foreground">{completion.completedFields}</span>/{completion.totalFields} fields filled
                </span>
                <Separator orientation="vertical" className="h-4" />
                <span className="text-muted-foreground">
                  <span className="font-medium text-foreground">{completion.requiredFieldsCompleted}</span>/{completion.totalRequiredFields} required
                </span>
              </div>
            </div>
            
            <ProgressBar percentage={completion.overallPercentage} size="lg" />
            
            {/* Section Completion Badges */}
            <div className="flex flex-wrap gap-2 pt-1">
              {completion.sections.map((section) => (
                <Badge
                  key={section.name}
                  variant={section.isComplete ? 'default' : section.hasRequiredMissing ? 'destructive' : 'secondary'}
                  className="gap-1.5"
                >
                  {section.isComplete ? (
                    <IconCheck className="h-3 w-3" />
                  ) : section.hasRequiredMissing ? (
                    <IconCircleX className="h-3 w-3" />
                  ) : (
                    <IconCircleCheck className="h-3 w-3 opacity-50" />
                  )}
                  {section.name}
                  <span className="ml-1 text-xs opacity-80">
                    {section.percentage}%
                  </span>
                </Badge>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Missing Required Fields Warning */}
      {!completion.canSubmit && completion.missingRequiredFields.length > 0 && (
        <div className="mb-4 p-3 bg-yellow-50 dark:bg-yellow-950/30 border border-yellow-200 dark:border-yellow-800 rounded-lg">
          <div className="flex items-start gap-2">
            <IconAlertCircle className="h-4 w-4 text-yellow-600 dark:text-yellow-400 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-yellow-900 dark:text-yellow-100 mb-1">
                Required fields missing
              </p>
              <p className="text-sm text-yellow-800 dark:text-yellow-200">
                Please fill in: <strong>{completion.missingRequiredFields.join(', ')}</strong>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Draft Loaded Banner */}
      {hasDraft && (
        <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg">
          <div className="flex items-center gap-2">
            <IconDeviceFloppy className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <p className="text-sm text-blue-900 dark:text-blue-100">
              <strong>Draft loaded:</strong> Your previous work has been restored. Continue editing or{' '}
              <button
                onClick={clearDraft}
                className="underline hover:no-underline font-medium"
              >
                start fresh
              </button>
              .
            </p>
          </div>
        </div>
      )}

      <Card>
        <CardContent className="p-6">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid grid-cols-3 mb-6">
              <TabsTrigger value="personal" className="flex items-center gap-2 relative">
                <IconUser className="h-4 w-4" />
                Personal
                {getSectionCompletion('Personal')?.isComplete && (
                  <IconCheck className="h-3 w-3 text-green-500 absolute -top-1 -right-1" />
                )}
              </TabsTrigger>
              <TabsTrigger value="academic" className="flex items-center gap-2 relative">
                <IconBook className="h-4 w-4" />
                Academic
                {getSectionCompletion('Academic')?.isComplete && (
                  <IconCheck className="h-3 w-3 text-green-500 absolute -top-1 -right-1" />
                )}
              </TabsTrigger>
              <TabsTrigger value="additional" className="flex items-center gap-2 relative">
                <IconFileText className="h-4 w-4" />
                Additional
                {getSectionCompletion('Additional')?.isComplete && (
                  <IconCheck className="h-3 w-3 text-green-500 absolute -top-1 -right-1" />
                )}
              </TabsTrigger>
            </TabsList>

            {/* Personal Tab */}
            <TabsContent value="personal" className="space-y-4">
              {/* Basic Information Section */}
              <div>
                <h3 className="text-lg font-semibold mb-4">Basic Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="email" className="flex items-center gap-1">
                      Email
                      <span className="text-destructive">*</span>
                      {!formData.email && (
                        <span className="text-xs text-muted-foreground ml-auto">(required)</span>
                      )}
                      {formData.email && (
                        <IconCheck className="h-3 w-3 text-green-500 ml-auto" />
                      )}
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="student@example.com"
                      value={formData.email}
                      onChange={(e) => handleInputChange('email', e.target.value)}
                      className={!formData.email ? 'border-orange-300 dark:border-orange-700' : 'border-green-300 dark:border-green-700'}
                    />
                    <p className="text-xs text-muted-foreground">
                      Student will use this email to claim their account later
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input
                      id="phone"
                      placeholder="+1234567890"
                      value={formData.phone}
                      onChange={(e) => handleInputChange('phone', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="full_name" className="flex items-center gap-1">
                      Full Name
                      <span className="text-destructive">*</span>
                      {!formData.full_name && (
                        <span className="text-xs text-muted-foreground ml-auto">(required)</span>
                      )}
                      {formData.full_name && (
                        <IconCheck className="h-3 w-3 text-green-500 ml-auto" />
                      )}
                    </Label>
                    <Input
                      id="full_name"
                      placeholder="Student's full name"
                      value={formData.full_name}
                      onChange={(e) => handleInputChange('full_name', e.target.value)}
                      className={!formData.full_name ? 'border-orange-300 dark:border-orange-700' : 'border-green-300 dark:border-green-700'}
                    />
                  </div>
                </div>
              </div>

              <Separator className="my-6" />

              {/* Personal Details Section */}
              <div>
                <h3 className="text-lg font-semibold mb-4">Personal Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="nationality">Nationality</Label>
                    <Input
                      id="nationality"
                      placeholder="Country of nationality"
                      value={formData.nationality}
                      onChange={(e) => handleInputChange('nationality', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="date_of_birth">Date of Birth</Label>
                    <Input
                      id="date_of_birth"
                      type="date"
                      value={formData.date_of_birth}
                      onChange={(e) => handleInputChange('date_of_birth', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="gender">Gender</Label>
                    <Select value={formData.gender} onValueChange={(val) => handleInputChange('gender', val)}>
                      <SelectTrigger id="gender">
                        <SelectValue placeholder="Select gender" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="passport_number">Passport Number</Label>
                    <Input
                      id="passport_number"
                      placeholder="Passport number"
                      value={formData.passport_number}
                      onChange={(e) => handleInputChange('passport_number', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="passport_expiry_date">Passport Expiry Date</Label>
                    <Input
                      id="passport_expiry_date"
                      type="date"
                      value={formData.passport_expiry_date}
                      onChange={(e) => handleInputChange('passport_expiry_date', e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <Separator className="my-6" />

              {/* Contact Information Section */}
              <div>
                <h3 className="text-lg font-semibold mb-4">Contact Information</h3>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="current_address">Current Address</Label>
                    <Textarea
                      id="current_address"
                      placeholder="Current residential address"
                      value={formData.current_address}
                      onChange={(e) => handleInputChange('current_address', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="permanent_address">Permanent Address</Label>
                    <Textarea
                      id="permanent_address"
                      placeholder="Permanent home address"
                      value={formData.permanent_address}
                      onChange={(e) => handleInputChange('permanent_address', e.target.value)}
                    />
                  </div>
                </div>

                <Separator className="my-6" />

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="emergency_contact_name">Emergency Contact Name</Label>
                    <Input
                      id="emergency_contact_name"
                      placeholder="Contact name"
                      value={formData.emergency_contact_name}
                      onChange={(e) => handleInputChange('emergency_contact_name', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="emergency_contact_phone">Emergency Contact Phone</Label>
                    <Input
                      id="emergency_contact_phone"
                      placeholder="Contact phone"
                      value={formData.emergency_contact_phone}
                      onChange={(e) => handleInputChange('emergency_contact_phone', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="emergency_contact_relationship">Relationship</Label>
                    <Input
                      id="emergency_contact_relationship"
                      placeholder="e.g. Parent, Guardian"
                      value={formData.emergency_contact_relationship}
                      onChange={(e) => handleInputChange('emergency_contact_relationship', e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* Academic Tab */}
            <TabsContent value="academic" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="highest_education">Highest Education</Label>
                  <Input
                    id="highest_education"
                    placeholder="e.g. Bachelor's Degree"
                    value={formData.highest_education}
                    onChange={(e) => handleInputChange('highest_education', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="institution_name">Institution Name</Label>
                  <Input
                    id="institution_name"
                    placeholder="Name of school/university"
                    value={formData.institution_name}
                    onChange={(e) => handleInputChange('institution_name', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="field_of_study">Field of Study</Label>
                  <Input
                    id="field_of_study"
                    placeholder="Major/Field of study"
                    value={formData.field_of_study}
                    onChange={(e) => handleInputChange('field_of_study', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="graduation_date">Graduation Date</Label>
                  <Input
                    id="graduation_date"
                    type="date"
                    value={formData.graduation_date}
                    onChange={(e) => handleInputChange('graduation_date', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gpa">GPA</Label>
                  <Input
                    id="gpa"
                    placeholder="e.g. 3.8"
                    value={formData.gpa}
                    onChange={(e) => handleInputChange('gpa', e.target.value)}
                  />
                </div>
              </div>

              <Separator className="my-6" />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="hsk_level">HSK Level (Chinese)</Label>
                  <Input
                    id="hsk_level"
                    type="number"
                    min="1"
                    max="6"
                    placeholder="1-6"
                    value={formData.hsk_level}
                    onChange={(e) => handleInputChange('hsk_level', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="hsk_score">HSK Score</Label>
                  <Input
                    id="hsk_score"
                    type="number"
                    placeholder="HSK score"
                    value={formData.hsk_score}
                    onChange={(e) => handleInputChange('hsk_score', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ielts_score">IELTS Score</Label>
                  <Input
                    id="ielts_score"
                    type="number"
                    step="0.5"
                    placeholder="e.g. 6.5"
                    value={formData.ielts_score}
                    onChange={(e) => handleInputChange('ielts_score', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="toefl_score">TOEFL Score</Label>
                  <Input
                    id="toefl_score"
                    type="number"
                    placeholder="e.g. 90"
                    value={formData.toefl_score}
                    onChange={(e) => handleInputChange('toefl_score', e.target.value)}
                  />
                </div>
              </div>
            </TabsContent>

            {/* Additional Tab */}
            <TabsContent value="additional" className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="personal_statement">Personal Statement</Label>
                <Textarea
                  id="personal_statement"
                  placeholder="Student's personal statement"
                  className="min-h-[120px]"
                  value={formData.personal_statement}
                  onChange={(e) => handleInputChange('personal_statement', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="study_plan">Study Plan in China</Label>
                <Textarea
                  id="study_plan"
                  placeholder="Student's study plan"
                  className="min-h-[120px]"
                  value={formData.study_plan}
                  onChange={(e) => handleInputChange('study_plan', e.target.value)}
                />
              </div>
            </TabsContent>
          </Tabs>

          {/* Form Actions */}
          <div className="mt-8 pt-6 border-t">
            {/* Draft Status Indicator */}
            {hasDraft && (
              <div className="flex items-center gap-2 mb-4 text-sm text-muted-foreground">
                <IconDeviceFloppy className="h-4 w-4" />
                <span>
                  Draft auto-saved {lastSaved ? formatTimeAgo(lastSaved) : 'recently'}
                </span>
              </div>
            )}
            
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-2 order-2 sm:order-1">
                <Button
                  variant="ghost"
                  onClick={() => router.back()}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button
                  variant="outline"
                  onClick={saveDraft}
                  disabled={isSubmitting || isSaving}
                  className="gap-2"
                >
                  <IconDeviceFloppy className="h-4 w-4" />
                  Save Draft
                </Button>
              </div>
              
              <div className="flex items-center gap-3 order-1 sm:order-2 w-full sm:w-auto">
                <Button
                  onClick={() => handleSubmit('save')}
                  disabled={isSubmitting}
                  className="gap-2 flex-1 sm:flex-initial"
                >
                  {isSubmitting ? (
                    <>
                      <IconLoader2 className="h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <IconCheck className="h-4 w-4" />
                      Save Student
                    </>
                  )}
                </Button>
                <Button
                  onClick={() => handleSubmit('save_apply')}
                  disabled={isSubmitting}
                  className="flex-1 sm:flex-initial"
                >
                  {isSubmitting ? 'Saving...' : 'Save & Create Application'}
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
