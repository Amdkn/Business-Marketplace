import { describe, expect, it } from 'vitest';
import { canRestoreOffice } from './office-resume';
const scope = { userId: 'operator', organizationId: 'ASPACE', workspaceId: 'garden' };
describe('office reload is navigation only', () => {
  it('restores the exact server-verified scope', () => expect(canRestoreOffice(JSON.stringify(scope), scope)).toBe(true));
  it('rejects a different user', () => expect(canRestoreOffice(JSON.stringify(scope), {...scope,userId:'external'})).toBe(false));
  it('rejects a different organization', () => expect(canRestoreOffice(JSON.stringify(scope), {...scope,organizationId:'other'})).toBe(false));
  it('rejects a different workspace', () => expect(canRestoreOffice(JSON.stringify(scope), {...scope,workspaceId:'other'})).toBe(false));
  it('rejects missing or malformed preferences', () => { for(const raw of [null,'{','null','{}']) expect(canRestoreOffice(raw,scope)).toBe(false); });
  it('rejects missing server context', () => expect(canRestoreOffice(JSON.stringify(scope),null)).toBe(false));
});
