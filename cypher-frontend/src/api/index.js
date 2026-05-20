import api from './axios';
export { apiBaseUrl } from './axios';

export const authApi = {
    register: (data) => api.post('/auth/register', data),
    verifyEmail: (token) => api.post('/auth/verify-email', { token }),
    resendVerification: (email) => api.post('/auth/resend-verification', { email }),
    login: (data) => api.post('/auth/login', data),
    refresh: () => api.post('/auth/refresh'),
    logout: () => api.post('/auth/logout'),
    forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
    resetPassword: (data) => api.post('/auth/reset-password', data),
    changePassword: (data) => api.post('/auth/change-password', data),
    enableMfa: () => api.post('/auth/enable-mfa'),
    confirmMfa: (otp_code) => api.post('/auth/confirm-mfa', { otp_code }),
    sendMfaCode: (data) => api.post('/auth/send-mfa-code', data),
    enableMfaEmail: () => api.post('/auth/enable-mfa/email'),
    enableMfaSms: () => api.post('/auth/enable-mfa/sms'),
    enableMfaWhatsapp: () => api.post('/auth/enable-mfa/whatsapp'),
    enableMfaFace: () => api.post('/auth/enable-mfa/face'),
    disableMfa: () => api.post('/auth/disable-mfa'),
    phoneVerifySend: (channel) => api.post('/auth/phone-verify/send', { channel }),
    phoneVerifyCheck: (firebase_token) => api.post('/auth/phone-verify/check', { firebase_token }),
    // Face ID 2FA — fetch the user's KYC selfie for in-browser comparison (session-token protected)
    getFaceMfaSelfie: (sessionToken) => api.get('/auth/face-mfa/selfie', { params: { session_token: sessionToken } }),
    // login2fa payload: { session_token, otp_code?, firebase_token?, face_image? }
    login2fa: (data) => api.post('/auth/login/2fa', data),
    sessionEnd: () => api.post('/auth/session-end'),
};

export const usersApi = {
    getMe: () => api.get('/users/me'),
    updateMe: (data) => api.patch('/users/me', data),
    getMySkillsInterests: () => api.get('/users/me/skills-interests'),
    updateMySkillsInterests: (data) => api.patch('/users/me/skills-interests', data),
    getTopResearchers: (params) => api.get('/users/researchers/top', { params }),
    // Scoring & leaderboard
    getLeaderboard: (limit = 50, offset = 0) => api.get('/users/leaderboard', { params: { limit, offset } }),
    getMyScore: () => api.get('/users/me/score'),
    uploadDocument: (type, file, description) => {
        const form = new FormData();
        form.append('file', file);
        if (description) {
            form.append('description', description);
        }
        return api.post(`/users/me/documents?document_type=${type}`, form, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
    },
    getMyDocuments: () => api.get('/users/me/documents'),
    retriggerDocumentAnalysis: (documentId) => api.post(`/users/me/documents/${documentId}/retrigger`),
    uploadProfilePicture: (file) => {
        const form = new FormData();
        form.append('file', file);
        return api.post('/users/me/profile-picture', form, { headers: { 'Content-Type': 'multipart/form-data' } });
    },
    uploadCertificateFile: (file) => {
        const form = new FormData();
        form.append('file', file);
        return api.post('/users/me/certifications/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } });
    },
    getUserProfile: (userId) => api.get(`/users/${userId}/profile`),
    getResearcherStats: () => api.get('/users/me/researcher-stats'),
    getPublicProfile: (researcherId) => api.get(`/users/researchers/${researcherId}/public`),
    updateSettings: (data) => api.patch('/users/me/settings', data),
    getLeaderboardPeriod: (limit, offset, period) => api.get('/users/leaderboard', { params: { limit, offset, period } }),
    getResearcherCertifications: (researcherId) => api.get(`/users/researchers/${researcherId}/certifications`),
    searchResearchers: (q) => api.get('/users/researchers/search', { params: { q } }),
};

export const orgsApi = {
    create: (data) => api.post('/organizations', data),
    getMy: () => api.get('/organizations/my'),
    get: (orgId) => api.get(`/organizations/${orgId}`),
    update: (orgId, data) => api.patch(`/organizations/${orgId}`, data),
    completeOnboarding: (orgId, data) => api.patch(`/organizations/${orgId}/onboarding`, data),
    submitDocuments: (orgId, file) => {
        const form = new FormData();
        form.append('file', file);
        return api.post(`/organizations/${orgId}/verify-documents`, form, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
    },
    submitForVerification: (orgId) => api.post(`/organizations/${orgId}/submit-for-verification`),
    // Invitation engine
    inviteByEmail: (orgId, data) => api.post(`/organizations/${orgId}/invite/email`, data),
    generateHexCode: (orgId, data) => api.post(`/organizations/${orgId}/invite/code`, data),
    listInvitations: (orgId) => api.get(`/organizations/${orgId}/invitations`),
    revokeInvitation: (orgId, invitationId) => api.delete(`/organizations/${orgId}/invitations/${invitationId}`),
    join: (invitationCode) => api.post('/organizations/join', { invitation_code: invitationCode }),
    // Members
    getMembers: (orgId) => api.get(`/organizations/${orgId}/members`),
    removeMember: (orgId, userId) => api.delete(`/organizations/${orgId}/members/${userId}`),
    getStats: () => api.get('/organizations/stats'),
    getDashboardStats: (orgId) => api.get(`/organizations/${orgId}/dashboard-stats`),
    getHallOfFame: (programId) => api.get(`/programs/${programId}/hall-of-fame`),
    getBenchmark: (orgId) => api.get(`/organizations/${orgId}/benchmark`),
    // Admin
    getPendingVerifications: () => api.get('/organizations/admin/pending-verification'),
    adminVerify: (orgId, data) => api.post(`/organizations/admin/${orgId}/verify`, data),
};


export const programsApi = {
    create: (data) => api.post('/programs', data),
    list: (params) => api.get('/programs', { params }),
    get: (id) => api.get(`/programs/${id}`),
    update: (id, data) => api.patch(`/programs/${id}`, data),
    transitionStatus: (id, status) => api.patch(`/programs/${id}/status`, { status }),
    close: (id) => api.delete(`/programs/${id}`),
    addScope: (id, data) => api.post(`/programs/${id}/scope`, data),
    getScope: (id) => api.get(`/programs/${id}/scope`),
    sendInvitation: (programId, data) => api.post(`/programs/${programId}/invitations`, data),
    listInvitations: (programId) => api.get(`/programs/${programId}/invitations`),
    getAnalytics: (programId, params) => api.get(`/programs/${programId}/analytics`, { params }),
    getHallOfFame: (programId) => api.get(`/programs/${programId}/hall-of-fame`),
    getRecommended: () => api.get('/programs/recommended'),
    getTemplates: () => api.get('/programs/templates'),
    getSlaCompliance: (programId) => api.get(`/programs/${programId}/sla-compliance`),
};

export const applicationsApi = {
    apply: (programId, data) => api.post(`/programs/${programId}/apply`, data),
    listForProgram: (programId) => api.get(`/programs/${programId}/applications`),
    select: (appId) => api.post(`/applications/${appId}/select`),
    accept: (appId) => api.post(`/applications/${appId}/accept`),
    reject: (appId) => api.post(`/applications/${appId}/reject`),
    signNda: (appId) => api.post(`/applications/${appId}/sign-nda`, { agreed: true }),
    getNdaDetails: (appId) => api.get(`/applications/${appId}/nda-details`),
    cancelSelection: (appId) => api.post(`/applications/${appId}/cancel-selection`),
    myApplications: () => api.get('/researcher/applications'),
    listAllForOrg: () => api.get('/org/applications'),
    directInvite: (programId, researcherId) => api.post(`/programs/${programId}/direct-invite`, { researcher_id: researcherId }),
    cancelEscrow: (appId) => api.post(`/applications/${appId}/cancel-escrow`),
};

export const triageApi = {
    getQueue: (params) => api.get('/triage/queue', { params }),
    getFinishedReports: (params) => api.get('/triage/finished-reports', { params }),
    review: (reportId, data) => api.post(`/triage/${reportId}/review`, data),
    reviewBug: (reportId, bugId, data) => api.post(`/triage/${reportId}/bugs/${bugId}/review`, data),
    setSeverity: (reportId, data) => api.post(`/triage/${reportId}/set-severity`, data),
    getSimilar: (reportId) => api.get(`/triage/${reportId}/similar`),
    getVpnActivity: (reportId) => api.get(`/triage/reports/${reportId}/vpn-activity`),
    deployAiVerify: (reportId, data) => api.post(`/triage/${reportId}/deploy-ai-verify`, data),
    getAiVerificationForBug: (bugId) => api.get(`/triage/bugs/${bugId}/ai-verification`),
    vpnTest: (bugId) => api.post(`/triage/bugs/${bugId}/vpn-test`),
    // Team management
    getTeamMembers: () => api.get('/triage/team/members'),
    assignReport: (reportId, staffId) => api.patch(`/triage/reports/${reportId}/assign`, { staff_id: staffId }),
    getMyStats: () => api.get('/triage/my-stats'),
    // Messaging
    getMessages: (reportId) => api.get(`/triage/${reportId}/messages`),
    sendMessage: (reportId, data) => api.post(`/triage/${reportId}/messages`, data),
    getDashboardStats: () => api.get('/triage/dashboard-stats'),
    getNotes: (reportId) => api.get(`/triage/${reportId}/notes`),
    addNote: (reportId, data) => api.post(`/triage/${reportId}/notes`, data),
    escalate: (reportId, data) => api.post(`/triage/${reportId}/escalate`, data),
    // NIM AI endpoints
    getExecutiveSummary: (reportId) => api.get(`/triage/${reportId}/executive-summary`),
    getRemediation: (bug_id) => api.get(`/triage/bugs/${bug_id}/remediation`),
    getAiJobStatus: (report_id, engine) => api.get(`/triage/${report_id}/ai-status`, { params: engine ? { engine } : undefined }),
    reAnalyze: (report_id, engine) => api.post(`/triage/${report_id}/re-analyze`, null, { params: engine ? { engine } : undefined }),
};

export const managementApi = {
    getTeams: () => api.get('/management/teams'),
    createTeam: (data) => api.post('/management/teams', data),
    getStaff: () => api.get('/management/staff'),
    updateHierarchy: (staffId, data) => api.patch(`/management/staff/${staffId}/hierarchy`, data),
    updateTeam: (teamId, data) => api.patch(`/management/teams/${teamId}`, data),
    deleteTeam: (teamId) => api.delete(`/management/teams/${teamId}`),
    getTeamPerformance: (teamId) => api.get(`/management/teams/${teamId}/performance`),
    getAuditLogs: (params) => api.get('/management/audit-logs', { params }),
    updateMemberPermission: (staffId, data) => api.patch(`/management/members/${staffId}/permissions`, data),
};

export const reportsApi = {
    create: (data) => api.post('/reports', data),
    list: (params) => api.get('/reports', { params }),
    get: (id) => api.get(`/reports/${id}`),
    lookupByTitle: (title) => api.get('/reports/lookup/by-title', { params: { title } }),
    update: (id, data) => api.patch(`/reports/${id}`, data),
    orgReview: (id, data) => api.patch(`/reports/${id}/org-review`, data),
    getComments: (id) => api.get(`/reports/${id}/comments`),
    uploadAttachment: (reportId, file) => {
        const form = new FormData();
        form.append('file', file);
        return api.post(`/reports/${reportId}/attachments`, form, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
    },
    // B1
    requestEdit: (id, data) => api.post(`/reports/${id}/request-edit`, data),
    // Messaging (researcher side)
    getMessages: (reportId) => api.get(`/reports/${reportId}/messages`),
    sendMessage: (reportId, data) => api.post(`/reports/${reportId}/messages`, data),
    delete: (id) => api.delete(`/reports/${id}`),
    getSimilar: (reportId) => api.get(`/reports/${reportId}/similar`),
    requestDisclosure: (reportId) => api.post(`/reports/${reportId}/request-disclosure`),
    approveDisclosure: (reportId) => api.post(`/reports/${reportId}/approve-disclosure`),
    denyDisclosure: (reportId) => api.post(`/reports/${reportId}/deny-disclosure`),
    exportPdf: (reportId) => api.get(`/reports/${reportId}/export/pdf`, { responseType: 'blob' }),
    checkDuplicate: (data) => api.post('/reports/check-duplicate', data),
    calculateQuality: (reportId) => api.post(`/reports/${reportId}/calculate-quality`),
    // D1: Collaborators
    getCollaborators: (reportId) => api.get(`/reports/${reportId}/collaborators`),
    inviteCollaborator: (reportId, data) => api.post(`/reports/${reportId}/invite-collaborator`, data),
    acceptCollaboration: (reportId, collaboratorId) => api.post(`/reports/${reportId}/collaborators/${collaboratorId}/accept`),
    declineCollaboration: (reportId, collaboratorId) => api.post(`/reports/${reportId}/collaborators/${collaboratorId}/decline`),
    respondCollaborator: (reportId, data) => {
        const action = String(data?.action || '').toUpperCase();
        const collaboratorId = data?.collaborator_id;
        if (!collaboratorId) {
            throw new Error('collaborator_id is required');
        }
        return action === 'ACCEPT'
            ? api.post(`/reports/${reportId}/collaborators/${collaboratorId}/accept`)
            : api.post(`/reports/${reportId}/collaborators/${collaboratorId}/decline`);
    },
    updateBountySplit: (reportId, data) => api.patch(`/reports/${reportId}/bounty-split`, data),
    // Comment stream URL builder (used with EventSource directly)
    getCommentStreamUrl: (reportId, token) => `${api.defaults.baseURL}/reports/${reportId}/comments/stream?token=${token}`,
};

export const paymentsApi = {
    downPayment: (data) => api.post('/payments/down-payment', data),
    finalPayment: (data) => api.post('/payments/final-payment', data),
    getInvoice: (id) => api.get(`/payments/invoices/${id}`),
    reportInvoices: () => api.get('/payments/report-invoices'),

    // Escrow Flow
    pendingEscrows: () => api.get('/payments/pending-escrows'),
    holdEscrow: (data) => api.post('/payments/hold-escrow', data),
};

export const walletApi = {
    get: () => api.get('/wallet'),
    history: (params) => api.get('/wallet/history', { params }),
    withdraw: (data) => api.post('/wallet/withdraw', data),
};

export const chatbotApi = {
    sendClickContext: (data) => api.post('/chatbot/context/click', data),
    getLatestContext: () => api.get('/chatbot/context/latest'),
};

export const reviewsApi = {
    create: (data) => api.post('/reviews', data),
    list: (targetId, params) => api.get(`/reviews/${targetId}`, { params }),
    dispute: (reviewId, reason) => api.post(`/reviews/${reviewId}/dispute`, { reason }),
};

export const disputesApi = {
    resolve: (disputeId, data) => api.patch(`/disputes/${disputeId}/resolve`, data),
};

export const adminApi = {
    getOnlineUsers: () => api.get('/users/online'),
    getStats: (params) => api.get('/admin/stats', { params: typeof params === 'object' ? params : undefined }),
    getDocuments: (params) => api.get('/admin/documents', { params }),
    listDocuments: (params) => api.get('/admin/documents', { params }),
    reviewDocument: (docId, data) => api.patch(`/admin/documents/${docId}`, data),
    verifyDocument: (docId, data) => api.patch(`/admin/documents/${docId}`, data),
    getUsers: (params) => api.get('/admin/users', { params }),
    setUserStatus: (userId, data) => api.patch(`/admin/users/${userId}/status`, data),
    getAuditLogs: (params) => api.get('/admin/audit-logs', { params }),
    getDisputes: (params) => api.get('/admin/disputes', { params }),
    listDisputes: (params) => api.get('/admin/disputes', { params }),
    resolveDispute: (disputeId, data) => api.patch(`/disputes/${disputeId}/resolve`, data),
    getKYCQueue: (params) => api.get('/kyc/admin/queue', { params }),
    getKYCReport: (reportId) => api.get(`/kyc/admin/${reportId}`),
    reviewKYCReport: (reportId, data) => api.post(`/kyc/admin/${reportId}/review`, data),
    retriggerKYCAnalysis: (reportId) => api.post(`/kyc/reports/${reportId}/retrigger`),
    bulkReviewKYC: (reportIds, data) => api.post('/kyc/admin/bulk-review', { report_ids: reportIds, ...data }),
    exportKYC: (status) => api.get('/kyc/admin/export', { params: status ? { status } : {}, responseType: 'blob' }),
    getKycAiHealth: () => api.get('/kyc/health/ai'),
    getAnalytics: (params) => {
        const queryParams = typeof params === 'number' ? { period: params } : (typeof params === 'object' ? params : undefined);
        return api.get('/admin/analytics', { params: queryParams });
    },
    // A1
    getReports: (params) => api.get('/admin/reports', { params }),
    setReportStatus: (id, data) => api.patch(`/admin/reports/${id}/status`, data),
    // A2
    getOrganizations: (params) => api.get('/admin/organizations', { params }),
    // A3
    getFinance: (params) => api.get('/admin/finance', { params }),
    setWithdrawalStatus: (id, data) => api.patch(`/admin/withdrawals/${id}/status`, data),
    // A5
    sendNotification: (data) => api.post('/admin/notify', data),
    // A8
    getHighRiskUsers: (params) => api.get('/admin/users/high-risk', { params }),
    adjustAbuseScore: (id, data) => api.patch(`/admin/users/${id}/abuse-score`, data),
    // B1
    getEditRequests: (params) => api.get('/admin/edit-requests', { params }),
    reviewEditRequest: (id, data) => api.patch(`/admin/edit-requests/${id}`, data),
    // B3
    getAiVerifications: (params) => api.get('/admin/ai-verifications', { params }),
    reviewAiVerification: (id, data) => api.patch(`/admin/ai-verifications/${id}`, data),
    // Support
    getUserDetail: (id) => api.get(`/admin/users/${id}/detail`),
    sendPasswordReset: (id) => api.post(`/admin/users/${id}/send-password-reset`),
    verifyEmail: (id) => api.post(`/admin/users/${id}/verify-email`),
    changeEmail: (id, data) => api.patch(`/admin/users/${id}/email`, data),
    disableMfa: (id) => api.post(`/admin/users/${id}/disable-mfa`),
    removeKyc: (id) => api.delete(`/admin/users/${id}/kyc`),
    deleteUser: (id) => api.delete(`/admin/users/${id}`),
    getAbuseScores: (params) => api.get('/admin/abuse-scores', { params }),
    banUser: (userId, data) => api.post(`/admin/users/${userId}/ban`, data),
    unbanUser: (userId) => api.post(`/admin/users/${userId}/unban`),
    suspendUser: (userId, data) => api.post(`/admin/users/${userId}/suspend`, data),
    // Super Admin
    getStaff: () => api.get('/admin/staff'),
    createStaff: (data) => api.post('/admin/staff', data),
    // Platform AI controls (Super Admin only)
    getAiStatus: () => api.get('/admin/platform/ai-status'),
    setAiStatus: (data) => api.post('/admin/platform/ai-status', data),
    getAiFeatures: () => api.get('/admin/platform/ai-features'),
    setAiFeature: (data) => api.post('/admin/platform/ai-features', data),
    getAiMetrics: () => api.get('/admin/platform/ai-metrics'),
};

export const kycApi = {
    submit: (data) => api.post('/kyc/verify', data),
    getMyStatus: () => api.get('/kyc/me/status'),
    getMySelfieb64: () => api.get('/kyc/me/selfie-b64'),
};

export const testingApi = {
    // Phase 1 — provision & credentials
    setupTesting: (programId) => api.post('/vpn/setup', { program_id: programId }),
    getCredentials: (programId) => api.get(`/programs/${programId}/testing/credentials`),
    // Phase 2 — MFA confirmation
    confirmMfa: (programId, otpCode) => api.post('/vpn/mfa/confirm', { program_id: programId, mfa_code: otpCode }),
    // Phase 3 — device compliance
    submitCompliance: (programId, posture) => api.post('/vpn/compliance', { program_id: programId, ...posture }),
    // Phase 5 — session lifecycle
    sessionConnect: (programId, data) => api.post('/vpn/connect', { program_id: programId, ...data }),
    sessionDisconnect: (programId, data) => api.post('/vpn/disconnect', data),
    // G6 — org activity summary
    getProgramActivity: (programId) => api.get(`/programs/${programId}/activity-summary`),
};

export const adminVpnApi = {
    // Phase 4 — RBAC access matrix
    getRbacMatrix: () => api.get('/admin/vpn/rbac'),
    // Phase 5 — session list & access review
    getSessions: (params) => api.get('/admin/vpn/sessions', { params }),
    getSessionDetail: (sessionId) => api.get(`/admin/vpn/sessions/${sessionId}`),
    getAccessReview: () => api.get('/admin/vpn/access-review'),
    revokeAccess: (id) => api.post(`/admin/vpn/revoke/${id}`),
};

export const hybridVpnApi = {
    setupTesting: (programId) => api.post('/vpn/setup', { program_id: programId }),
    uploadCredential: (data) => api.post('/vpn/credentials', data),
    listCredentials: (programId) => api.get('/vpn/credentials', { params: { program_id: programId } }),
    revokeCredential: (id) => api.patch(`/vpn/credentials/${id}/revoke`),
    requestProvisioning: (data) => api.post('/vpn/provision', data),
    getProvisioning: (programId) => api.get('/vpn/provision', { params: { program_id: programId } }),
    getOrgSessions: (programId, limit = 50) => api.get('/vpn/sessions', { params: { program_id: programId, limit } }),
    getMyAccess: (programId) => api.get('/vpn/my-access', { params: { program_id: programId } }),
    confirmMfa: (programId, otpCode) => api.post('/vpn/mfa/confirm', { program_id: programId, mfa_code: otpCode }),
    submitCompliance: (programId, posture) => api.post('/vpn/compliance', { program_id: programId, ...posture }),
    sessionConnect: (programId, data) => api.post('/vpn/connect', { program_id: programId, ...data }),
    sessionDisconnect: (programId, data) => api.post('/vpn/disconnect', data),
    viewCredential: (id, mfaCode, programId) => api.post(`/vpn/credentials/${id}/view`, { mfa_code: mfaCode, program_id: programId }),
    downloadCredential: (id, programId) => api.post(`/vpn/credentials/${id}/download`, { program_id: programId }, { responseType: 'blob' }),
    listProvisioning: (status) => api.get('/admin/vpn/provisioning', { params: status ? { status } : {} }),
    approveProvisioning: (id) => api.post(`/admin/vpn/provisioning/${id}/approve`),
    rejectProvisioning: (id, reason) => api.post(`/admin/vpn/provisioning/${id}/reject`, { reason }),
    terminateSession: (sessionId) => api.post('/admin/vpn/terminate', { session_id: sessionId }),
    getBillingOverview: () => api.get('/admin/vpn/billing'),
    getHealth: () => api.get('/admin/vpn/health'),
};

export const notificationsApi = {
    list: (limit = 50) => api.get(`/notifications/?limit=${limit}`),
    markRead: (id) => api.patch(`/notifications/${id}/read`),
    markAllRead: () => api.post(`/notifications/read-all`),
};

export const demoApi = {
    analyze: (data) => api.post('/demo/analyze', data),
};
