import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRightLeft, ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import type { AdminUser, OwnershipTransferLog } from '../../types';
import { api } from '../../lib/api';

interface AdminTeamTabProps {
  currentAdmin: AdminUser;
  onProfileUpdated: (admin: AdminUser) => void;
  onOwnershipTransferred: () => void;
}

export function AdminTeamTab({
  currentAdmin,
  onProfileUpdated,
  onOwnershipTransferred,
}: AdminTeamTabProps) {
  const isOwner = currentAdmin.role === 'OWNER';

  const [members, setMembers] = useState<AdminUser[]>([]);
  const [logs, setLogs] = useState<OwnershipTransferLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Profile form
  const [displayName, setDisplayName] = useState(currentAdmin.display_name);
  const [email, setEmail] = useState(currentAdmin.email);
  const [profileCurrentPass, setProfileCurrentPass] = useState('');

  // Change password form
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');

  // Invite form
  const [invName, setInvName] = useState('');
  const [invEmail, setInvEmail] = useState('');
  const [invRole, setInvRole] = useState<'ADMIN' | 'MANAGER'>('ADMIN');
  const [invPass, setInvPass] = useState('');

  // Ownership transfer form
  const [targetEmail, setTargetEmail] = useState('');
  const [targetName, setTargetName] = useState('');
  const [targetPass, setTargetPass] = useState('');
  const [prevAction, setPrevAction] = useState<'demoted' | 'removed'>('demoted');
  const [transferNote, setTransferNote] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [confirmPhrase, setConfirmPhrase] = useState('');

  const loadTeam = async () => {
    setLoading(true);
    try {
      const res = await api.getTeam();
      setMembers(res.members);
      setLogs(res.transferLogs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'টিম তথ্য লোড করা যায়নি');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadTeam();
  }, []);

  const handleUpdateProfile = async (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setError(null);
    try {
      const res = await api.updateProfile({
        displayName,
        email,
        currentPassword: profileCurrentPass || undefined,
      });
      onProfileUpdated(res.admin);
      setProfileCurrentPass('');
      setNotice('প্রোফাইল তথ্য আপডেট হয়েছে।');
      await loadTeam();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'প্রোফাইল আপডেট ব্যর্থ হয়েছে');
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setError(null);
    try {
      const res = await api.changePassword(oldPass, newPass);
      setOldPass('');
      setNewPass('');
      setNotice(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'পাসওয়ার্ড পরিবর্তন ব্যর্থ হয়েছে');
    }
  };

  const handleInvite = async (e: FormEvent) => {
    e.preventDefault();
    if (!isOwner) return;
    setNotice(null);
    setError(null);
    try {
      await api.inviteTeamMember({
        displayName: invName,
        email: invEmail,
        role: invRole,
        password: invPass,
      });
      setInvName('');
      setInvEmail('');
      setInvPass('');
      setNotice('নতুন অ্যাডমিন সদস্য সফলভাবে যুক্ত হয়েছেন।');
      await loadTeam();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'সদস্য যুক্ত করা যায়নি');
    }
  };

  const handleToggleRole = async (m: AdminUser, role: 'ADMIN' | 'MANAGER') => {
    if (!isOwner || m.role === 'OWNER') return;
    await api.updateTeamMember(m.id, { role });
    await loadTeam();
  };

  const handleRemoveMember = async (m: AdminUser) => {
    if (!isOwner || m.role === 'OWNER') return;
    if (!window.confirm(`${m.display_name} (${m.email}) কে রিমুভ করতে চান?`)) return;
    await api.deleteTeamMember(m.id);
    await loadTeam();
  };

  const handleTransferOwnership = async (e: FormEvent) => {
    e.preventDefault();
    if (!isOwner) return;
    setNotice(null);
    setError(null);
    try {
      await api.transferOwnership({
        currentPassword: ownerPassword,
        confirmationPhrase: confirmPhrase,
        targetEmail,
        targetDisplayName: targetName,
        targetPassword: targetPass,
        previousOwnerAction: prevAction,
        note: transferNote,
      });
      setNotice('মালিকানা সফলভাবে হস্তান্তর হয়েছে! অনুগ্রহ করে নতুন ওনার হিসেবে লগইন করুন।');
      setTimeout(() => {
        onOwnershipTransferred();
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'মালিকানা হস্তান্তর ব্যর্থ হয়েছে');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-bold text-[#56351E]">প্রোফাইল, অ্যাডমিন টিম ও মালিকানা হস্তান্তর</h2>
        <p className="text-sm text-[#7A5840]">অ্যাকাউন্ট নিরাপত্তা, টিম ভূমিকা (OWNER / ADMIN / MANAGER) এবং মালিকানা নিয়ন্ত্রণ</p>
      </div>

      {notice && (
        <div className="bg-[#244D35]/10 border border-[#244D35]/30 text-[#244D35] text-sm rounded-lg px-4 py-2.5">
          {notice}
        </div>
      )}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-2.5">
          {error}
        </div>
      )}

      {/* Account Profile & Password */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleUpdateProfile} className="bg-white border border-[#E8D9C5] rounded-xl p-5 space-y-4 text-sm">
          <h3 className="font-bold text-[#56351E] border-b border-[#E8D9C5] pb-2">
            আমার প্রোফাইল ({currentAdmin.role})
          </h3>
          <div>
            <label className="block text-xs font-semibold mb-1">প্রদর্শিত নাম</label>
            <input
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E8D9C5]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">ইমেইল</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E8D9C5]"
            />
          </div>
          {email.toLowerCase() !== currentAdmin.email.toLowerCase() && (
            <div>
              <label className="block text-xs font-semibold mb-1">ইমেইল পরিবর্তনে বর্তমান পাসওয়ার্ড দিন</label>
              <input
                type="password"
                required
                value={profileCurrentPass}
                onChange={(e) => setProfileCurrentPass(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#E8D9C5]"
              />
            </div>
          )}
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#244D35] text-white text-xs font-semibold cursor-pointer"
          >
            প্রোফাইল সেভ করুন
          </button>
        </form>

        <form onSubmit={handleChangePassword} className="bg-white border border-[#E8D9C5] rounded-xl p-5 space-y-4 text-sm">
          <h3 className="font-bold text-[#56351E] border-b border-[#E8D9C5] pb-2">
            পাসওয়ার্ড পরিবর্তন
          </h3>
          <div>
            <label className="block text-xs font-semibold mb-1">বর্তমান পাসওয়ার্ড</label>
            <input
              type="password"
              required
              value={oldPass}
              onChange={(e) => setOldPass(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E8D9C5]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">নতুন পাসওয়ার্ড (সর্বনিম্ন ৮ অক্ষর)</label>
            <input
              type="password"
              required
              minLength={8}
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E8D9C5]"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#56351E] text-white text-xs font-semibold cursor-pointer"
          >
            পাসওয়ার্ড আপডেট করুন
          </button>
        </form>
      </div>

      {/* Team Members Directory */}
      <div className="bg-white border border-[#E8D9C5] rounded-xl p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-[#E8D9C5] pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#244D35]" />
            <h3 className="font-bold text-[#56351E]">অ্যাডমিন টিম সদস্য</h3>
          </div>
          <span className="text-xs text-[#7A5840]">মোট: {members.length} জন</span>
        </div>

        {loading ? (
          <p className="text-sm text-[#7A5840]">লোড হচ্ছে...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FAF0DF]/70 text-xs text-[#7A5840] border-b border-[#E8D9C5]">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">নাম</th>
                  <th className="py-2.5 px-4 font-semibold">ইমেইল</th>
                  <th className="py-2.5 px-4 font-semibold">ভূমিকা (Role)</th>
                  {isOwner && <th className="py-2.5 px-4 font-semibold text-right">অ্যাকশন</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8D9C5]/70">
                {members.map((m) => (
                  <tr key={m.id}>
                    <td className="py-2.5 px-4 font-semibold text-[#56351E]">{m.display_name}</td>
                    <td className="py-2.5 px-4 text-xs text-[#7A5840]">{m.email}</td>
                    <td className="py-2.5 px-4 text-xs font-semibold">
                      {m.role === 'OWNER' ? (
                        <span className="text-[#244D35]">OWNER</span>
                      ) : isOwner ? (
                        <select
                          value={m.role}
                          onChange={(e) => handleToggleRole(m, e.target.value as 'ADMIN' | 'MANAGER')}
                          className="h-8 px-2 rounded border border-[#E8D9C5] bg-white text-xs"
                        >
                          <option value="ADMIN">ADMIN</option>
                          <option value="MANAGER">MANAGER</option>
                        </select>
                      ) : (
                        <span>{m.role}</span>
                      )}
                    </td>
                    {isOwner && (
                      <td className="py-2.5 px-4 text-right">
                        {m.role !== 'OWNER' && (
                          <button
                            type="button"
                            onClick={() => handleRemoveMember(m)}
                            className="p-1.5 rounded border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {isOwner && (
          <form onSubmit={handleInvite} className="pt-4 border-t border-[#E8D9C5] space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#56351E]">
              <UserPlus className="w-4 h-4 text-[#244D35]" />
              <span>নতুন অ্যাডমিন বা ম্যানেজার যুক্ত করুন (শুধুমাত্র ওনার)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs">
              <input
                required
                value={invName}
                onChange={(e) => setInvName(e.target.value)}
                placeholder="নাম"
                className="h-9 px-3 rounded-lg border border-[#E8D9C5]"
              />
              <input
                type="email"
                required
                value={invEmail}
                onChange={(e) => setInvEmail(e.target.value)}
                placeholder="ইমেইল"
                className="h-9 px-3 rounded-lg border border-[#E8D9C5]"
              />
              <select
                value={invRole}
                onChange={(e) => setInvRole(e.target.value as 'ADMIN' | 'MANAGER')}
                className="h-9 px-3 rounded-lg border border-[#E8D9C5] bg-white"
              >
                <option value="ADMIN">ADMIN</option>
                <option value="MANAGER">MANAGER</option>
              </select>
              <input
                type="password"
                required
                minLength={8}
                value={invPass}
                onChange={(e) => setInvPass(e.target.value)}
                placeholder="পাসওয়ার্ড (৮+ অক্ষর)"
                className="h-9 px-3 rounded-lg border border-[#E8D9C5]"
              />
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-[#244D35] text-white font-semibold cursor-pointer"
              >
                যুক্ত করুন
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Ownership Transfer (Owner Only) */}
      {isOwner && (
        <div className="bg-white border border-amber-300 rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-2 border-b border-[#E8D9C5] pb-3">
            <ArrowRightLeft className="w-4 h-4 text-amber-700" />
            <h3 className="font-bold text-[#56351E]">মালিকানা হস্তান্তর (Ownership Transfer)</h3>
          </div>

          <p className="text-xs text-[#7A5840]">
            নতুন ওনারের কাছে পূর্ণ মালিকানা হস্তান্তর করতে বর্তমান ওনারের পাসওয়ার্ড দিয়ে পুনরায় যাচাই করা আবশ্যক।
          </p>

          <form onSubmit={handleTransferOwnership} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold mb-1">নতুন ওনারের ইমেইল *</label>
                <input
                  type="email"
                  required
                  value={targetEmail}
                  onChange={(e) => setTargetEmail(e.target.value)}
                  placeholder="newowner@example.com"
                  className="w-full h-9 px-3 rounded-lg border border-[#E8D9C5]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">নতুন ওনারের নাম (নতুন হলে)</label>
                <input
                  value={targetName}
                  onChange={(e) => setTargetName(e.target.value)}
                  placeholder="Rosh Factory New Owner"
                  className="w-full h-9 px-3 rounded-lg border border-[#E8D9C5]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">নতুন পাসওয়ার্ড (নতুন অ্যাকাউন্ট হলে)</label>
                <input
                  type="password"
                  value={targetPass}
                  onChange={(e) => setTargetPass(e.target.value)}
                  placeholder="ইতিমধ্যে টিমে থাকলে খালি রাখুন"
                  className="w-full h-9 px-3 rounded-lg border border-[#E8D9C5]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold mb-1">পূর্ববর্তী ওনারের অবস্থা</label>
                <select
                  value={prevAction}
                  onChange={(e) => setPrevAction(e.target.value as 'demoted' | 'removed')}
                  className="w-full h-9 px-3 rounded-lg border border-[#E8D9C5] bg-white"
                >
                  <option value="demoted">ADMIN হিসেবে রাখুন (Demote)</option>
                  <option value="removed">টিম থেকে সরিয়ে দিন (Remove)</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">আপনার বর্তমান পাসওয়ার্ড *</label>
                <input
                  type="password"
                  required
                  value={ownerPassword}
                  onChange={(e) => setOwnerPassword(e.target.value)}
                  placeholder="বর্তমান ওনার পাসওয়ার্ড"
                  className="w-full h-9 px-3 rounded-lg border border-[#E8D9C5]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">নিশ্চিত করতে লিখুন: TRANSFER OWNERSHIP *</label>
                <input
                  required
                  value={confirmPhrase}
                  onChange={(e) => setConfirmPhrase(e.target.value)}
                  placeholder="TRANSFER OWNERSHIP"
                  className="w-full h-9 px-3 rounded-lg border border-[#E8D9C5] font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold mb-1">হস্তান্তরের নোট</label>
              <input
                value={transferNote}
                onChange={(e) => setTransferNote(e.target.value)}
                placeholder="ঐচ্ছিক মন্তব্য"
                className="w-full h-9 px-3 rounded-lg border border-[#E8D9C5]"
              />
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white font-semibold cursor-pointer"
            >
              মালিকানা হস্তান্তর নিশ্চিত করুন
            </button>
          </form>

          {logs.length > 0 && (
            <div className="pt-4 border-t border-[#E8D9C5] space-y-2">
              <p className="text-xs font-bold text-[#56351E]">মালিকানা হস্তান্তরের ইতিহাস</p>
              {logs.map((l) => (
                <div key={l.id} className="text-xs bg-[#FAF0DF]/50 border border-[#E8D9C5] rounded-lg px-3 py-2 flex flex-wrap justify-between gap-2">
                  <span>
                    {l.previous_owner_email} → <strong>{l.new_owner_email}</strong> ({l.previous_owner_action})
                  </span>
                  <span className="font-mono-tabular text-[#7A5840]">{l.transferred_at.slice(0, 16)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
