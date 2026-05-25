# 🧭 Cypher Platform Navigation (Exhaustive List)

## Document Metadata
- **Type:** Documentation
- **Tags:** `documentation`, `navigation`, `cypher`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-23


This document provides direct links to **every page** within the Cypher platform. Ensure your local development server is running (`npm run dev`) at **http://localhost:5173**.

---

## 🧬 1. Researcher Section
Pages for security researchers to find work, submit reports, and track earnings.

| Page Name | Direct Link | Description |
| :--- | :--- | :--- |
| **Home Page (Researcher)** | [Visit Home](http://localhost:5173/) | Main landing page |
| **Researcher Dashboard** | [Go to Dashboard](http://localhost:5173/researcher/dashboard) | Overview of activity, stats, and reports |
| **Onboarding Wizard** | [Start Onboarding](http://localhost:5173/researcher/onboarding) | KYC and profile setup for researchers |
| **Program Directory** | [Explore Programs](http://localhost:5173/programs) | Browse all active bug bounty programs |
| **Program Detail** | [View Example Program](http://localhost:5173/programs/1) | Specific program rules and scope |
| **My Applications** | [View Applications](http://localhost:5173/researcher/applications) | Track program invitations and approvals |
| **NDA Review Page** | [Open NDA Flow](http://localhost:5173/researcher/applications/1/nda) | Full-page legal review and signature step for accepted applications |
| **My Reports** | [View Reports](http://localhost:5173/researcher/reports) | History of all submitted vulnerabilities |
| **Submit New Report** | [Submit Vulnerability](http://localhost:5173/researcher/reports/new) | Vulnerability submission form |
| **Report Details** | [View Example Report](http://localhost:5173/researcher/reports/1) | Status updates and chat for a specific report |
| **Researcher Wallet** | [Open Wallet](http://localhost:5173/researcher/wallet) | Balance, transactions, and withdrawal |
| **VPN Environment** | [Connect to VPN](http://localhost:5173/researcher/vpn) | Virtual testing lab and credentials |
| **Leaderboard** | [View Leaderboard](http://localhost:5173/researcher/leaderboard) | Top researchers by rank and points |

*Last updated: 2026-05-23*
| **Reviews & Disputes** | [Reviews Center](http://localhost:5173/researcher/reviews) | Manage ratings and open disputes |
| **Researcher Settings** | [Account Settings](http://localhost:5173/researcher/settings) | Profile, security, and preferences |
| **Notifications** | [My Notifications](http://localhost:5173/researcher/notifications) | System alerts and message center |

---

## 🏢 2. Organization Section
Pages for companies to manage their bounty programs and review security researcher submissions.

| Page Name | Direct Link | Description |
| :--- | :--- | :--- |
| **Org Dashboard** | [Go to Dashboard](http://localhost:5173/org/dashboard) | Enterprise oversight and security posture |
| **Org Onboarding** | [Complete Setup](http://localhost:5173/org/onboarding) | Company verification and setup |
| **Team Management** | [Manage Team](http://localhost:5173/org/team) | Invite and manage internal security staff |
| **Program Management** | [Manage Programs](http://localhost:5173/org/programs) | List of all company bounty programs |
| **Create New Program** | [Launch Program](http://localhost:5173/org/programs/create) | Program builder and scope editor |
| **Program Detail (Org)** | [View Example Program](http://localhost:5173/org/programs/1) | Organization view of a program |
| **Program Activity** | [Program Activity](http://localhost:5173/org/programs/1/activity) | Timeline of program events |
| **Program Analytics** | [Program Analytics](http://localhost:5173/org/programs/1/analytics) | Deep dive into program performance |
| **Review Submissions** | [Review Reports](http://localhost:5173/org/reports) | Triage and reward vulnerability reports |
| **Researcher Applications** | [View Applications](http://localhost:5173/org/applications) | Approve/Reject researcher access |
| **Documents & KYC** | [Org Documents](http://localhost:5173/org/documents) | Legal filings and verification docs |
| **Organization Wallet** | [Org Wallet](http://localhost:5173/org/wallet) | Company balance and funding |
| **Payment History** | [Billing & Payments](http://localhost:5173/org/payments) | Invoices and bounty payout history |
| **Escrow Authorization** | [Authorize Pending Escrow](http://localhost:5173/org/payments/escrow/1) | Full-page Visa funding and OTP authorization flow |
| **Company Profile** | [Edit Profile](http://localhost:5173/org/profile) | Public-facing company information |
| **Reviews & Disputes** | [Dispute Center](http://localhost:5173/org/reviews) | Handle researcher rating disputes |
| **Settings** | [Org Settings](http://localhost:5173/org/settings) | Org-wide security and configs |
| **Notifications** | [Org Notifications](http://localhost:5173/org/notifications) | Enterprise alerts |

---

## 🛡️ 3. Admin Section
Platform-wide administrative controls and operational monitoring.

| Page Name | Direct Link | Description |
| :--- | :--- | :--- |
| **Admin Dashboard** | [Go to Dashboard](http://localhost:5173/admin/dashboard) | Master platform overview |
| **Command Center (NOC)** | [System Status](http://localhost:5173/admin/command-center) | Real-time platform health monitoring |
| **User Management** | [Manage Users](http://localhost:5173/admin/users) | Admin control over all user accounts |
| **Organization Management** | [Manage Orgs](http://localhost:5173/admin/organizations) | Oversight of company accounts |
| **Report Oversight** | [Global Reports](http://localhost:5173/admin/reports) | Monitor all submissions platform-wide |
| **Finance Oversight** | [Platform Finance](http://localhost:5173/admin/finance) | Revenue and escrow monitoring |
| **Audit Logs** | [View System Logs](http://localhost:5173/admin/audit-logs) | Detailed security and action logs |
| **Dispute Center** | [Resolve Disputes](http://localhost:5173/admin/disputes) | Final authority on report disputes |
| **VPN Infrastructure** | [VPN Monitor](http://localhost:5173/admin/vpn) | Researcher testing environment monitor |
| **Abuse Management** | [Abuse Controls](http://localhost:5173/admin/abuse) | Fraud detection and banning tools |
| **Admin Management** | [Admin Roles](http://localhost:5173/admin/management) | Manage other administrator accounts |
| **Support Center** | [Support Tickets](http://localhost:5173/admin/support) | Internal helpdesk for users |
| **Global Settings** | [System Settings](http://localhost:5173/admin/settings) | Platform-wide configuration |
| **Admin Notifications** | [Admin Alerts](http://localhost:5173/admin/notifications) | High-priority platform alerts |

---

## 🔍 4. Triage Section (Triagers/Staff)
Specialized workflow for the triage team to verify and validate vulnerability reports.

| Page Name | Direct Link | Description |
| :--- | :--- | :--- |
| **Triage Dashboard** | [Go to Dashboard](http://localhost:5173/triage/dashboard) | Personal triage activity overview |
| **Verification Queue** | [Open Queue](http://localhost:5173/triage/queue) | Active list of reports pending validation |
| **Report Detail (Triage)** | [Review Report Example](http://localhost:5173/triage/reports/1) | Expert review interface for reports |
| **AI Triage Logs** | [View AI Analysis](http://localhost:5173/triage/ai-logs) | Logs of AI-assisted vulnerability scoring |
| **Team Performance** | [My Stats](http://localhost:5173/triage/performance) | Individual triager efficiency metrics |
| **Triage Team Load** | [Team Overview](http://localhost:5173/triage/team) | Resource management for triage staff |
| **Triage Settings** | [Triage Settings](http://localhost:5173/triage/settings) | Triage workflow preferences |
| **Triage Notifications** | [Triage Alerts](http://localhost:5173/triage/notifications) | New submission alerts |

---

## 🌐 5. Public & Auth Section
General pages, discovery, and authentication flows.

| Page Name | Direct Link | Description |
| :--- | :--- | :--- |
| **Main Landing Page** | [Visit Home](http://localhost:5173/) | Global entry point |
| **Login** | [Sign In](http://localhost:5173/login) | Authentication gateway |
| **Register** | [Sign Up](http://localhost:5173/register) | Account creation |
| **MFA Authentication** | [MFA Entry](http://localhost:5173/mfa) | Multi-factor login |
| **Forgot Password** | [Reset Form](http://localhost:5173/forgot-password) | Recovery request |
| **Reset Password** | [New Password](http://localhost:5173/reset-password) | Password update page |
| **Verify Email** | [Verification](http://localhost:5173/verify-email) | Email confirmation flow |
| **Explore Platform** | [Browse](http://localhost:5173/explore) | Public overview of capabilities |
| **Explore Researcher** | [Researcher Info](http://localhost:5173/explore/researcher) | Info for security professionals |
| **Explore Org** | [Organization Info](http://localhost:5173/explore/organization) | Info for corporate security teams |
| **Intelligence Feed** | [Cyber Intelligence](http://localhost:5173/intelligence) | Public threat intelligence feed |
| **Researcher Profile** | [Researcher Example Profile](http://localhost:5173/researchers/1) | Public profile of a researcher |
| **FAQ** | [Help Center](http://localhost:5173/faq) | Frequently Asked Questions |
| **About Us** | [Our Mission](http://localhost:5173/about) | Team and platform history |
| **Privacy Policy** | [View Privacy](http://localhost:5173/privacy) | Data handling policies |
| **Terms of Service** | [Terms](http://localhost:5173/terms) | Legal agreement |
