# Researcher Portal Manual

## Document Metadata
- **Type:** User & Workflow Manual
- **Tags:** `researcher`, `kyc`, `vpn-access`, `reports`, `wallet`
- **Relationships:** Defines client page routes and backend capabilities for the Researcher user role.
- **Related Links:** [UML](UML.md), [VPN](VPN.md), [REPUTATION](REPUTATION.md)
- **Last Updated:** 2026-05-20

---

## 1. Onboarding & KYC Identity Pipeline

To maintain target integrity and prevent fraud, all researchers must complete the **Know Your Customer (KYC)** pipeline before applying to private programs or connecting to WireGuard VPNs.

### 👤 Onboarding Profile Wizard
*   **Page Route:** `/researcher/onboarding`
*   **Purpose:** Initializes the researcher profile. Here, the researcher enters their public alias, biography, technical skillset categories (Web Apps, Network, Mobile, Reverse Engineering, Cryptography), and links their GitHub or LinkedIn portfolios.

### 🆔 KYC Verification Gate
*   **Page Route:** `/researcher/onboarding/kyc`
*   **Flow Steps:**
    1.  **Identity Documents:** The researcher uploads high-resolution image captures of their government-issued ID (Front and Back).
    2.  **Liveness Verification:** The researcher opens their web camera. The browser loads model weights from `/public/models/` for `face-api.js` (TensorFlow.js). A real-time face liveness scan runs locally to confirm a face is present, aligned, and centered before a photo snapshot can be taken.
    3.  **Extraction (OCR):** When submitted, an async Celery task (`process_kyc_report`) runs the backend `ocr_service.py` (EasyOCR) to extract metadata (Full Name, Date of Birth, and ID Serial Number).
    4.  **Face Matching:** The backend YuNet ONNX model locates the faces in the government ID card and the live webcam selfie. The SFace ONNX model converts them to 128-dimensional vectors and performs a cosine-similarity check.
    5.  **Cross-Validation:** `kyc_service.py` cross-checks the OCR-extracted full name and date of birth against the researcher's registered account profile.
    6.  **Human Gate:** The report goes to `PENDING_ADMIN_REVIEW`. Once an administrator approves, the researcher earns the **Verified Badge** and a permanent **+20% reputation points multiplier**.

---

## 2. Program Application & Handshake Lifecycle

Researchers browse and apply to bug bounty programs through the platform catalog.

```mermaid
graph LR
    A[Browse Programs] --> B[Submit Application]
    B -->|1. Handshake| C[Org Selects Researcher]
    C -->|2. Handshake| D[Researcher Accepts]
    D -->|3. Handshake| E[Sign NDA]
    E --> F[Awaiting Org Escrow Fund]
    F --> G[Status Active & VPN Enabled]
```

### 🤝 The 3-Way Onboarding Handshake
1.  **Application:** The researcher submits an application to a program at `/programs/{id}` containing a tailored cover letter detailing their testing methodologies and experiences.
2.  **Selection:** The organization reviews applications and transitions selected candidates to `SELECTED` status.
3.  **Handshake Acceptance:** The researcher receives a notification and navigates to `/researcher/applications` to accept the invitation.
4.  **NDA execution:** The researcher signs the legal Non-Disclosure Agreement (NDA) on-screen, locking the record.
5.  **Activation:** Once the organization funds the escrow account balance for that researcher slot, the researcher's status becomes `ACTIVE`, and the VPN setup panel unlocks.

---

## 3. VPN Provisioning & Compliance Setup

Target infrastructure for private programs is accessed strictly through a split-tunnel WireGuard VPN.

*   **Page Route:** `/researcher/programs/{id}/vpn`
*   **Setup Phases:**
    1.  **Credential Setup:** Click **Provision Credentials** to request sub-net parameters from `vpn_service.py`. The backend assigns a unique peer IP from the `10.100.0.0/16` pool and issues a custom username/password.
    2.  **VPN Target 2FA:** A TOTP secret and QR code URI are displayed. The researcher must scan this URI into their Authenticator app (e.g., Google Authenticator) and enter a valid OTP code to verify MFA.
    3.  **Posture Compliance:** The researcher submits their local machine compliance configuration details:
        *   Disk Encryption: Active (BitLocker/FileVault).
        *   OS Update: Active (Patched within last 30 days).
        *   Antivirus Engine: Running.
        *   Firewall: Enabled.
    4.  **Configuration Download:** Once MFA and Posture Checks pass, the researcher can download their personalized WireGuard configuration file (`cypher-vpn.conf`) and connect.

---

## 4. Vulnerability Reporting & File Rules

*   **Page Route:** `/researcher/reports/new`
*   **Submission Details:**
    *   **Core Fields:** Bug Title, Vulnerability Type, Severity, CVSS 3.1 self-assessment, vulnerable endpoint/parameter, step-by-step reproduction steps, proof of concept, impact analysis, and remediation recommendations.
    *   **Scope validation:** The target asset is validated against the program's defined in-scope assets (`SCOPE` tables) in `reports_service.py` to prevent out-of-scope submissions.
    *   **Evidence Files (Attachments):**
        *   Allowed types: Images (`.png`, `.jpg`, `.jpeg`, `.gif`) and PDF documents (`.pdf`).
        *   File type validation is enforced on the backend via `python-magic` checking binary file signatures, rather than relying on extension headers.
        *   PDF payloads are restricted in size (Max 5MB) and parsed to filter potential malicious attachment exploits.

---

## 5. Wallet, Leaderboard & Earnings

### 💳 Wallet & Withdrawals
*   **Page Route:** `/researcher/wallet`
*   **Balance Ledger:** The wallet balance is derived in real-time from the database double-entry ledger (`ledger_entry` records). Balance tampering is prevented because values are computed dynamically.
*   **Withdrawal Requests:** Researchers request withdrawals by entering:
    *   Payout Method: Bank Wire (IBAN/SWIFT) or Cryptocurrency Address (USDT-TRC20).
    *   Amount: Specified in USD.
    *   Process: Submitting a request creates a `WITHDRAWAL` record (status `PENDING`). The amount is immediately debited from the ledger. An admin reviews the request, executes the transaction, and marks it `COMPLETED`. If rejected, the balance is credited back.

### 🏆 Gamification & Leaderboard
*   **Page Route:** `/researcher/leaderboard`
*   **Score tracking:** Displays researcher rankings based on their current points score. Details on calculations are located in [REPUTATION.md](REPUTATION.md).
*   **Badge Tiers:**
    *   **Bronze:** 0 - 250 points.
    *   **Silver:** 251 - 500 points.
    *   **Gold:** 501 - 1000 points.
    *   **Platinum:** 1001+ points.

---

## 6. Feedback, Ratings & Reviews

*   **Page Route:** `/researcher/reviews`
*   **Rating Mechanism:** Once a vulnerability report is accepted and paid (`status = RESOLVED`), the researcher can submit a rating (1 to 5 Stars) and write a review about their experience with the organization.
*   **Disputes:** If the organization believes the review is retaliatory or unfair, they can trigger a dispute. The rating is excluded from the organization's public average star rating until an admin completes a manual review.
