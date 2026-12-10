import { describe, expect, it } from 'vitest';
import { buildCopilotChatPayload } from './CopilotDialog';

// PR #12 review fix 6 — patient data must never be sent to
// /api/copilot/chat. The server endpoint answers 503 by design (owner
// decision D2), and the local synthesis uses the grounding bundle in-app,
// so the request payload carries only the query, history, role, and
// book/reference context.
describe('CopilotDialog chat payload (PR #12 review fix 6)', () => {
  const groundingBundle = {
    referenceContext: 'ref-context',
    notebookSourcesContext: 'verbatim-library-context',
  };

  it('never includes patientContext (no name, MRN, diagnoses, labs, MAR)', () => {
    const payload = buildCopilotChatPayload({
      query: 'renal dose',
      lang: 'en',
      history: [{ role: 'user', text: 'hi' }],
      rolePersona: 'clinical pharmacist',
      groundingBundle,
    });
    expect(payload).not.toHaveProperty('patientContext');
    expect(JSON.stringify(payload)).not.toContain('patientContext');
  });

  it('still carries the query, history, role and reference contexts', () => {
    const payload = buildCopilotChatPayload({
      query: 'renal dose',
      lang: 'ar',
      history: [{ role: 'user', text: 'hi' }],
      rolePersona: 'clinical pharmacist',
      groundingBundle,
    });
    expect(payload).toEqual({
      query: 'renal dose',
      lang: 'ar',
      history: [{ role: 'user', text: 'hi' }],
      rolePersona: 'clinical pharmacist',
      referenceContext: 'ref-context',
      verbatimLibraryContext: 'verbatim-library-context',
    });
  });
});
