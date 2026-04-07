'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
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
import { useFormValidation, getFieldValidationState } from '@/hooks/use-form-validation';
import { useAsyncEmailValidation } from '@/hooks/use-async-email-validation';
import { ProgressBar } from '@/components/ui/progress-bar';
import { ValidationMessage } from '@/components/ui/validation-message';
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

// Validation configuration
const VALIDATION_CONFIG = {
  email: [
    { type: 'required' as const, message: 'Email is required' },
    { type: 'email' as const, message: 'Please enter a valid email address' },
  ],
  full_name: [
    { type: 'required' as const, message: 'Full name is required' },
    { type: 'minLength' as const, value: 2, message: 'Name must be at least 2 characters' },
    { type: 'maxLength' as const, value: 100, message: 'Name must be less than 100 characters' },
  ],
  phone: [
    { type: 'phone' as const, message: 'Please enter a valid phone number' },
  ],
  passport_number: [
    { type: 'pattern' as const, value: /^[A-Z0-9]{6,12}$/i, message: 'Passport number should be 6-12 alphanumeric characters' },
  ],
  passport_expiry_date: [
    { 
      type: 'custom' as const, 
      value: (val: string) => {
        if (!val) return true;
        const date = new Date(val);
        if (isNaN(date.getTime())) return 'Invalid date format';
        if (date < new Date()) return 'Passport has expired';
        return true;
      },
      message: 'Please check the passport expiry date'
    }
  ],
  gpa: [
    { type: 'min' as const, value: 0, message: 'GPA cannot be negative' },
    { type: 'max' as const, value: 4, message: 'GPA cannot exceed 4.0' },
    { type: 'pattern' as const, value: /^[0-3](\.[0-9]{1,2})?$|^4\.?0{0,2}$/, message: 'GPA should be between 0.0 and 4.0' },
  ],
  hsk_level: [
    { type: 'min' as const, value: 1, message: 'HSK level must be at least 1' },
    { type: 'max' as const, value: 6, message: 'HSK level cannot exceed 6' },
  ],
  hsk_score: [
    { type: 'min' as const, value: 0, message: 'HSK score cannot be negative' },
    { type: 'max' as const, value: 300, message: 'HSK score cannot exceed 300' },
  ],
  ielts_score: [
    { type: 'min' as const, value: 0, message: 'IELTS score cannot be negative' },
    { type: 'max' as const, value: 9, message: 'IELTS score cannot exceed 9.0' },
  ],
  toefl_score: [
    { type: 'min' as const, value: 0, message: 'TOEFL score cannot be negative' },
    { type: 'max' as const, value: 120, message: 'TOEFL score cannot exceed 120' },
  ],
  personal_statement: [
    { type: 'minLength' as const, value: 50, message: 'Personal statement should be at least 50 characters' },
    { type: 'maxLength' as const, value: 5000, message: 'Personal statement should be less than 5000 characters' },
  ],
  study_plan: [
    { type: 'minLength' as const, value: 50, message: 'Study plan should be at least 50 characters' },
    { type: 'maxLength' as const, value: 5000, message: 'Study plan should be less than 5000 characters' },
  ],
};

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

  // Initialize form validation
  const validation = useFormValidation(formData, VALIDATION_CONFIG);

  // Initialize async email validation
  const [authToken, setAuthToken] = useState<string | null>(null);
  
  // Check authentication on page load (run once)
  useEffect(() => {
    const token = localStorage.getItem('sica_auth_token');
    
    // Check if token exists and is valid (JWT tokens are typically > 100 chars)
    if (!token || token.length < 50) {
      // Clear invalid tokens
      localStorage.removeItem('sica_auth_token');
      localStorage.removeItem('sica_user_data');
      
      // Redirect to sign in
      toast.error('Please sign in first');
      router.push('/signin');
      return;
    }
    
    setAuthToken(token);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Empty dependency array - run only once on mount

  const asyncEmailValidation = useAsyncEmailValidation({
    debounceMs: 500,
    authToken,
  });

  // Extract stable references from asyncEmailValidation to avoid object dependency issues
  const validateEmail = asyncEmailValidation.validateEmail;
  const emailIsValidating = asyncEmailValidation.isValidating;
  const emailIsValid = asyncEmailValidation.isValid;
  const emailError = asyncEmailValidation.error;
  const emailSuggestion = asyncEmailValidation.suggestion;

  // Check if form is valid for submission (sync + async validation)
  const isFormValid = useMemo(() => {
    return validation.isValid && emailIsValid !== false;
  }, [validation.isValid, emailIsValid]);

  // Get section completion by name - use stable reference
  const completionSections = completion.sections;
  const getSectionCompletion = useCallback((sectionName: string) => {
    return completionSections.find(s => s.name === sectionName);
  }, [completionSections]);

  // Save draft before page unload
  useEffect(() => {
    const handleBeforeUnload = () => {
      saveDraft();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [saveDraft]);

  // Use stable validateEmail function instead of the whole asyncEmailValidation object
  const handleInputChange = useCallback((field: string, value: string) => {
    updateField(field as any, value);
    
    // Trigger async email validation when email changes
    if (field === 'email') {
      validateEmail(value);
    }
  }, [updateField, validateEmail]);

  const handleSubmit = async (action: 'save' | 'save_apply' = 'save') => {
    // Validate required fields
    if (!formData.email || !formData.full_name) {
      toast.error('Email and full name are required');
      return;
    }

    // Check if form has validation errors
    if (!isFormValid) {
      toast.error('Please fix validation errors before submitting');
      return;
    }

    setIsSubmitting(true);
    try {
      const token = localStorage.getItem('sica_auth_token');
      
      // Validate token exists and has reasonable length (JWT tokens are typically > 100 chars)
      if (!token) {
        toast.error('Please sign in first');
        router.push('/signin');
        return;
      }

      if (token.length < 50) {
        toast.error('Your session has expired. Please sign in again.', {
          description: 'The authentication token is invalid. You will be redirected to sign in.',
        });
        localStorage.removeItem('sica_auth_token');
        localStorage.removeItem('sica_user_data');
        setTimeout(() => router.push('/signin'), 2000);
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
      
      if (response.status === 401) {
        toast.error('Your session has expired. Please sign in again.', {
          description: 'You will be redirected to the sign in page.',
        });
        localStorage.removeItem('sica_auth_token');
        localStorage.removeItem('sica_user_data');
        setTimeout(() => router.push('/signin'), 2000);
        return;
      }
      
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

      {/* Validation Summary Banner */}
      {!isFormValid && formData.email && formData.full_name && (
        <div className="mb-4 p-3 bg-yellow-50 dark:bg-yellow-950/30 border border-yellow-200 dark:border-yellow-800 rounded-lg">
          <div className="flex items-start gap-2">
            <IconAlertCircle className="h-4 w-4 text-yellow-600 dark:text-yellow-400 mt-0.5" />
            <div className="text-sm text-yellow-900 dark:text-yellow-100">
              <strong>Validation errors:</strong> Please fix the following issues before submitting:
              <ul className="list-disc list-inside mt-1 space-y-0.5">
                {emailError && (
                  <li>Email: {emailError}</li>
                )}
                {!emailError && !validation.fields.email.isValid && (
                  <li>Email: {validation.fields.email.errors[0]}</li>
                )}
                {!validation.fields.full_name.isValid && (
                  <li>Full Name: {validation.fields.full_name.errors[0]}</li>
                )}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Form Ready Banner */}
      {isFormValid && emailIsValid === true && (
        <div className="mb-4 p-3 bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded-lg">
          <div className="flex items-center gap-2">
            <IconCircleCheck className="h-4 w-4 text-green-600 dark:text-green-400" />
            <p className="text-sm text-green-900 dark:text-green-100">
              <strong>Ready to submit:</strong> All required fields are valid. You can save this student record.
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
                      {emailIsValidating && (
                        <span className="text-xs text-blue-600 dark:text-blue-400 ml-auto flex items-center gap-1">
                          <IconLoader2 className="h-3 w-3 animate-spin" />
                          Checking...
                        </span>
                      )}
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="student@example.com"
                      value={formData.email}
                      onChange={(e) => handleInputChange('email', e.target.value)}
                      onBlur={() => validation.touchField('email')}
                      className={
                        emailIsValid === false 
                          ? 'border-destructive dark:border-destructive'
                          : emailIsValid === true
                          ? 'border-green-500 dark:border-green-600'
                          : getFieldValidationState(
                              validation.fields.email,
                              validation.touchedFields.has('email'),
                              !formData.email
                            )
                      }
                    />
                    {/* Show async validation errors first */}
                    {emailError && (
                      <ValidationMessage
                        errors={[emailError]}
                        isValid={false}
                        showSuccess={false}
                      />
                    )}
                    {/* Show sync validation errors if no async errors */}
                    {!emailError && (
                      <ValidationMessage
                        errors={validation.fields.email.errors}
                        isValid={validation.fields.email.isValid}
                        showSuccess={false}
                      />
                    )}
                    {/* Show async validation suggestion */}
                    {emailSuggestion && (
                      <p className="text-xs text-blue-600 dark:text-blue-400">
                        {emailSuggestion}
                      </p>
                    )}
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
                      onBlur={() => validation.touchField('phone')}
                      className={getFieldValidationState(
                        validation.fields.phone,
                        validation.touchedFields.has('phone'),
                        !formData.phone
                      )}
                    />
                    <ValidationMessage
                      errors={validation.fields.phone.errors}
                      isValid={validation.fields.phone.isValid}
                      showSuccess={false}
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="full_name" className="flex items-center gap-1">
                      Full Name
                      <span className="text-destructive">*</span>
                      {!formData.full_name && (
                        <span className="text-xs text-muted-foreground ml-auto">(required)</span>
                      )}
                    </Label>
                    <Input
                      id="full_name"
                      placeholder="Student's full name"
                      value={formData.full_name}
                      onChange={(e) => handleInputChange('full_name', e.target.value)}
                      onBlur={() => validation.touchField('full_name')}
                      className={getFieldValidationState(
                        validation.fields.full_name,
                        validation.touchedFields.has('full_name'),
                        !formData.full_name
                      )}
                    />
                    <ValidationMessage
                      errors={validation.fields.full_name.errors}
                      isValid={validation.fields.full_name.isValid}
                      showSuccess={false}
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
                    <Select 
                      value={formData.gender || undefined} 
                      onValueChange={(val) => handleInputChange('gender', val)}
                    >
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
                      onBlur={() => validation.touchField('passport_number')}
                      className={getFieldValidationState(
                        validation.fields.passport_number,
                        validation.touchedFields.has('passport_number'),
                        !formData.passport_number
                      )}
                    />
                    <ValidationMessage
                      errors={validation.fields.passport_number.errors}
                      isValid={validation.fields.passport_number.isValid}
                      showSuccess={false}
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="passport_expiry_date">Passport Expiry Date</Label>
                    <Input
                      id="passport_expiry_date"
                      type="date"
                      value={formData.passport_expiry_date}
                      onChange={(e) => handleInputChange('passport_expiry_date', e.target.value)}
                      onBlur={() => validation.touchField('passport_expiry_date')}
                      className={getFieldValidationState(
                        validation.fields.passport_expiry_date,
                        validation.touchedFields.has('passport_expiry_date'),
                        !formData.passport_expiry_date
                      )}
                    />
                    <ValidationMessage
                      errors={validation.fields.passport_expiry_date.errors}
                      warnings={validation.fields.passport_expiry_date.warnings}
                      isValid={validation.fields.passport_expiry_date.isValid}
                      showSuccess={false}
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
                    onBlur={() => validation.touchField('gpa')}
                    className={getFieldValidationState(
                      validation.fields.gpa,
                      validation.touchedFields.has('gpa'),
                      !formData.gpa
                    )}
                  />
                  <ValidationMessage
                    errors={validation.fields.gpa.errors}
                    isValid={validation.fields.gpa.isValid}
                    showSuccess={false}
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
                    onBlur={() => validation.touchField('hsk_level')}
                    className={getFieldValidationState(
                      validation.fields.hsk_level,
                      validation.touchedFields.has('hsk_level'),
                      !formData.hsk_level
                    )}
                  />
                  <ValidationMessage
                    errors={validation.fields.hsk_level.errors}
                    isValid={validation.fields.hsk_level.isValid}
                    showSuccess={false}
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
                    onBlur={() => validation.touchField('hsk_score')}
                    className={getFieldValidationState(
                      validation.fields.hsk_score,
                      validation.touchedFields.has('hsk_score'),
                      !formData.hsk_score
                    )}
                  />
                  <ValidationMessage
                    errors={validation.fields.hsk_score.errors}
                    isValid={validation.fields.hsk_score.isValid}
                    showSuccess={false}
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
                    onBlur={() => validation.touchField('ielts_score')}
                    className={getFieldValidationState(
                      validation.fields.ielts_score,
                      validation.touchedFields.has('ielts_score'),
                      !formData.ielts_score
                    )}
                  />
                  <ValidationMessage
                    errors={validation.fields.ielts_score.errors}
                    isValid={validation.fields.ielts_score.isValid}
                    showSuccess={false}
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
                    onBlur={() => validation.touchField('toefl_score')}
                    className={getFieldValidationState(
                      validation.fields.toefl_score,
                      validation.touchedFields.has('toefl_score'),
                      !formData.toefl_score
                    )}
                  />
                  <ValidationMessage
                    errors={validation.fields.toefl_score.errors}
                    isValid={validation.fields.toefl_score.isValid}
                    showSuccess={false}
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
                  className={`min-h-[120px] ${getFieldValidationState(
                    validation.fields.personal_statement,
                    validation.touchedFields.has('personal_statement'),
                    !formData.personal_statement
                  )}`}
                  value={formData.personal_statement}
                  onChange={(e) => handleInputChange('personal_statement', e.target.value)}
                  onBlur={() => validation.touchField('personal_statement')}
                />
                <ValidationMessage
                  errors={validation.fields.personal_statement.errors}
                  isValid={validation.fields.personal_statement.isValid}
                  showSuccess={false}
                />
                <p className="text-xs text-muted-foreground">
                  {formData.personal_statement.length} / 5000 characters
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="study_plan">Study Plan in China</Label>
                <Textarea
                  id="study_plan"
                  placeholder="Student's study plan"
                  className={`min-h-[120px] ${getFieldValidationState(
                    validation.fields.study_plan,
                    validation.touchedFields.has('study_plan'),
                    !formData.study_plan
                  )}`}
                  value={formData.study_plan}
                  onChange={(e) => handleInputChange('study_plan', e.target.value)}
                  onBlur={() => validation.touchField('study_plan')}
                />
                <ValidationMessage
                  errors={validation.fields.study_plan.errors}
                  isValid={validation.fields.study_plan.isValid}
                  showSuccess={false}
                />
                <p className="text-xs text-muted-foreground">
                  {formData.study_plan.length} / 5000 characters
                </p>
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
                  disabled={isSubmitting || !isFormValid}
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
                  disabled={isSubmitting || !isFormValid}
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
