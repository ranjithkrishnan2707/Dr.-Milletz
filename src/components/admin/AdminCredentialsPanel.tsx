"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

interface AdminCredentialsPanelProps {
  adminEmail: string;
  onCredentialsUpdated: (email: string) => void;
}

interface AdminAccount {
  id: string;
  email: string;
  isCurrent: boolean;
  isBootstrap: boolean;
}

export function AdminCredentialsPanel({
  adminEmail,
  onCredentialsUpdated,
}: AdminCredentialsPanelProps) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [email, setEmail] = useState(adminEmail);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [accounts, setAccounts] = useState<AdminAccount[]>([]);
  const [accountsLoading, setAccountsLoading] = useState(true);
  const [accountError, setAccountError] = useState<string | null>(null);
  const [accountMessage, setAccountMessage] = useState<string | null>(null);
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [newAdminPassword, setNewAdminPassword] = useState("");
  const [confirmAdminPassword, setConfirmAdminPassword] = useState("");
  const [createCurrentPassword, setCreateCurrentPassword] = useState("");
  const [creating, setCreating] = useState(false);
  const [deletingAccountId, setDeletingAccountId] = useState<string | null>(null);
  const [deleteCurrentPassword, setDeleteCurrentPassword] = useState("");
  const [deleting, setDeleting] = useState(false);

  const loadAccounts = useCallback(async () => {
    setAccountsLoading(true);
    setAccountError(null);
    try {
      const response = await fetch("/api/admin/credentials/accounts");
      const result = (await response.json()) as {
        accounts?: AdminAccount[];
        error?: string;
      };
      if (!response.ok || !result.accounts) {
        throw new Error(result.error ?? "Unable to load registered admins.");
      }
      setAccounts(result.accounts);
    } catch (error) {
      setAccountError(
        error instanceof Error ? error.message : "Unable to load registered admins."
      );
    } finally {
      setAccountsLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(loadAccounts);
  }, [loadAccounts]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setErrorMessage(null);

    if (newPassword && newPassword !== confirmPassword) {
      setErrorMessage("New password and confirmation do not match.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/admin/credentials", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          email,
          ...(newPassword ? { newPassword } : {}),
        }),
      });
      const result = (await response.json()) as {
        email?: string;
        error?: string;
      };
      if (!response.ok || !result.email) {
        throw new Error(result.error ?? "Unable to update admin credentials.");
      }

      onCredentialsUpdated(result.email);
      setEmail(result.email);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setMessage(
        "Admin login updated. Other active sessions have been signed out."
      );
      await loadAccounts();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to update admin credentials."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAccountError(null);
    setAccountMessage(null);

    if (newAdminPassword !== confirmAdminPassword) {
      setAccountError("New admin password and confirmation do not match.");
      return;
    }

    setCreating(true);
    try {
      const response = await fetch("/api/admin/credentials/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: createCurrentPassword,
          email: newAdminEmail,
          password: newAdminPassword,
        }),
      });
      const result = (await response.json()) as {
        account?: AdminAccount;
        error?: string;
      };
      if (!response.ok || !result.account) {
        throw new Error(result.error ?? "Unable to add admin account.");
      }

      setNewAdminEmail("");
      setNewAdminPassword("");
      setConfirmAdminPassword("");
      setCreateCurrentPassword("");
      setAccountMessage(`${result.account.email} was added as an admin.`);
      await loadAccounts();
    } catch (error) {
      setAccountError(
        error instanceof Error ? error.message : "Unable to add admin account."
      );
    } finally {
      setCreating(false);
    }
  }

  async function handleDeleteAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!deletingAccountId) return;

    setAccountError(null);
    setAccountMessage(null);
    setDeleting(true);
    try {
      const response = await fetch("/api/admin/credentials/accounts", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: deleteCurrentPassword,
          id: deletingAccountId,
        }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(result.error ?? "Unable to delete admin account.");
      }

      setDeletingAccountId(null);
      setDeleteCurrentPassword("");
      setAccountMessage("Admin account deleted. Its active sessions are revoked.");
      await loadAccounts();
    } catch (error) {
      setAccountError(
        error instanceof Error ? error.message : "Unable to delete admin account."
      );
    } finally {
      setDeleting(false);
    }
  }

  const hasSavedAccount = accounts.some((account) => !account.isBootstrap);

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-beige-border bg-card-white p-6"
      >
        <div>
          <h2 className="font-serif text-xl font-bold text-dark-green">
            Admin Login &amp; Password
          </h2>
          <p className="mt-1 text-sm text-dark-green/70">
            Verify your current password before changing your admin email or
            password. Leave the new password blank to keep it unchanged.
          </p>
        </div>

        {message && (
          <p
            role="status"
            className="rounded-xl border border-deep-green/20 bg-deep-green/5 px-4 py-2 text-sm text-deep-green"
          >
            {message}
          </p>
        )}
        {errorMessage && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700"
          >
            {errorMessage}
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label
              htmlFor="admin-current-password"
              className="block text-xs font-semibold uppercase tracking-wider text-dark-green/70"
            >
              Current Password
            </label>
            <input
              id="admin-current-password"
              type="password"
              autoComplete="current-password"
              required
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              className="mt-1 w-full rounded-xl border border-beige-border px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label
              htmlFor="admin-new-email"
              className="block text-xs font-semibold uppercase tracking-wider text-dark-green/70"
            >
              Admin Email
            </label>
            <input
              id="admin-new-email"
              type="email"
              autoComplete="email"
              required
              maxLength={160}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-1 w-full rounded-xl border border-beige-border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="admin-new-password"
              className="block text-xs font-semibold uppercase tracking-wider text-dark-green/70"
            >
              New Password
            </label>
            <input
              id="admin-new-password"
              type="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={128}
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              placeholder="At least 12 characters"
              className="mt-1 w-full rounded-xl border border-beige-border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="admin-confirm-password"
              className="block text-xs font-semibold uppercase tracking-wider text-dark-green/70"
            >
              Confirm New Password
            </label>
            <input
              id="admin-confirm-password"
              type="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={128}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Re-enter new password"
              className="mt-1 w-full rounded-xl border border-beige-border px-3 py-2 text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="rounded-full bg-deep-green px-6 py-2.5 text-sm font-semibold text-warm-ivory hover:bg-deep-green-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? "Updating..." : "Update Admin Credentials"}
        </button>
      </form>

      <section className="space-y-5 rounded-2xl border border-beige-border bg-card-white p-6">
        <div>
          <h2 className="font-serif text-xl font-bold text-dark-green">
            Registered Admin Emails
          </h2>
          <p className="mt-1 text-sm text-dark-green/70">
            Add separate logins for admins. You can remove another admin after
            confirming your current password; your own and the final admin
            account cannot be deleted.
          </p>
        </div>

        {accountMessage && (
          <p
            role="status"
            className="rounded-xl border border-deep-green/20 bg-deep-green/5 px-4 py-2 text-sm text-deep-green"
          >
            {accountMessage}
          </p>
        )}
        {accountError && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700"
          >
            {accountError}
          </p>
        )}

        <ul className="divide-y divide-natural-beige rounded-xl border border-beige-border">
          {accountsLoading && (
            <li className="px-4 py-3 text-sm text-dark-green/60">
              Loading registered emails...
            </li>
          )}
          {!accountsLoading && accounts.length === 0 && (
            <li className="px-4 py-3 text-sm text-dark-green/60">
              No admin emails are registered yet.
            </li>
          )}
          {!accountsLoading &&
            accounts.map((account) => (
              <li
                key={account.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div>
                  <p className="break-all text-sm font-semibold text-dark-green">
                    {account.email}
                  </p>
                  <p className="text-xs text-dark-green/60">
                    {account.isCurrent
                      ? "Signed-in account"
                      : account.isBootstrap
                        ? "Bootstrap login"
                        : "Admin account"}
                  </p>
                </div>
                {!account.isCurrent && !account.isBootstrap && (
                  <button
                    type="button"
                    onClick={() => {
                      setDeletingAccountId(account.id);
                      setDeleteCurrentPassword("");
                      setAccountError(null);
                    }}
                    className="rounded-full border border-red-200 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    Delete
                  </button>
                )}
              </li>
            ))}
        </ul>

        {deletingAccountId && (
          <form
            onSubmit={handleDeleteAccount}
            className="space-y-3 rounded-xl border border-red-200 bg-red-50/60 p-4"
          >
            <p className="text-sm font-semibold text-dark-green">
              Confirm removal of{" "}
              {accounts.find((account) => account.id === deletingAccountId)?.email}
            </p>
            <label
              htmlFor="admin-delete-current-password"
              className="block text-xs font-semibold uppercase tracking-wider text-dark-green/70"
            >
              Your Current Password
            </label>
            <input
              id="admin-delete-current-password"
              type="password"
              autoComplete="current-password"
              required
              value={deleteCurrentPassword}
              onChange={(event) => setDeleteCurrentPassword(event.target.value)}
              className="w-full rounded-xl border border-beige-border px-3 py-2 text-sm"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={deleting}
                className="rounded-full bg-red-700 px-5 py-2 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Confirm Delete"}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeletingAccountId(null)}
                className="rounded-full border border-beige-border px-5 py-2 text-xs font-semibold text-dark-green disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <form onSubmit={handleCreateAccount} className="space-y-4 border-t border-beige-border pt-5">
          <h3 className="font-serif text-lg font-bold text-dark-green">
            Add Admin
          </h3>
          {!hasSavedAccount && (
            <p className="rounded-xl border border-muted-gold/50 bg-muted-gold-soft px-4 py-3 text-sm text-muted-gold-dark">
              Save your admin credentials above before adding another admin.
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="new-admin-email"
                className="block text-xs font-semibold uppercase tracking-wider text-dark-green/70"
              >
                New Admin Email
              </label>
              <input
                id="new-admin-email"
                type="email"
                autoComplete="off"
                required
                maxLength={160}
                value={newAdminEmail}
                onChange={(event) => setNewAdminEmail(event.target.value)}
                disabled={!hasSavedAccount || creating}
                className="mt-1 w-full rounded-xl border border-beige-border px-3 py-2 text-sm disabled:bg-warm-ivory/50"
              />
            </div>
            <div>
              <label
                htmlFor="new-admin-password"
                className="block text-xs font-semibold uppercase tracking-wider text-dark-green/70"
              >
                Temporary Password
              </label>
              <input
                id="new-admin-password"
                type="password"
                autoComplete="new-password"
                minLength={12}
                maxLength={128}
                required
                value={newAdminPassword}
                onChange={(event) => setNewAdminPassword(event.target.value)}
                disabled={!hasSavedAccount || creating}
                className="mt-1 w-full rounded-xl border border-beige-border px-3 py-2 text-sm disabled:bg-warm-ivory/50"
              />
            </div>
            <div>
              <label
                htmlFor="confirm-new-admin-password"
                className="block text-xs font-semibold uppercase tracking-wider text-dark-green/70"
              >
                Confirm Password
              </label>
              <input
                id="confirm-new-admin-password"
                type="password"
                autoComplete="new-password"
                minLength={12}
                maxLength={128}
                required
                value={confirmAdminPassword}
                onChange={(event) =>
                  setConfirmAdminPassword(event.target.value)
                }
                disabled={!hasSavedAccount || creating}
                className="mt-1 w-full rounded-xl border border-beige-border px-3 py-2 text-sm disabled:bg-warm-ivory/50"
              />
            </div>
            <div className="sm:col-span-2">
              <label
                htmlFor="new-admin-current-password"
                className="block text-xs font-semibold uppercase tracking-wider text-dark-green/70"
              >
                Your Current Password
              </label>
              <input
                id="new-admin-current-password"
                type="password"
                autoComplete="current-password"
                required
                value={createCurrentPassword}
                onChange={(event) =>
                  setCreateCurrentPassword(event.target.value)
                }
                disabled={!hasSavedAccount || creating}
                className="mt-1 w-full rounded-xl border border-beige-border px-3 py-2 text-sm disabled:bg-warm-ivory/50"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={!hasSavedAccount || creating}
            className="rounded-full bg-deep-green px-6 py-2.5 text-sm font-semibold text-warm-ivory hover:bg-deep-green-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {creating ? "Adding..." : "Add Admin Account"}
          </button>
        </form>
      </section>
    </div>
  );
}
