"use client"

import * as React from "react"
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  IconUser,
  IconMail,
  IconPhone,
  IconMapPin,
  IconEPassport,
  IconSchool,
  IconLanguage,
  IconDeviceFloppy,
  IconLoader2,
  IconRefresh
} from "@tabler/icons-react"
import { studentApi, type StudentProfile } from "@/lib/student-api"

export default function ProfilePage() {
  const [loading, setLoading] = React.useState(false)
  const [fetching, setFetching] = React.useState(true)
  const [profile, setProfile] = React.useState<StudentProfile | null>(null)
  const [formData, setFormData] = React.useState({
    full_name: "",
    email: "",
    phone: "",
    nationality: "",
    passport_number: "",
    passport_expiry_date: "",
    date_of_birth: "",
    gender: "",
    current_address: "",
    emergency_contact_name: "",
    emergency_contact_phone: "",
    highest_education: "",
    institution_name: "",
    graduation_date: "",
    gpa: "",
    hsk_level: "",
    ielts_score: ""
  })

  const fetchProfile = React.useCallback(async () => {
    setFetching(true)
    
    const { data, error } = await studentApi.getProfile()
    
    if (error) {
      // Use mock data for development if unauthorized
      if (error === 'Unauthorized') {
        const mockProfile: StudentProfile = {
          user: {
            id: "user1",
            email: "john.doe@email.com",
            full_name: "John Doe",
            phone: "+1 234 567 8900",
          },
          studentProfile: {
            nationality: "United States",
            passport_number: "AB12345678",
            passport_expiry_date: "2030-12-31",
            date_of_birth: "1998-05-15",
            gender: "Male",
            current_address: "123 Main St, New York, NY 10001",
            emergency_contact_name: "Jane Doe",
            emergency_contact_phone: "+1 234 567 8901",
            highest_education: "Bachelor's Degree",
            institution_name: "University of California",
            graduation_date: "2022-06",
            gpa: "3.7",
            hsk_level: "HSK 4",
            ielts_score: "7.5"
          },
          profileCompletion: 85
        }
        setProfile(mockProfile)
        setFormData({
          full_name: mockProfile.user.full_name,
          email: mockProfile.user.email,
          phone: mockProfile.user.phone || "",
          nationality: mockProfile.studentProfile?.nationality || "",
          passport_number: mockProfile.studentProfile?.passport_number || "",
          passport_expiry_date: mockProfile.studentProfile?.passport_expiry_date || "",
          date_of_birth: mockProfile.studentProfile?.date_of_birth || "",
          gender: mockProfile.studentProfile?.gender || "",
          current_address: mockProfile.studentProfile?.current_address || "",
          emergency_contact_name: mockProfile.studentProfile?.emergency_contact_name || "",
          emergency_contact_phone: mockProfile.studentProfile?.emergency_contact_phone || "",
          highest_education: mockProfile.studentProfile?.highest_education || "",
          institution_name: mockProfile.studentProfile?.institution_name || "",
          graduation_date: mockProfile.studentProfile?.graduation_date || "",
          gpa: mockProfile.studentProfile?.gpa || "",
          hsk_level: mockProfile.studentProfile?.hsk_level || "",
          ielts_score: mockProfile.studentProfile?.ielts_score || ""
        })
      } else {
        console.error("Error fetching profile:", error)
      }
    } else if (data) {
      setProfile(data)
      setFormData({
        full_name: data.user.full_name,
        email: data.user.email,
        phone: data.user.phone || "",
        nationality: data.studentProfile?.nationality || "",
        passport_number: data.studentProfile?.passport_number || "",
        passport_expiry_date: data.studentProfile?.passport_expiry_date || "",
        date_of_birth: data.studentProfile?.date_of_birth || "",
        gender: data.studentProfile?.gender || "",
        current_address: data.studentProfile?.current_address || "",
        emergency_contact_name: data.studentProfile?.emergency_contact_name || "",
        emergency_contact_phone: data.studentProfile?.emergency_contact_phone || "",
        highest_education: data.studentProfile?.highest_education || "",
        institution_name: data.studentProfile?.institution_name || "",
        graduation_date: data.studentProfile?.graduation_date || "",
        gpa: data.studentProfile?.gpa || "",
        hsk_level: data.studentProfile?.hsk_level || "",
        ielts_score: data.studentProfile?.ielts_score || ""
      })
    }
    
    setFetching(false)
  }, [])

  React.useEffect(() => {
    fetchProfile()
  }, [fetchProfile])

  const handleSave = async () => {
    setLoading(true)
    
    const { error } = await studentApi.updateProfile({
      full_name: formData.full_name,
      phone: formData.phone,
      student_profile: {
        nationality: formData.nationality,
        passport_number: formData.passport_number,
        passport_expiry_date: formData.passport_expiry_date,
        date_of_birth: formData.date_of_birth,
        gender: formData.gender,
        current_address: formData.current_address,
        emergency_contact_name: formData.emergency_contact_name,
        emergency_contact_phone: formData.emergency_contact_phone,
        highest_education: formData.highest_education,
        institution_name: formData.institution_name,
        graduation_date: formData.graduation_date,
        gpa: formData.gpa,
        hsk_level: formData.hsk_level,
        ielts_score: formData.ielts_score
      }
    })
    
    if (error) {
      alert("Failed to save profile: " + error)
    } else {
      // Refresh profile data
      fetchProfile()
    }
    
    setLoading(false)
  }

  const updateField = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  if (fetching) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  const completion = profile?.profileCompletion || 0

  return (
    <div className="flex flex-1 flex-col gap-6 p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">My Profile</h1>
          <p className="text-muted-foreground">Manage your personal information</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => fetchProfile()}>
            <IconRefresh className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button onClick={handleSave} disabled={loading}>
            {loading ? <IconLoader2 className="h-4 w-4 mr-2 animate-spin" /> : <IconDeviceFloppy className="h-4 w-4 mr-2" />}
            Save Changes
          </Button>
        </div>
      </div>

      {/* Completion Progress */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <div className="flex items-center justify-between mb-2">
                <p className="font-medium">Profile Completion</p>
                <span className="text-sm text-muted-foreground">{completion}%</span>
              </div>
              <Progress value={completion} className="h-2" />
            </div>
            <div className="p-3 rounded-full bg-primary/10">
              <IconUser className="h-6 w-6 text-primary" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Profile Tabs */}
      <Tabs defaultValue="personal" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="personal">Personal Info</TabsTrigger>
          <TabsTrigger value="education">Education</TabsTrigger>
          <TabsTrigger value="language">Language Tests</TabsTrigger>
        </TabsList>

        {/* Personal Information */}
        <TabsContent value="personal">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <IconUser className="h-5 w-5" />
                Personal Information
              </CardTitle>
              <CardDescription>Your basic personal details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="full_name">Full Name</Label>
                  <div className="relative">
                    <IconUser className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="full_name"
                      value={formData.full_name}
                      onChange={(e) => updateField("full_name", e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <div className="relative">
                    <IconMail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      disabled
                      className="pl-9 bg-muted"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <div className="relative">
                    <IconPhone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="phone"
                      value={formData.phone}
                      onChange={(e) => updateField("phone", e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="nationality">Nationality</Label>
                  <Input
                    id="nationality"
                    value={formData.nationality}
                    onChange={(e) => updateField("nationality", e.target.value)}
                  />
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <h4 className="font-medium flex items-center gap-2">
                  <IconEPassport className="h-4 w-4" />
                  Passport Information
                </h4>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="passport_number">Passport Number</Label>
                    <Input
                      id="passport_number"
                      value={formData.passport_number}
                      onChange={(e) => updateField("passport_number", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="passport_expiry_date">Expiry Date</Label>
                    <Input
                      id="passport_expiry_date"
                      type="date"
                      value={formData.passport_expiry_date}
                      onChange={(e) => updateField("passport_expiry_date", e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <Separator />

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="date_of_birth">Date of Birth</Label>
                  <Input
                    id="date_of_birth"
                    type="date"
                    value={formData.date_of_birth}
                    onChange={(e) => updateField("date_of_birth", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gender">Gender</Label>
                  <Select value={formData.gender} onValueChange={(v) => updateField("gender", v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select gender" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Male">Male</SelectItem>
                      <SelectItem value="Female">Female</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="current_address">Current Address</Label>
                <div className="relative">
                  <IconMapPin className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="current_address"
                    value={formData.current_address}
                    onChange={(e) => updateField("current_address", e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Emergency Contact */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <IconPhone className="h-5 w-5" />
                Emergency Contact
              </CardTitle>
              <CardDescription>Who should we contact in case of emergency</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="emergency_contact_name">Contact Name</Label>
                  <Input
                    id="emergency_contact_name"
                    value={formData.emergency_contact_name}
                    onChange={(e) => updateField("emergency_contact_name", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="emergency_contact_phone">Contact Phone</Label>
                  <Input
                    id="emergency_contact_phone"
                    value={formData.emergency_contact_phone}
                    onChange={(e) => updateField("emergency_contact_phone", e.target.value)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Education Background */}
        <TabsContent value="education">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <IconSchool className="h-5 w-5" />
                Education Background
              </CardTitle>
              <CardDescription>Your academic qualifications</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="highest_education">Highest Education Level</Label>
                  <Select value={formData.highest_education} onValueChange={(v) => updateField("highest_education", v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select education level" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="High School">High School</SelectItem>
                      <SelectItem value="Associate Degree">Associate Degree</SelectItem>
                      <SelectItem value="Bachelor&apos;s Degree">Bachelor&apos;s Degree</SelectItem>
                      <SelectItem value="Master&apos;s Degree">Master&apos;s Degree</SelectItem>
                      <SelectItem value="Doctoral Degree">Doctoral Degree</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="institution_name">Institution Name</Label>
                  <Input
                    id="institution_name"
                    value={formData.institution_name}
                    onChange={(e) => updateField("institution_name", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="graduation_date">Graduation Date</Label>
                  <Input
                    id="graduation_date"
                    type="month"
                    value={formData.graduation_date}
                    onChange={(e) => updateField("graduation_date", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gpa">GPA</Label>
                  <Input
                    id="gpa"
                    value={formData.gpa}
                    onChange={(e) => updateField("gpa", e.target.value)}
                    placeholder="e.g., 3.7/4.0"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Language Tests */}
        <TabsContent value="language">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <IconLanguage className="h-5 w-5" />
                Language Test Scores
              </CardTitle>
              <CardDescription>Your language proficiency test results</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="hsk_level">HSK Level (Chinese)</Label>
                  <Select value={formData.hsk_level} onValueChange={(v) => updateField("hsk_level", v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select HSK level" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="None">No HSK</SelectItem>
                      <SelectItem value="HSK 1">HSK 1</SelectItem>
                      <SelectItem value="HSK 2">HSK 2</SelectItem>
                      <SelectItem value="HSK 3">HSK 3</SelectItem>
                      <SelectItem value="HSK 4">HSK 4</SelectItem>
                      <SelectItem value="HSK 5">HSK 5</SelectItem>
                      <SelectItem value="HSK 6">HSK 6</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ielts_score">IELTS Score</Label>
                  <Input
                    id="ielts_score"
                    value={formData.ielts_score}
                    onChange={(e) => updateField("ielts_score", e.target.value)}
                    placeholder="e.g., 7.5"
                  />
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                Note: Please upload your language test certificates in the Documents section.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
