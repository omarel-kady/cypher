import PublicLayout from '../../layouts/PublicLayout';
import { ScrollReveal } from '../../components/animation';
import useSEO from '../../utils/useSEO';

export default function Terms() {
    useSEO({
        title: 'Terms & Conditions | Cypher Bug Bounty Platform',
        description: 'Terms of service for researchers and organizations on Cypher, the legal vulnerability disclosure platform.',
        keywords: 'Cypher, responsible disclosure platform, bug bounty program terms, vulnerability disclosure platform'
    });

    return (
        <PublicLayout>
            <div className="max-w-3xl mx-auto px-4 py-16 text-gray-300">
                <ScrollReveal once={false} distance={24}>
                  <h1 className="text-4xl font-bold text-white mb-2">Terms of Service</h1>
                  <p className="text-sm text-gray-500 mb-10">Last updated: April 14, 2026</p>
                </ScrollReveal>

                <ScrollReveal once={false}>
                <section className="space-y-8">
                    <div>
                        <h2 className="text-xl font-semibold text-white mb-3">1. Acceptance of Terms</h2>
                        <p>By accessing or using Cypher ("the Platform"), you agree to be bound by these Terms of Service. If you do not agree, you may not use the Platform.</p>
                    </div>

                    <div>
                        <h2 className="text-xl font-semibold text-white mb-3">2. Eligibility</h2>
                        <p>You must be at least 18 years old to use Cypher. By registering, you confirm that all information you provide is accurate and that you have the legal capacity to enter into these terms.</p>
                    </div>

                    <div>
                        <h2 className="text-xl font-semibold text-white mb-3">3. Researcher Responsibilities</h2>
                        <ul className="list-disc list-inside space-y-1">
                            <li>Only test systems within the explicit scope defined by each program</li>
                            <li>Do not access, modify, or exfiltrate data beyond what is necessary to demonstrate a vulnerability</li>
                            <li>Report vulnerabilities promptly and in good faith</li>
                            <li>Do not publicly disclose vulnerabilities before the organization has had reasonable time to remediate</li>
                        </ul>
                    </div>

                    <div>
                        <h2 className="text-xl font-semibold text-white mb-3">4. Organization Responsibilities</h2>
                        <ul className="list-disc list-inside space-y-1">
                            <li>Define clear and accurate scope boundaries for your programs</li>
                            <li>Respond to valid reports within a reasonable timeframe</li>
                            <li>Honor bounty payments as published in your program policy</li>
                            <li>Not take legal action against researchers acting in good faith within scope</li>
                        </ul>
                    </div>

                    <div>
                        <h2 className="text-xl font-semibold text-white mb-3">5. Prohibited Conduct</h2>
                        <p>You may not use Cypher to conduct attacks outside of authorized program scope, engage in fraud, money laundering, or any activity that violates applicable law.</p>
                    </div>

                    <div>
                        <h2 className="text-xl font-semibold text-white mb-3">6. Payments and Fees</h2>
                        <p>Bounty payments are processed through the Platform's escrow system. Cypher may charge a service fee on transactions. All rewards, escrow holds, invoices, withdrawals, fees, and receipts are legally denominated and settled exclusively in Egyptian Pounds (EGP). All payments are subject to identity verification (KYC) requirements.</p>
                    </div>

                    <div>
                        <h2 className="text-xl font-semibold text-white mb-3">7. Account Termination</h2>
                        <p>Cypher reserves the right to suspend or terminate accounts that violate these terms, engage in fraudulent activity, or pose a risk to other users or the Platform.</p>
                    </div>

                    <div>
                        <h2 className="text-xl font-semibold text-white mb-3">8. Limitation of Liability</h2>
                        <p>The Platform is provided "as is." Cypher is not liable for any indirect, incidental, or consequential damages arising from your use of the Platform.</p>
                    </div>

                    <div>
                        <h2 className="text-xl font-semibold text-white mb-3">9. Changes to Terms</h2>
                        <p>We may update these terms at any time. Continued use of the Platform after changes constitutes acceptance of the revised terms.</p>
                    </div>

                    <div>
                        <h2 className="text-xl font-semibold text-white mb-3">10. Contact</h2>
                        <p>For questions about these terms: <a href="mailto:legal@cypherplatfrom.me" className="text-indigo-400 hover:text-indigo-300">legal@cypherplatfrom.me</a></p>
                    </div>
                </section>
                </ScrollReveal>
            </div>
        </PublicLayout>
    );
}
