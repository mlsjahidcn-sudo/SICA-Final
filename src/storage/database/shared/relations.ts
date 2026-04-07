import { relations } from "drizzle-orm/relations";
import { students, applications, programs, universities, partners, users, documents, messages, payments, reviews, comparisons, favorites, notifications, chatbotConversations, scholarships, userSettings, applicationDocuments, userFavorites, emailLogs, meetings, applicationStatusHistory, partnerProfiles, assessmentApplications, assessmentDocuments, assessmentReports, assessmentStatusHistory, blogCategories, blogPosts, universityScholarships, programTranslations, programReviews, programStats, programFavorites, programComparisons, blogPostTags, blogTags } from "./schema";

export const applicationsRelations = relations(applications, ({one, many}) => ({
	student: one(students, {
		fields: [applications.studentId],
		references: [students.id]
	}),
	program: one(programs, {
		fields: [applications.programId],
		references: [programs.id]
	}),
	university: one(universities, {
		fields: [applications.universityId],
		references: [universities.id]
	}),
	partner: one(partners, {
		fields: [applications.partnerId],
		references: [partners.id]
	}),
	user: one(users, {
		fields: [applications.submittedBy],
		references: [users.id]
	}),
	documents: many(documents),
	messages: many(messages),
	payments: many(payments),
	applicationDocuments: many(applicationDocuments),
	meetings: many(meetings),
	applicationStatusHistories: many(applicationStatusHistory),
}));

export const studentsRelations = relations(students, ({one, many}) => ({
	applications: many(applications),
	user_userId: one(users, {
		fields: [students.userId],
		references: [users.id],
		relationName: "students_userId_users_id"
	}),
	partner: one(partners, {
		fields: [students.assignedPartnerId],
		references: [partners.id]
	}),
	user_assignedStaffId: one(users, {
		fields: [students.assignedStaffId],
		references: [users.id],
		relationName: "students_assignedStaffId_users_id"
	}),
}));

export const programsRelations = relations(programs, ({one, many}) => ({
	applications: many(applications),
	programTranslations: many(programTranslations),
	programReviews: many(programReviews),
	programStats: many(programStats),
	university: one(universities, {
		fields: [programs.universityId],
		references: [universities.id]
	}),
	programFavorites: many(programFavorites),
	programComparisons: many(programComparisons),
}));

export const universitiesRelations = relations(universities, ({many}) => ({
	applications: many(applications),
	reviews: many(reviews),
	scholarships: many(scholarships),
	universityScholarships: many(universityScholarships),
	programs: many(programs),
}));

export const partnersRelations = relations(partners, ({many}) => ({
	applications: many(applications),
	students: many(students),
	users: many(users),
}));

export const usersRelations = relations(users, ({one, many}) => ({
	applications: many(applications),
	documents_uploadedBy: many(documents, {
		relationName: "documents_uploadedBy_users_id"
	}),
	documents_verifiedBy: many(documents, {
		relationName: "documents_verifiedBy_users_id"
	}),
	messages_senderId: many(messages, {
		relationName: "messages_senderId_users_id"
	}),
	messages_receiverId: many(messages, {
		relationName: "messages_receiverId_users_id"
	}),
	payments: many(payments),
	students_userId: many(students, {
		relationName: "students_userId_users_id"
	}),
	students_assignedStaffId: many(students, {
		relationName: "students_assignedStaffId_users_id"
	}),
	reviews: many(reviews),
	comparisons: many(comparisons),
	favorites: many(favorites),
	notifications: many(notifications),
	chatbotConversations: many(chatbotConversations),
	userSettings: many(userSettings),
	applicationDocuments_verifiedBy: many(applicationDocuments, {
		relationName: "applicationDocuments_verifiedBy_users_id"
	}),
	applicationDocuments_uploadedBy: many(applicationDocuments, {
		relationName: "applicationDocuments_uploadedBy_users_id"
	}),
	userFavorites: many(userFavorites),
	partner: one(partners, {
		fields: [users.partnerId],
		references: [partners.id]
	}),
	emailLogs: many(emailLogs),
	meetings_studentId: many(meetings, {
		relationName: "meetings_studentId_users_id"
	}),
	meetings_scheduledBy: many(meetings, {
		relationName: "meetings_scheduledBy_users_id"
	}),
	applicationStatusHistories: many(applicationStatusHistory),
	partnerProfiles: many(partnerProfiles),
	assessmentApplications: many(assessmentApplications),
	assessmentReports: many(assessmentReports),
	assessmentStatusHistories: many(assessmentStatusHistory),
	blogPosts: many(blogPosts),
	programReviews: many(programReviews),
	programFavorites: many(programFavorites),
	programComparisons: many(programComparisons),
}));

export const documentsRelations = relations(documents, ({one}) => ({
	application: one(applications, {
		fields: [documents.applicationId],
		references: [applications.id]
	}),
	user_uploadedBy: one(users, {
		fields: [documents.uploadedBy],
		references: [users.id],
		relationName: "documents_uploadedBy_users_id"
	}),
	user_verifiedBy: one(users, {
		fields: [documents.verifiedBy],
		references: [users.id],
		relationName: "documents_verifiedBy_users_id"
	}),
}));

export const messagesRelations = relations(messages, ({one}) => ({
	application: one(applications, {
		fields: [messages.applicationId],
		references: [applications.id]
	}),
	user_senderId: one(users, {
		fields: [messages.senderId],
		references: [users.id],
		relationName: "messages_senderId_users_id"
	}),
	user_receiverId: one(users, {
		fields: [messages.receiverId],
		references: [users.id],
		relationName: "messages_receiverId_users_id"
	}),
}));

export const paymentsRelations = relations(payments, ({one}) => ({
	application: one(applications, {
		fields: [payments.applicationId],
		references: [applications.id]
	}),
	user: one(users, {
		fields: [payments.userId],
		references: [users.id]
	}),
}));

export const reviewsRelations = relations(reviews, ({one}) => ({
	university: one(universities, {
		fields: [reviews.universityId],
		references: [universities.id]
	}),
	user: one(users, {
		fields: [reviews.userId],
		references: [users.id]
	}),
}));

export const comparisonsRelations = relations(comparisons, ({one}) => ({
	user: one(users, {
		fields: [comparisons.userId],
		references: [users.id]
	}),
}));

export const favoritesRelations = relations(favorites, ({one}) => ({
	user: one(users, {
		fields: [favorites.userId],
		references: [users.id]
	}),
}));

export const notificationsRelations = relations(notifications, ({one}) => ({
	user: one(users, {
		fields: [notifications.userId],
		references: [users.id]
	}),
}));

export const chatbotConversationsRelations = relations(chatbotConversations, ({one}) => ({
	user: one(users, {
		fields: [chatbotConversations.userId],
		references: [users.id]
	}),
}));

export const scholarshipsRelations = relations(scholarships, ({one}) => ({
	university: one(universities, {
		fields: [scholarships.universityId],
		references: [universities.id]
	}),
}));

export const userSettingsRelations = relations(userSettings, ({one}) => ({
	user: one(users, {
		fields: [userSettings.userId],
		references: [users.id]
	}),
}));

export const applicationDocumentsRelations = relations(applicationDocuments, ({one}) => ({
	application: one(applications, {
		fields: [applicationDocuments.applicationId],
		references: [applications.id]
	}),
	user_verifiedBy: one(users, {
		fields: [applicationDocuments.verifiedBy],
		references: [users.id],
		relationName: "applicationDocuments_verifiedBy_users_id"
	}),
	user_uploadedBy: one(users, {
		fields: [applicationDocuments.uploadedBy],
		references: [users.id],
		relationName: "applicationDocuments_uploadedBy_users_id"
	}),
}));

export const userFavoritesRelations = relations(userFavorites, ({one}) => ({
	user: one(users, {
		fields: [userFavorites.userId],
		references: [users.id]
	}),
}));

export const emailLogsRelations = relations(emailLogs, ({one}) => ({
	user: one(users, {
		fields: [emailLogs.userId],
		references: [users.id]
	}),
}));

export const meetingsRelations = relations(meetings, ({one}) => ({
	application: one(applications, {
		fields: [meetings.applicationId],
		references: [applications.id]
	}),
	user_studentId: one(users, {
		fields: [meetings.studentId],
		references: [users.id],
		relationName: "meetings_studentId_users_id"
	}),
	user_scheduledBy: one(users, {
		fields: [meetings.scheduledBy],
		references: [users.id],
		relationName: "meetings_scheduledBy_users_id"
	}),
}));

export const applicationStatusHistoryRelations = relations(applicationStatusHistory, ({one}) => ({
	application: one(applications, {
		fields: [applicationStatusHistory.applicationId],
		references: [applications.id]
	}),
	user: one(users, {
		fields: [applicationStatusHistory.changedBy],
		references: [users.id]
	}),
}));

export const partnerProfilesRelations = relations(partnerProfiles, ({one}) => ({
	user: one(users, {
		fields: [partnerProfiles.userId],
		references: [users.id]
	}),
}));

export const assessmentApplicationsRelations = relations(assessmentApplications, ({one, many}) => ({
	user: one(users, {
		fields: [assessmentApplications.reviewedBy],
		references: [users.id]
	}),
	assessmentDocuments: many(assessmentDocuments),
	assessmentReports: many(assessmentReports),
	assessmentStatusHistories: many(assessmentStatusHistory),
}));

export const assessmentDocumentsRelations = relations(assessmentDocuments, ({one}) => ({
	assessmentApplication: one(assessmentApplications, {
		fields: [assessmentDocuments.applicationId],
		references: [assessmentApplications.id]
	}),
}));

export const assessmentReportsRelations = relations(assessmentReports, ({one}) => ({
	assessmentApplication: one(assessmentApplications, {
		fields: [assessmentReports.applicationId],
		references: [assessmentApplications.id]
	}),
	user: one(users, {
		fields: [assessmentReports.generatedBy],
		references: [users.id]
	}),
}));

export const assessmentStatusHistoryRelations = relations(assessmentStatusHistory, ({one}) => ({
	assessmentApplication: one(assessmentApplications, {
		fields: [assessmentStatusHistory.applicationId],
		references: [assessmentApplications.id]
	}),
	user: one(users, {
		fields: [assessmentStatusHistory.changedBy],
		references: [users.id]
	}),
}));

export const blogCategoriesRelations = relations(blogCategories, ({one, many}) => ({
	blogCategory: one(blogCategories, {
		fields: [blogCategories.parentId],
		references: [blogCategories.id],
		relationName: "blogCategories_parentId_blogCategories_id"
	}),
	blogCategories: many(blogCategories, {
		relationName: "blogCategories_parentId_blogCategories_id"
	}),
	blogPosts: many(blogPosts),
}));

export const blogPostsRelations = relations(blogPosts, ({one, many}) => ({
	blogCategory: one(blogCategories, {
		fields: [blogPosts.categoryId],
		references: [blogCategories.id]
	}),
	user: one(users, {
		fields: [blogPosts.authorId],
		references: [users.id]
	}),
	blogPostTags: many(blogPostTags),
}));

export const universityScholarshipsRelations = relations(universityScholarships, ({one}) => ({
	university: one(universities, {
		fields: [universityScholarships.universityId],
		references: [universities.id]
	}),
}));

export const programTranslationsRelations = relations(programTranslations, ({one}) => ({
	program: one(programs, {
		fields: [programTranslations.programId],
		references: [programs.id]
	}),
}));

export const programReviewsRelations = relations(programReviews, ({one}) => ({
	program: one(programs, {
		fields: [programReviews.programId],
		references: [programs.id]
	}),
	user: one(users, {
		fields: [programReviews.userId],
		references: [users.id]
	}),
}));

export const programStatsRelations = relations(programStats, ({one}) => ({
	program: one(programs, {
		fields: [programStats.programId],
		references: [programs.id]
	}),
}));

export const programFavoritesRelations = relations(programFavorites, ({one}) => ({
	program: one(programs, {
		fields: [programFavorites.programId],
		references: [programs.id]
	}),
	user: one(users, {
		fields: [programFavorites.userId],
		references: [users.id]
	}),
}));

export const programComparisonsRelations = relations(programComparisons, ({one}) => ({
	user: one(users, {
		fields: [programComparisons.userId],
		references: [users.id]
	}),
}));

export const blogPostTagsRelations = relations(blogPostTags, ({one}) => ({
	blogPost: one(blogPosts, {
		fields: [blogPostTags.postId],
		references: [blogPosts.id]
	}),
	blogTag: one(blogTags, {
		fields: [blogPostTags.tagId],
		references: [blogTags.id]
	}),
}));

export const blogTagsRelations = relations(blogTags, ({many}) => ({
	blogPostTags: many(blogPostTags),
}));