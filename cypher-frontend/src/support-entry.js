import { createChat } from '../vendor/cypher-chat-vendor.es.js';

const webhookUrl = import.meta.env.VITE_CYPHER_AI_WEBHOOK_URL;
const hasWebhook = !!webhookUrl;
const loadingRoot = document.querySelector('#cypher-support-loading');
const chatRoot = document.querySelector('#cypher-chat');
const fallbackRoot = document.querySelector('#cypher-support-fallback');

if (!hasWebhook) {
  loadingRoot?.classList.add('cypher-support-hidden');
  chatRoot?.classList.add('cypher-support-hidden');
  fallbackRoot?.classList.remove('cypher-support-hidden');
} else {
  createChat({
    webhookUrl,
    target: '#cypher-chat',
    mode: 'fullscreen',
    showWelcomeScreen: false,
    loadPreviousSession: false,
    allowFileUploads: true,
    allowedFilesMimeTypes: "",
    enableStreaming: false,
    initialMessages: [
      'Hi there! 👋',
      'My name is cypher. How can I assist you today?'
    ],
    i18n: {
      en: {
        title: 'Cypher AI',
        subtitle: 'Your intelligent security workspace for faster, clearer decisions.',
        inputPlaceholder: 'How can Cypher AI assist with your security workflow today?',
        footer: '',
        getStarted: 'Start chat'
      }
    }
  });

  requestAnimationFrame(() => {
    loadingRoot?.classList.add('cypher-support-hidden');
  });
}
