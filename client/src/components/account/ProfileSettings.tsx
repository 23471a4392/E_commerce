import React, { useState } from 'react';
import { KeyRound, Save, UserCheck } from 'lucide-react';
import type { User } from '../../../../shared/types';
import { ValidationUtils } from '../../../../shared/utils/validation';
import { useAuth, useToast } from '../../context';
import { authService } from '../../services';
import { Button } from '../ui';

export function ProfileSettings({ user }: { user: User }): React.ReactElement {
  const { updateProfile } = useAuth();
  const { success, error } = useToast();

  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone || '');
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      error('Invalid name', 'Display name must be at least 2 characters.');
      return;
    }
    if (phone.trim() && !ValidationUtils.isValidPhone(phone)) {
      error('Invalid phone number', 'Enter a valid phone number or leave blank.');
      return;
    }

    setSavingProfile(true);
    try {
      await updateProfile({
        name: name.trim(),
        phone: phone.trim() || undefined,
        avatarUrl: avatarUrl.trim() || undefined,
      });
      success('Profile saved', 'Your account details have been updated.');
    } catch (err) {
      error('Update failed', err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || newPassword.length < 8) {
      error('Invalid password', 'Enter current password and a new password (8+ chars).');
      return;
    }

    setSavingPassword(true);
    try {
      await authService.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      success('Password updated', 'Your credentials have been rotated cleanly.');
    } catch (err) {
      error('Password change failed', err instanceof Error ? err.message : 'Check current password.');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleSaveProfile}
        className="rounded-2xl border border-gray-200 bg-white p-6 space-y-5"
      >
        <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
          <UserCheck className="h-5 w-5 text-brand-600" aria-hidden="true" />
          <h2 className="text-lg font-bold text-gray-900">Personal Information</h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="prof-name" className="block text-xs font-semibold text-gray-700 mb-1">
              Full Name
            </label>
            <input
              id="prof-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="prof-email" className="block text-xs font-semibold text-gray-700 mb-1">
              Email Address
            </label>
            <input
              id="prof-email"
              type="email"
              value={user.email}
              disabled
              className="w-full rounded-lg border border-gray-200 bg-gray-100 px-3 py-2 text-sm text-gray-500"
            />
          </div>

          <div>
            <label htmlFor="prof-phone" className="block text-xs font-semibold text-gray-700 mb-1">
              Phone Number
            </label>
            <input
              id="prof-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 (415) 555-0199"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="prof-avatar" className="block text-xs font-semibold text-gray-700 mb-1">
              Avatar Image URL
            </label>
            <input
              id="prof-avatar"
              type="url"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <Button type="submit" isLoading={savingProfile}>
          <Save className="h-4 w-4" aria-hidden="true" />
          Save Changes
        </Button>
      </form>

      <form
        onSubmit={handleChangePassword}
        className="rounded-2xl border border-gray-200 bg-white p-6 space-y-5"
      >
        <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
          <KeyRound className="h-5 w-5 text-brand-600" aria-hidden="true" />
          <h2 className="text-lg font-bold text-gray-900">Security &amp; Password</h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="sec-current-pw" className="block text-xs font-semibold text-gray-700 mb-1">
              Current Password
            </label>
            <input
              id="sec-current-pw"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="sec-new-pw" className="block text-xs font-semibold text-gray-700 mb-1">
              New Password (8+ chars)
            </label>
            <input
              id="sec-new-pw"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <Button type="submit" variant="outline" isLoading={savingPassword}>
          Update Password
        </Button>
      </form>
    </div>
  );
}
