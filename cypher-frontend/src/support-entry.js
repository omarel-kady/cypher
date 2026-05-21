import { createChat } from '../vendor/cypher-chat-vendor.es.js';

const webhookUrl = import.meta.env.VITE_CYPHER_AI_WEBHOOK_URL;
const apiBaseUrl = import.meta.env.VITE_API_URL || window.location.origin;
const hasWebhook = !!webhookUrl;
const chatSessionId = new URLSearchParams(window.location.search).get('chat_session_id');
const loadingRoot = document.querySelector('#cypher-support-loading');
const chatRoot = document.querySelector('#cypher-chat');
const fallbackRoot = document.querySelector('#cypher-support-fallback');

const showFallback = (title, body) => {
  loadingRoot?.classList.add('cypher-support-hidden');
  chatRoot?.classList.add('cypher-support-hidden');
  fallbackRoot?.classList.remove('cypher-support-hidden');

  const titleNode = fallbackRoot?.querySelector('.cypher-support-title');
  const bodyNode = fallbackRoot?.querySelector('.cypher-support-body');
  const listNode = fallbackRoot?.querySelector('.cypher-support-list');

  if (titleNode) titleNode.textContent = title;
  if (bodyNode) bodyNode.textContent = body;
  if (listNode) listNode.classList.add('cypher-support-hidden');
};

if (!hasWebhook) {
  loadingRoot?.classList.add('cypher-support-hidden');
  chatRoot?.classList.add('cypher-support-hidden');
  fallbackRoot?.classList.remove('cypher-support-hidden');
} else if (!chatSessionId) {
  showFallback(
    'Cypher AI session could not be initialized',
    'Please reopen Cypher AI from inside your dashboard so the support session can be linked to your authenticated account.'
  );
} else {
  const initChat = async () => {
    let fullName = '';
    try {
      const authData = JSON.parse(sessionStorage.getItem('cypher-auth') || '{}');
      let user = authData.state?.user;
      const token = authData.state?.token;

      if (!user && token) {
        const res = await fetch(`${apiBaseUrl}/users/me`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const userData = await res.json();
          user = userData.data || userData;
        }
      }

      if (user?.full_name) {
        fullName = user.full_name;
      }
    } catch (e) {
      console.error('Error fetching user context:', e);
    }

    createChat({
      webhookUrl,
      sessionId: chatSessionId,
      target: '#cypher-chat',
      mode: 'fullscreen',
      showWelcomeScreen: false,
      loadPreviousSession: false,
      metadata: {
        chat_session_id: chatSessionId,
        access_mode: 'authenticated_support',
        api_base_url: apiBaseUrl,
      },
      allowFileUploads: true,
      allowedFilesMimeTypes: "",
      enableStreaming: false,
      initialMessages: fullName ? [
        `Hi ${fullName}! 👋`,
        'My name is Cypher AI. How can I assist you today?'
      ] : [
        'Hi there! 👋',
        'My name is Cypher AI. How can I assist you today?'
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
  };

  initChat();
}
