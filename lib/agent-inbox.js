import { randomUUID } from 'node:crypto';

export function toPromptMessage(prompt) {
  if (prompt && typeof prompt === 'object' && prompt.role === 'user' && Array.isArray(prompt.content)) {
    return prompt;
  }
  const text = typeof prompt === 'string' ? prompt : String(prompt?.text ?? prompt?.content ?? '');
  if (!text) return null;
  return {
    role: 'user',
    id: randomUUID(),
    content: [{ type: 'text', text }],
    source: { kind: 'user' },
  };
}

export function deliverPrompt(agent, prompt) {
  if (!agent) return null;
  const message = toPromptMessage(prompt);
  if (!message) return null;
  if (typeof agent.steer === 'function') {
    agent.steer(message);
    return 'steer';
  }
  if (typeof agent.followup === 'function') {
    agent.followup(message);
    return 'followup';
  }
  if (typeof agent.send === 'function') {
    agent.send(message, 'next-turn', true);
    return 'send';
  }
  return 'unsupported';
}
