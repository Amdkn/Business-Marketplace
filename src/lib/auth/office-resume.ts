/** Navigation preference, never a source of authorization. All fields must
 * match a freshly verified, unique server workspace before restoring Office. */
export interface OfficeScope {
  userId: string;
  organizationId: string;
  workspaceId: string;
}
export function canRestoreOffice(raw: string | null, verified: OfficeScope | null): boolean {
  if (!raw || !verified || !verified.userId || !verified.organizationId || !verified.workspaceId) return false;
  try {
    const saved = JSON.parse(raw) as Partial<OfficeScope> | null;
    return !!saved && saved.userId === verified.userId && saved.organizationId === verified.organizationId && saved.workspaceId === verified.workspaceId;
  } catch { return false; }
}
