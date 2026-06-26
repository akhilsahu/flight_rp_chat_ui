import { useEffect, useState } from 'react';
import { ArrowLeft, Mail, Phone, User as UserIcon } from 'lucide-react';
import { getCurrentUser, supabase } from '../services/auth';

interface ProfilePageProps {
  onClose: () => void;
}

export default function ProfilePage({ onClose }: ProfilePageProps) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadProfile = async () => {
      try {
        setLoading(true);
        const user = await getCurrentUser();

        if (!user) {
          if (isMounted) {
            setError('You need to be logged in to view your profile.');
          }
          return;
        }

        if (!isMounted) return;

        setEmail(user.email ?? '');

        const metadataName =
          (user.user_metadata &&
            (user.user_metadata.full_name ||
              user.user_metadata.name ||
              user.user_metadata.given_name)) ||
          '';

        if (metadataName) {
          setName(metadataName);
        }

        const { data, error: profileError } = await supabase
          .from('profiles')
          .select('name, phone')
          .eq('id', user.id)
          .maybeSingle();

        if (profileError) {
          // Log but don't block the page if profile doesn't exist yet
          // eslint-disable-next-line no-console
          console.error('Error loading profile:', profileError);
        }

        if (data) {
          if (data.name) setName(data.name);
          if (data.phone) setPhone(data.phone);
        }
      } catch (err) {
        // eslint-disable-next-line no-console
        console.error('Failed to load profile:', err);
        if (isMounted) {
          setError('Failed to load profile. Please try again.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadProfile();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const digitsOnly = phone.replace(/\D/g, '');

    if (digitsOnly.length !== 10) {
      setError('Please enter a valid 10 digit phone number.');
      return;
    }

    try {
      setSaving(true);
      const user = await getCurrentUser();

      if (!user) {
        setError('You need to be logged in to save your profile.');
        return;
      }

      const { error: upsertError } = await supabase
        .from('profiles')
        .upsert(
          {
            id: user.id,
            email: user.email,
            name: name.trim(),
            phone: digitsOnly,
          },
          { onConflict: 'id' }
        );

      if (upsertError) {
        // eslint-disable-next-line no-console
        console.error('Failed to save profile:', upsertError);
        setError('Failed to save profile. Please try again.');
        return;
      }

      setSuccess('Profile saved successfully.');
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('Failed to save profile:', err);
      setError('Failed to save profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-2xl mx-auto px-4 py-8">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to search</span>
          </button>

          <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl shadow-slate-900/10 p-6 sm:p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white">
                <UserIcon className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                  Your profile
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Manage your contact details for faster bookings.
                </p>
              </div>
            </div>

            {loading ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">Loading profile...</p>
            ) : (
              <form className="space-y-5" onSubmit={handleSave}>
                {error && (
                  <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-200">
                    {error}
                  </div>
                )}

                {success && (
                  <div className="rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-200">
                    {success}
                  </div>
                )}

                <div className="space-y-1.5">
                  <label
                    htmlFor="email"
                    className="block text-sm font-medium text-slate-700 dark:text-slate-200"
                  >
                    Email
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-3 flex items-center text-slate-400">
                      <Mail className="w-4 h-4" />
                    </span>
                    <input
                      id="email"
                      type="email"
                      value={email}
                      readOnly
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-9 pr-3 py-2 text-sm text-slate-500 dark:text-slate-300 cursor-not-allowed"
                    />
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    This email comes from your Google login and cannot be changed here.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="name"
                    className="block text-sm font-medium text-slate-700 dark:text-slate-200"
                  >
                    Name
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-3 flex items-center text-slate-400">
                      <UserIcon className="w-4 h-4" />
                    </span>
                    <input
                      id="name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="phone"
                    className="block text-sm font-medium text-slate-700 dark:text-slate-200"
                  >
                    Phone number
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-3 flex items-center text-slate-400">
                      <Phone className="w-4 h-4" />
                    </span>
                    <input
                      id="phone"
                      type="tel"
                      inputMode="numeric"
                      maxLength={14}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="10 digit phone number"
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                      required
                    />
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Enter a valid 10 digit mobile number (numbers only).
                  </p>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-600 text-sm font-semibold text-white shadow-md shadow-emerald-500/30 hover:from-emerald-400 hover:to-teal-500 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
                  >
                    {saving ? 'Saving...' : 'Save profile'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

