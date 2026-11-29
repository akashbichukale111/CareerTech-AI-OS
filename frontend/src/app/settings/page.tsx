'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Download, LogOut, ShieldAlert, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { ClarityProvider, useClarity } from '@/modules/clarity/ClarityProvider';
import { ProfileProvider, useProfile } from '@/modules/clarity/ProfileContext';
import { ClarityShell } from '@/modules/clarity/ClarityShell';
import { PageHeader } from '@/components/clarity/States';
import { Card } from '@/components/clarity/ui/Card';
import { ConfirmDialog } from '@/components/clarity/ui/ConfirmDialog';
import { toUserMessage } from '@/services/clarity';
import type { UserSessionInfo } from '@/types/clarity';

function SettingsInner() {
  const router = useRouter();
  const { client } = useClarity();
  const { data: profile, signOut } = useProfile();

  const [sessions, setSessions] = useState<UserSessionInfo[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function loadSessions() {
    setLoadingSessions(true);
    try {
      const res = await client.getSessions();
      setSessions(res.sessions);
    } catch {
      setSessions([]);
    } finally {
      setLoadingSessions(false);
    }
  }

  useEffect(() => {
    void loadSessions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleRevoke(id: string) {
    try {
      await client.revokeSession(id);
      toast.success('Session revoked.');
      await loadSessions();
    } catch (err) {
      toast.error(toUserMessage(err));
    }
  }

  async function handleExport() {
    try {
      const data = await client.exportMyData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `careertech-clarity-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Your data export has been downloaded.');
    } catch (err) {
      toast.error(toUserMessage(err));
    }
  }

  async function handleDeleteAccount() {
    try {
      await client.deleteMyAccount();
      try { window.localStorage.removeItem('clarity.access_token'); } catch { /* ignore */ }
      toast.success('Your account and all data have been deleted.');
      router.replace('/');
    } catch (err) {
      toast.error(toUserMessage(err));
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Account Settings & Security"
        description={`Manage active sessions, data export, and privacy controls for ${profile?.displayName ?? 'your account'}.`}
      />

      <Card className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">Active Sessions</h2>
            <p className="text-xs text-mute">Revoke any session you do not recognize.</p>
          </div>
          <button
            type="button"
            onClick={() => void signOut()}
            className="inline-flex items-center gap-2 rounded-full border border-violet-200 bg-white px-4 py-2 text-xs font-semibold text-ink hover:bg-lavender-50"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden /> Sign out
          </button>
        </div>

        {loadingSessions ? (
          <p className="text-sm text-mute">Loading sessions…</p>
        ) : sessions.length === 0 ? (
          <p className="text-sm text-mute">No active cookie sessions recorded.</p>
        ) : (
          <ul className="space-y-2">
            {sessions.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-violet-100 bg-lavender-50/50 px-4 py-3 text-xs">
                <div>
                  <p className="font-semibold text-ink">
                    {s.isCurrent ? 'Current session' : 'Session'} {s.ipAddress ? `· ${s.ipAddress}` : ''}
                  </p>
                  <p className="text-mute">{s.userAgent ?? 'Browser client'}</p>
                </div>
                {!s.isCurrent && (
                  <button
                    type="button"
                    onClick={() => void handleRevoke(s.id)}
                    className="rounded-full border border-rose-200 bg-white px-3 py-1 font-semibold text-rose-700 hover:bg-rose-50"
                  >
                    Revoke
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-ink">Privacy, Data Export &amp; Deletion</h2>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void handleExport()}
            className="inline-flex items-center gap-2 rounded-full border border-violet-200 bg-white px-4 py-2.5 text-sm font-semibold text-ink hover:bg-lavender-50"
          >
            <Download className="h-4 w-4" aria-hidden /> Export my data (JSON)
          </button>
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="inline-flex items-center gap-2 rounded-full border border-rose-300 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-800 hover:bg-rose-100"
          >
            <Trash2 className="h-4 w-4" aria-hidden /> Delete account &amp; data
          </button>
        </div>
        <p className="flex items-center gap-1.5 text-xs text-mute">
          <ShieldAlert className="h-3.5 w-3.5 text-violet-600" aria-hidden />
          Deleting your account permanently removes your profile, assessments, roadmaps, and agent history.
        </p>
      </Card>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete your account?"
        description="This permanently deletes your CareerTech AI OS profile, assessment responses, matches, and roadmaps. This action cannot be undone."
        confirmLabel="Yes, delete my account"
        onConfirm={() => void handleDeleteAccount()}
      />
    </div>
  );
}

export default function SettingsPage() {
  return (
    <ClarityProvider>
      <ProfileProvider>
        <ClarityShell>
          <SettingsInner />
        </ClarityShell>
      </ProfileProvider>
    </ClarityProvider>
  );
}
