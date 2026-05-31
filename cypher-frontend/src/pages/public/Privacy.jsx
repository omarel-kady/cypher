import PublicLayout from '../../layouts/PublicLayout';
import { ScrollReveal } from '../../components/animation';
import useSEO from '../../utils/useSEO';

export default function Privacy() {
    useSEO({
        title: 'Privacy Policy | Cypher Bug Bounty Platform',
        description: 'Privacy policy and data protection guidelines for the Cypher bug bounty and crowdsourced security testing platform.',
        keywords: 'Cypher privacy, vulnerability management platform, crowdsourced security testing, bug bounty program'
    });

    return (
        <PublicLayout>
            <div className="max-w-3xl mx-auto px-4 py-16 text-gray-300">
                <ScrollReveal once={false} distance={24}>
                  <h1 className="text-4xl font-bold text-white mb-2">Privacy Policy</h1>
                  <p className="text-sm text-gray-500 mb-10">Last updated: April 14, 2026</p>
                </ScrollReveal>

                <ScrollReveal once={false}>
                <section className="space-y-8">
                    <div>
                        <h2 className="text-xl font-semibold text-white mb-3">1. Information We Collect</h2>
                        <p>When you register on Cypher, we collect your name, email address, username, and optional phone number. If you submit a KYC verification, we collect identity document images and a selfie solely for identity verification purposes.</p>
                    </div>

                    <div>
                        <h2 className="text-xl font-semibold text-white mb-3">2. How We Use Your Information</h2>
                        <ul className="list-disc list-inside space-y-1">
                            <li>To create and manage your account</li>
                            <li>To verify your identity (KYC) when required</li>
                            <li>To send you security codes and notifications</li>
                            <li>To process bug bounty payouts</li>
                            <li>To comply with applicable laws and regulations</li>
                        </ul>
                    </div>

                    <div>
                        <h2 className="text-xl font-semibold text-white mb-3">3. Phone Number Verification</h2>
                        <p>We use Firebase (by Google) to send one-time verification codes to your phone number for two-factor authentication. Your phone number is stored securely and is never sold or shared with third parties outside of the verification service.</p>
                    </div>

                    <div>
                        <h2 className="text-xl font-semibold text-white mb-3">4. Data Storage and Security</h2>
                        <p>Your data is stored on secure servers hosted by Supabase (PostgreSQL) and Railway. We use industry-standard encryption for data in transit (TLS) and at rest. Access tokens expire and are rotated regularly.</p>
                    </div>

                    <div>
                        <h2 className="text-xl font-semibold text-white mb-3">5. Data Retention</h2>
                        <p>We retain your account data for as long as your account is active. KYC documents are retained as required by applicable regulations. You may request deletion of your account and associated data by contacting us.</p>
                    </div>

                    <div>
                        <h2 className="text-xl font-semibold text-white mb-3">6. Third-Party Services</h2>
                        <p>We use the following third-party services: Firebase (phone authentication), Resend (email delivery), Supabase (database), Railway (hosting), and Google Gemini (document OCR). Each service has its own privacy policy.</p>
                    </div>

                    <div>
                        <h2 className="text-xl font-semibold text-white mb-3">7. Your Rights</h2>
                        <p>You have the right to access, correct, or delete your personal data. To exercise these rights, contact us at the email below.</p>
                    </div>

                    <div>
                        <h2 className="text-xl font-semibold text-white mb-3">8. Contact</h2>
                        <p>For privacy-related inquiries, contact us at: <a href="mailto:privacy@cypherplatfrom.me" className="text-indigo-400 hover:text-indigo-300">privacy@cypherplatfrom.me</a></p>
                    </div>
                </section>
                </ScrollReveal>
            </div>
        </PublicLayout>
    );
}
