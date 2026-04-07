"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  IconArrowLeft,
  IconSchool,
  IconSearch,
  IconLoader2,
  IconCheck,
  IconChevronDown,
  IconX,
  IconStar,
  IconCopy
} from "@tabler/icons-react"
import { useDebounce } from "@/hooks/use-debounce"
import { DuplicateApplicationWarning } from "@/components/student-v2/duplicate-warning"
import { 
  TemplateManager, 
  ApplicationTemplate,
  SaveAsTemplateButton 
} from "@/components/student-v2/template-manager"
import { studentApi, type StudentProfile } from "@/lib/student-api"
import { Progress } from "@/components/ui/progress"

interface Program {
  id: string
  name_en: string
  name_cn: string | null
  degree_type: string
  discipline: string
  universities?: {
    id: string
    name_en: string
    name_cn: string | null
    city: string
    logo_url: string | null
  }
}

export default function NewApplicationPage() {
  const router = useRouter()
  
  const [step, setStep] = React.useState(1)
  const [loading, setLoading] = React.useState(false)
  const [searchingPrograms, setSearchingPrograms] = React.useState(false)
  const [programs, setPrograms] = React.useState<Program[]>([])
  const [searchQuery, setSearchQuery] = React.useState("")
  const [open, setOpen] = React.useState(false)
  const [showTemplatesDialog, setShowTemplatesDialog] = React.useState(false)
  const [profile, setProfile] = React.useState<StudentProfile | null>(null)
  const [fetchingProfile, setFetchingProfile] = React.useState(true)
  
  // Check profile completion
  React.useEffect(() => {
    const fetchProfile = async () => {
      const { data } = await studentApi.getProfile()
      if (data) {
        setProfile(data)
      }
      setFetchingProfile(false)
    }
    fetchProfile()
  }, [])
  
  // Debounce search query for real-time search
  const debouncedSearchQuery = useDebounce(searchQuery, 300)
  
  const [formData, setFormData] = React.useState({
    program_id: "",
    personal_statement: "",
    study_plan: "",
    intake: "",
  })

  const [selectedProgram, setSelectedProgram] = React.useState<Program | null>(null)

  // Handle applying a template
  const handleApplyTemplate = (template: ApplicationTemplate) => {
    setFormData(prev => ({
      ...prev,
      personal_statement: template.personal_statement || prev.personal_statement,
      study_plan: template.study_plan || prev.study_plan,
    }))
    setShowTemplatesDialog(false)
  }

  // Real-time search effect - triggered when debounced search query changes
  React.useEffect(() => {
    const searchPrograms = async () => {
      if (!debouncedSearchQuery.trim()) {
        setPrograms([])
        return
      }
      
      setSearchingPrograms(true)
      try {
        const response = await fetch(`/api/programs?search=${encodeURIComponent(debouncedSearchQuery)}&limit=10`)
        if (response.ok) {
          const data = await response.json()
          setPrograms(data.programs || [])
        }
      } catch (error) {
        console.error("Error searching programs:", error)
      } finally {
        setSearchingPrograms(false)
      }
    }
    
    searchPrograms()
  }, [debouncedSearchQuery])

  const selectProgram = (program: Program) => {
    setSelectedProgram(program)
    setFormData(prev => ({ ...prev, program_id: program.id }))
    setOpen(false)
    setSearchQuery("") // Clear search after selection
    setStep(2)
  }

  const handleSubmit = async () => {
    setLoading(true)
    try {
      const response = await fetch("/api/student/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })
      
      if (response.ok) {
        const data = await response.json()
        router.push(`/student-v2/applications/${data.application.id}`)
      } else {
        // For development, just redirect to applications
        router.push("/student-v2/applications")
      }
    } catch (error) {
      console.error("Error creating application:", error)
    } finally {
      setLoading(false)
    }
  }

  // Render profile check or application steps
  const renderContent = () => {
    if (fetchingProfile) {
      return (
        <div className="flex items-center justify-center h-64">
          <IconLoader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      )
    }

    if (profile && profile.profileCompletion < 80) {
      return (
        <Card>
          <CardHeader>
            <CardTitle>Complete Your Profile First</CardTitle>
            <CardDescription>
              You need to complete at least 80% of your profile before creating an application
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span>Profile Completion</span>
                <span>{profile.profileCompletion}%</span>
              </div>
              <Progress value={profile.profileCompletion} className="h-2" />
            </div>
            <Button asChild className="w-full">
              <a href="/student-v2/profile">
                Complete Profile
              </a>
            </Button>
          </CardContent>
        </Card>
      )
    }

    return (
      <>
        {/* Step 1: Select Program */}
        {step === 1 && (
          <Card>
            <CardHeader>
              <CardTitle>Select a Program</CardTitle>
              <CardDescription>
                Search and select the program you want to apply for
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    aria-label="Select a program"
                    className="w-full justify-between h-auto min-h-11 px-3"
                  >
                    {selectedProgram ? (
                      <div className="flex items-center gap-3">
                        {selectedProgram.universities?.logo_url ? (
                          <img 
                            src={selectedProgram.universities.logo_url}
                            alt={selectedProgram.universities.name_en}
                            className="w-8 h-8 rounded-lg object-cover"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                            <IconSchool className="h-4 w-4 text-primary" />
                          </div>
                        )}
                        <div className="text-left">
                          <p className="font-medium">{selectedProgram.name_en}</p>
                          <p className="text-xs text-muted-foreground">
                            {selectedProgram.universities?.name_en} • {selectedProgram.degree_type}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <span className="text-muted-foreground">
                        Search programs by name, university, or discipline...
                      </span>
                    )}
                    <IconChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent 
                  className="w-[500px] p-0" 
                  align="start"
                  sideOffset={4}
                >
                  <Command shouldFilter={false}>
                    <CommandInput 
                      placeholder="Type to search programs..."
                      value={searchQuery}
                      onValueChange={(value) => setSearchQuery(value)}
                    />
                    <CommandList>
                      <CommandEmpty>
                        {searchingPrograms ? (
                          <div className="flex items-center justify-center py-6">
                            <IconLoader2 className="h-4 w-4 animate-spin mr-2" />
                            Searching...
                          </div>
                        ) : searchQuery.trim() ? (
                          "No programs found. Try a different search term."
                        ) : (
                          "Start typing to search..."
                        )}
                      </CommandEmpty>
                      {programs.length > 0 && (
                        <CommandGroup>
                          {programs.map((program) => (
                            <CommandItem
                              key={program.id}
                              value={program.id}
                              onSelect={() => selectProgram(program)}
                              className="cursor-pointer"
                            >
                              <div className="flex items-center gap-3 w-full py-1">
                                {program.universities?.logo_url ? (
                                  <img 
                                    src={program.universities.logo_url}
                                    alt={program.universities.name_en}
                                    className="w-8 h-8 rounded-lg object-cover"
                                  />
                                ) : (
                                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                                    <IconSchool className="h-4 w-4 text-primary" />
                                  </div>
                                )}
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium">{program.name_en}</p>
                                  <p className="text-xs text-muted-foreground">
                                    {program.universities?.name_en} • {program.degree_type} • {program.discipline}
                                  </p>
                                </div>
                                {selectedProgram?.id === program.id && (
                                  <IconCheck className="h-4 w-4 text-primary shrink-0" />
                                )}
                              </div>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      )}
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>

              {/* Selected program display with clear option */}
              {selectedProgram && (
                <div className="flex items-center gap-4 p-4 rounded-lg bg-muted/50 border">
                  {selectedProgram.universities?.logo_url ? (
                    <img 
                      src={selectedProgram.universities.logo_url}
                      alt={selectedProgram.universities.name_en}
                      className="w-12 h-12 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                      <IconSchool className="h-6 w-6 text-primary" />
                    </div>
                  )}
                  <div className="flex-1">
                    <p className="font-medium">{selectedProgram.name_en}</p>
                    <p className="text-sm text-muted-foreground">
                      {selectedProgram.universities?.name_en} • {selectedProgram.degree_type} • {selectedProgram.discipline}
                    </p>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => {
                      setSelectedProgram(null)
                      setFormData(prev => ({ ...prev, program_id: "" }))
                    }}
                  >
                    <IconX className="h-4 w-4 mr-1" />
                    Clear
                  </Button>
                </div>
              )}

              {/* Help text when no selection */}
              {!selectedProgram && (
                <div className="text-center py-6 text-muted-foreground">
                  <IconSearch className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">Click above to search and select a program</p>
                </div>
              )}

              {/* Continue button */}
              <div className="flex justify-end pt-4">
                <Button 
                  onClick={() => selectedProgram && setStep(2)}
                  disabled={!selectedProgram}
                >
                  Continue
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 2: Personal Information */}
        {step === 2 && (
          <>
            {/* Duplicate Application Warning */}
            {selectedProgram && (
              <DuplicateApplicationWarning
                programId={selectedProgram.id}
                universityId={selectedProgram.universities?.id}
                intake={formData.intake}
              />
            )}
        
            <Card>
              <CardHeader>
                <CardTitle>Application Details</CardTitle>
                <CardDescription>
                  Tell us more about yourself and your goals
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Selected Program Summary */}
                {selectedProgram && (
                  <div className="flex items-center gap-4 p-4 rounded-lg bg-muted/50">
                    {selectedProgram.universities?.logo_url ? (
                      <img 
                        src={selectedProgram.universities.logo_url}
                        alt={selectedProgram.universities.name_en}
                        className="w-12 h-12 rounded-lg object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                        <IconSchool className="h-6 w-6 text-primary" />
                      </div>
                    )}
                    <div>
                      <p className="font-medium">{selectedProgram.name_en}</p>
                      <p className="text-sm text-muted-foreground">
                        {selectedProgram.universities?.name_en} • {selectedProgram.degree_type}
                      </p>
                    </div>
                    <Button variant="ghost" size="sm" className="ml-auto" onClick={() => setStep(1)}>
                      Change
                    </Button>
                  </div>
                )}

                <Separator />

                {/* Template Selection */}
                <div className="flex items-center justify-between p-4 rounded-lg bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800">
                  <div className="flex items-center gap-3">
                    <IconStar className="h-5 w-5 text-blue-600" />
                    <div>
                      <p className="font-medium text-sm">Use a Template</p>
                      <p className="text-xs text-muted-foreground">
                        Pre-fill from your saved templates
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowTemplatesDialog(true)}
                  >
                    <IconCopy className="h-4 w-4 mr-1" />
                    Browse Templates
                  </Button>
                </div>

                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <Label htmlFor="personal_statement">Personal Statement</Label>
                      <SaveAsTemplateButton
                        personalStatement={formData.personal_statement}
                        studyPlan={formData.study_plan}
                      />
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">
                      Tell us about yourself, your background, and why you want to study this program
                    </p>
                    <Textarea
                      id="personal_statement"
                      placeholder="Write your personal statement..."
                      rows={6}
                      value={formData.personal_statement}
                      onChange={(e) => setFormData(prev => ({ ...prev, personal_statement: e.target.value }))}
                    />
                  </div>

                  <div>
                    <Label htmlFor="study_plan">Study Plan</Label>
                    <p className="text-sm text-muted-foreground mb-2">
                      Describe your academic goals and research interests
                    </p>
                    <Textarea
                      id="study_plan"
                      placeholder="Write your study plan..."
                      rows={6}
                      value={formData.study_plan}
                      onChange={(e) => setFormData(prev => ({ ...prev, study_plan: e.target.value }))}
                    />
                  </div>
                </div>

                <Separator />

                <div className="space-y-4">
                  <div>
                    <Label htmlFor="intake">Preferred Intake</Label>
                    <p className="text-sm text-muted-foreground mb-2">
                      When would you like to start your studies?
                    </p>
                    <Select 
                      value={formData.intake} 
                      onValueChange={(value) => setFormData(prev => ({ ...prev, intake: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select intake semester" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Fall 2026">Fall 2026 (September)</SelectItem>
                        <SelectItem value="Spring 2027">Spring 2027 (March)</SelectItem>
                        <SelectItem value="Fall 2027">Fall 2027 (September)</SelectItem>
                        <SelectItem value="Spring 2028">Spring 2028 (March)</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground mt-1">
                      Leave empty to use the default based on current date
                    </p>
                  </div>
                </div>

                <div className="flex justify-between pt-4">
                  <Button variant="outline" onClick={() => setStep(1)}>
                    Back
                  </Button>
                  <Button onClick={() => setStep(3)}>
                    Continue
                  </Button>
                </div>
              </CardContent>
            </Card>
          </>
        )}

        {/* Step 3: Review & Submit */}
        {step === 3 && (
          <Card>
            <CardHeader>
              <CardTitle>Review & Submit</CardTitle>
              <CardDescription>
                Please review your application before submitting
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Program Summary */}
              {selectedProgram && (
                <div>
                  <h4 className="font-medium mb-2">Program</h4>
                  <div className="flex items-center gap-4 p-4 rounded-lg bg-muted/50">
                    {selectedProgram.universities?.logo_url ? (
                      <img 
                        src={selectedProgram.universities.logo_url}
                        alt={selectedProgram.universities.name_en}
                        className="w-12 h-12 rounded-lg object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                        <IconSchool className="h-6 w-6 text-primary" />
                      </div>
                    )}
                    <div>
                      <p className="font-medium">{selectedProgram.name_en}</p>
                      <p className="text-sm text-muted-foreground">
                        {selectedProgram.universities?.name_en} • {selectedProgram.degree_type}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Personal Statement Summary */}
              <div>
                <h4 className="font-medium mb-2">Personal Statement</h4>
                <p className="text-sm text-muted-foreground p-4 rounded-lg bg-muted/50">
                  {formData.personal_statement || "No personal statement provided"}
                </p>
              </div>

              {/* Study Plan Summary */}
              <div>
                <h4 className="font-medium mb-2">Study Plan</h4>
                <p className="text-sm text-muted-foreground p-4 rounded-lg bg-muted/50">
                  {formData.study_plan || "No study plan provided"}
                </p>
              </div>

              {/* Intake Summary */}
              <div>
                <h4 className="font-medium mb-2">Preferred Intake</h4>
                <p className="text-sm text-muted-foreground p-4 rounded-lg bg-muted/50">
                  {formData.intake || "Default (based on current date)"}
                </p>
              </div>

              <div className="flex justify-between pt-4">
                <Button variant="outline" onClick={() => setStep(2)}>
                  Back
                </Button>
                <Button onClick={handleSubmit} disabled={loading}>
                  {loading ? (
                    <>
                      <IconLoader2 className="h-4 w-4 mr-2 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    "Submit Application"
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </>
    )
  }

  return (
    <div className="flex flex-1 flex-col gap-6 p-6 max-w-4xl mx-auto">
      {/* Back Button */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => router.back()}>
          <IconArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
      </div>

      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">New Application</h1>
        <p className="text-muted-foreground">
          Create a new university application
        </p>
      </div>

      {/* Progress Steps */}
      <div className="flex items-center gap-4">
        {[1, 2, 3].map((s) => (
          <div key={s} className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
              s < step 
                ? "bg-primary text-primary-foreground" 
                : s === step 
                  ? "bg-primary text-primary-foreground" 
                  : "bg-muted text-muted-foreground"
            }`}>
              {s < step ? <IconCheck className="h-4 w-4" /> : s}
            </div>
            <span className={`text-sm ${s <= step ? "text-foreground" : "text-muted-foreground"}`}>
              {s === 1 ? "Select Program" : s === 2 ? "Personal Info" : "Review & Submit"}
            </span>
            {s < 3 && <div className="w-8 h-px bg-muted" />}
          </div>
        ))}
      </div>

      <Separator />

      {renderContent()}

      {/* Template Selection Dialog */}
      <Dialog open={showTemplatesDialog} onOpenChange={setShowTemplatesDialog}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Select a Template</DialogTitle>
            <DialogDescription>
              Choose a template to pre-fill your personal statement and study plan
            </DialogDescription>
          </DialogHeader>
          <TemplateManager
            onSelectTemplate={handleApplyTemplate}
            showSelectButton={true}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}
