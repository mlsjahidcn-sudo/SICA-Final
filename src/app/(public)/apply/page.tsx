'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, ArrowRight, GraduationCap, FileText, CreditCard, Loader2 } from 'lucide-react';

function ApplyContent() {
  const searchParams = useSearchParams();
  const universityId = searchParams.get('university_id');
  const programId = searchParams.get('program_id');

  const steps = [
    {
      number: 1,
      title: 'Create Account',
      description: 'Sign up or log in to your SICA account',
      icon: GraduationCap,
    },
    {
      number: 2,
      title: 'Complete Application',
      description: 'Fill in your personal and academic information',
      icon: FileText,
    },
    {
      number: 3,
      title: 'Upload Documents',
      description: 'Submit required documents for verification',
      icon: FileText,
    },
    {
      number: 4,
      title: 'Pay Service Fee',
      description: 'Complete payment to submit your application',
      icon: CreditCard,
    },
  ];

  const requirements = [
    'Valid passport',
    'High school diploma or equivalent',
    'Academic transcripts',
    'Language proficiency certificate (HSK/IELTS/TOEFL)',
    'Personal statement',
    'Two recommendation letters',
    'Health examination form',
    'Non-criminal record certificate',
  ];

  return (
    <div className="min-h-screen bg-muted/30 py-12">
      <div className="container px-4">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-3xl md:text-4xl font-bold mb-4">
              Start Your Application Journey
            </h1>
            <p className="text-lg text-muted-foreground">
              Follow the steps below to apply to your chosen program
            </p>
          </div>

          {/* Selection Alert */}
          {universityId || programId ? (
            <Alert className="mb-8 border-primary/20 bg-primary/5">
              <CheckCircle2 className="h-4 w-4 text-primary" />
              <AlertDescription>
                You&apos;ve selected a program/university. Complete the steps below to submit your application.
              </AlertDescription>
            </Alert>
          ) : (
            <Alert className="mb-8">
              <AlertDescription>
                You haven&apos;t selected a program yet.{' '}
                <Link href="/universities" className="text-primary hover:underline font-medium">
                  Browse universities
                </Link>{' '}
                or{' '}
                <Link href="/programs" className="text-primary hover:underline font-medium">
                  explore programs
                </Link>{' '}
                to get started.
              </AlertDescription>
            </Alert>
          )}

          {/* Steps */}
          <div className="grid gap-6 mb-12">
            {steps.map((step, index) => (
              <Card key={step.number} className="hover:shadow-md transition-shadow">
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0">
                      <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                        <step.icon className="h-6 w-6 text-primary" />
                      </div>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-sm font-medium text-muted-foreground">
                          Step {step.number}
                        </span>
                        {index === 0 && (
                          <Badge variant="secondary" className="text-xs">
                            Start Here
                          </Badge>
                        )}
                      </div>
                      <h3 className="text-lg font-semibold mb-1">{step.title}</h3>
                      <p className="text-muted-foreground">{step.description}</p>
                    </div>
                    {index === 0 && (
                      <Button asChild>
                        <Link href="/register">
                          Get Started
                          <ArrowRight className="ml-2 h-4 w-4" />
                        </Link>
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Requirements */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Required Documents</CardTitle>
              <CardDescription>
                Prepare these documents for your application
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {requirements.map((req, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary flex-shrink-0" />
                    <span className="text-sm">{req}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Help Section */}
          <Card>
            <CardHeader>
              <CardTitle>Need Help?</CardTitle>
              <CardDescription>
                Our team is here to assist you throughout the application process
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col sm:flex-row gap-4">
                <Button variant="outline" asChild className="flex-1">
                  <Link href="/help">Help Center</Link>
                </Button>
                <Button variant="outline" asChild className="flex-1">
                  <Link href="/contact">Contact Us</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function ApplyLoading() {
  return (
    <div className="min-h-screen bg-muted/30 py-12 flex items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
    </div>
  );
}

export default function ApplyPage() {
  return (
    <Suspense fallback={<ApplyLoading />}>
      <ApplyContent />
    </Suspense>
  );
}
