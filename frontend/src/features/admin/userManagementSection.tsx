import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { Edit3, Eye, EyeOff, Search, Trash2, UserCheck, UserX } from 'lucide-react';
import { authService } from '@/services/authService';
import { useAuth } from '@/context/authContext';
import { useLibrary } from '@/context/libraryContext';
import { useLanguage } from '@/context/languageContext';
import { isDemoAccountEmail } from '@/lib/constants';
import { formatDateID } from '@/lib/utils';
import type { User, UserRole } from '@/types/library';
import Card from '@/components/ui/card';
import Badge from '@/components/ui/badge';
import Button from '@/components/ui/button';
import Dialog from '@/components/ui/dialog';
import Input, { Select } from '@/components/ui/input';
import Skeleton from '@/components/ui/skeleton';
import PaginationControls from '@/components/ui/paginationControls';
import MobileDataList from '@/components/ui/mobileDataList';
import { EmptyState } from '@/components/ui/stateFeedback';

interface EditUserForm {
  name: string;
  email: string;
  memberCode: string;
  role: UserRole;
  isActive: boolean;
  newPassword: string;
}

export default function UserManagementSection() {
  const { user: currentAdmin } = useAuth();
  const { refreshLogs } = useLibrary();
  const { language } = useLanguage();
  const isEn = language === 'en';
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Edit User Modal state
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [formState, setFormState] = useState<EditUserForm>({
    name: '',
    email: '',
    memberCode: '',
    role: 'MEMBER',
    isActive: true,
    newPassword: '',
  });
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof EditUserForm, string>>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [deletingUser, setDeletingUser] = useState<User | null>(null);
  const isDemoMode = isDemoAccountEmail(currentAdmin?.email);

  useEffect(() => {
    authService.listUsers().then((data) => {
      setUsers(data);
      setIsLoading(false);
    });
  }, []);

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        (!isDemoMode && u.email.toLowerCase().includes(q)) ||
        u.memberCode.toLowerCase().includes(q)
    );
  }, [users, query, isDemoMode]);

  const table = useReactTable({
    data: filteredUsers,
    columns: [{ id: 'id', accessorKey: 'id' }],
    state: { pagination },
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });
  const paginatedUsers = table.getRowModel().rows.map((r) => r.original);

  const openEditModal = (target: User) => {
    setEditingUser(target);
    setFormState({
      name: target.name,
      email: target.email,
      memberCode: target.memberCode,
      role: target.role,
      isActive: target.isActive !== false,
      newPassword: '',
    });
    setFormErrors({});
    setShowPassword(false);
  };

  const handleSaveUser = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentAdmin || !editingUser) return;

    const errs: Partial<Record<keyof EditUserForm, string>> = {};
    if (formState.name.trim().length < 2) {
      errs.name = isEn ? 'Name must be at least 2 characters.' : 'Nama minimal 2 karakter.';
    }
    if (!formState.email.trim() || !formState.email.includes('@')) {
      errs.email = isEn ? 'Enter a valid email address.' : 'Masukkan alamat email yang valid.';
    }
    if (formState.memberCode.trim().length < 3) {
      errs.memberCode = isEn ? 'Member code is required.' : 'Kode anggota wajib diisi.';
    }
    if (formState.newPassword.trim().length > 0 && formState.newPassword.trim().length < 6) {
      errs.newPassword = isEn ? 'New password must be at least 6 characters.' : 'Password baru minimal 6 karakter.';
    }
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setNotice(null);
    setBusyId(editingUser.id);
    try {
      const updated = await authService.updateUser(
        editingUser.id,
        {
          name: formState.name,
          email: formState.email,
          memberCode: formState.memberCode,
          role: formState.role,
          isActive: formState.isActive,
          newPassword: formState.newPassword.trim() || undefined,
        },
        currentAdmin
      );
      setUsers(updated);
      refreshLogs();
      setNotice({
        type: 'success',
        text: isEn
          ? `${formState.name}'s account has been updated.`
          : `Data akun ${formState.name} berhasil diperbarui.`,
      });
      setEditingUser(null);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : isEn ? 'Failed to update user.' : 'Gagal memperbarui pengguna.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleActive = async (target: User) => {
    if (!currentAdmin) return;
    setNotice(null);
    setBusyId(target.id);
    try {
      const updated = await authService.toggleUserActive(target.id, currentAdmin);
      setUsers(updated);
      refreshLogs();
      const nowActive = target.isActive === false;
      setNotice({
        type: 'success',
        text: isEn
          ? `${target.name}'s account is now ${nowActive ? 'Active' : 'Inactive'}.`
          : `Akun ${target.name} sekarang ${nowActive ? 'Aktif' : 'Nonaktif'}.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : isEn ? 'Failed to update status.' : 'Gagal mengubah status akun.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteUser = async () => {
    if (!currentAdmin || !deletingUser || isDemoMode) return;
    setNotice(null);
    setBusyId(deletingUser.id);
    try {
      const updated = await authService.deleteUser(deletingUser.id);
      setUsers(updated);
      refreshLogs();
      setNotice({
        type: 'success',
        text: isEn
          ? `Account ${deletingUser.name} was deleted and any active book stock was restored.`
          : `Akun ${deletingUser.name} berhasil dihapus dan stok pinjaman aktif telah dikembalikan.`,
      });
      setDeletingUser(null);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : isEn ? 'Failed to delete user.' : 'Gagal menghapus pengguna.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const isEditingSelf = Boolean(editingUser && currentAdmin && editingUser.id === currentAdmin.id);

  return (
    <div className="space-y-[18px]">
      {isDemoMode && (
        <div className="rounded-[14px] border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-4 py-3 text-[13px] font-medium text-[var(--status-warning-text)]">
          {isEn
            ? 'Demo mode (read-only): you can browse data, while editing, toggling, and deleting users are disabled.'
            : 'Mode demo (hanya lihat): Anda dapat meninjau data, namun ubah, nonaktifkan, dan hapus pengguna dinonaktifkan.'}
        </div>
      )}
      <div>
        <h2 className="font-display text-[20px] font-semibold text-[var(--ink)]">
          {isEn ? `User Management (${users.length})` : `Manajemen Pengguna (${users.length})`}
        </h2>
        <p className="text-[14px] text-[var(--ink-muted)]">
          {isEn
            ? 'Edit name, email, member code, role, status, or reset user password.'
            : 'Ubah nama, email, kode anggota, role, status aktif, atau reset password pengguna.'}
        </p>
      </div>

      <div className="relative">
        <Search
          className="w-4 h-4 text-[var(--ink-muted)] absolute left-[16px] top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={isEn ? 'Search name, email, or member code...' : 'Cari nama, email, atau kode anggota...'}
          aria-label={isEn ? 'Search users' : 'Cari pengguna'}
          className="w-full min-h-[48px] pl-[44px] pr-[16px] rounded-full bg-[var(--surface-elevated)] border border-[var(--hairline)] text-[14px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-focus)] focus:outline-none focus:ring-3 focus:ring-[var(--accent-focus)]/15 transition-all"
        />
      </div>

      {notice && (
        <div
          role="status"
          className={
            notice.type === 'success'
              ? 'p-[12px] rounded-[12px] bg-[var(--status-success-bg)] border border-[var(--status-success-border)] text-[13px] font-medium text-[var(--status-success-text)]'
              : 'p-[12px] rounded-[12px] bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] text-[13px] font-medium text-[var(--status-danger-text)]'
          }
        >
          {notice.text}
        </div>
      )}

      {isLoading ? (
        <div className="space-y-[12px]">
          <Skeleton className="h-[64px] w-full" />
          <Skeleton className="h-[64px] w-full" />
          <Skeleton className="h-[64px] w-full" />
        </div>
      ) : filteredUsers.length === 0 ? (
        <EmptyState
          title={isEn ? 'No users found' : 'Pengguna tidak ditemukan'}
          description={
            isEn
              ? 'No accounts match your current search query.'
              : 'Tidak ada akun yang cocok dengan kata kunci pencarian Anda.'
          }
        />
      ) : (
        <>
          <Card surface="white" className="hidden md:block overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[var(--canvas-parchment)] border-b border-[var(--hairline-subtle)] text-[12px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  <th className="py-[14px] px-[18px]">{isEn ? 'Name & Email' : 'Nama & Email'}</th>
                  <th className="py-[14px] px-[14px]">{isEn ? 'Code' : 'Kode'}</th>
                  <th className="py-[14px] px-[14px]">{isEn ? 'Role' : 'Peran'}</th>
                  <th className="py-[14px] px-[14px]">{isEn ? 'Joined' : 'Tanggal Daftar'}</th>
                  <th className="py-[14px] px-[14px]">Status</th>
                  <th className="py-[14px] px-[18px] text-right">{isEn ? 'Actions' : 'Aksi'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--hairline-subtle)]">
                {paginatedUsers.map((u) => {
                  const active = u.isActive !== false;
                  const isSelf = currentAdmin?.id === u.id;
                  const isDemoTarget = isDemoAccountEmail(u.email);
                  return (
                    <tr key={u.id} className="hover:bg-[var(--canvas-parchment)]/60 transition-colors">
                      <td className="py-[14px] px-[18px]">
                        <p className="font-semibold text-[var(--ink)]">{u.name}</p>
                        <p className="text-[13px] text-[var(--ink-muted)]">{u.email}</p>
                      </td>
                      <td className="py-[14px] px-[14px] font-mono text-[12px] text-[var(--ink-secondary)]">
                        {u.memberCode}
                      </td>
                      <td className="py-[14px] px-[14px]">
                        <Badge variant={u.role === 'ADMIN' ? 'primary' : 'neutral'}>
                          {u.role}
                        </Badge>
                      </td>
                      <td className="py-[14px] px-[14px] font-mono text-[12px] text-[var(--ink-secondary)]">
                        {formatDateID(u.createdAt)}
                      </td>
                      <td className="py-[14px] px-[14px]">
                        <Badge variant={active ? 'success' : 'error'}>
                          {active ? (isEn ? 'Active' : 'Aktif') : isEn ? 'Inactive' : 'Nonaktif'}
                        </Badge>
                      </td>
                      <td className="py-[14px] px-[18px] text-right">
                        <div className="inline-flex items-center gap-2">
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={isDemoMode}
                            onClick={() => openEditModal(u)}
                            className="bg-[var(--accent-soft)] text-[var(--accent-link)] border-transparent"
                          >
                            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                            {isEn ? 'Edit' : 'Ubah'}
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            disabled={busyId === u.id || isSelf || isDemoMode || isDemoTarget}
                            onClick={() => void handleToggleActive(u)}
                            aria-label={active ? (isEn ? 'Deactivate' : 'Nonaktifkan') : isEn ? 'Activate' : 'Aktifkan'}
                            title={active ? (isEn ? 'Deactivate' : 'Nonaktifkan') : isEn ? 'Activate' : 'Aktifkan'}
                            className={active ? 'text-[var(--status-danger-text)] hover:border-[#DC2626]' : ''}
                          >
                            {active ? (
                              <UserX className="w-4 h-4" aria-hidden="true" />
                            ) : (
                              <UserCheck className="w-4 h-4" aria-hidden="true" />
                            )}
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            disabled={busyId === u.id || isSelf || isDemoMode || isDemoTarget}
                            onClick={() => setDeletingUser(u)}
                            aria-label={`${isEn ? 'Delete' : 'Hapus'} ${u.name}`}
                            title={
                              isDemoTarget
                                ? isEn
                                  ? 'Demo account cannot be deleted'
                                  : 'Akun demo tidak dapat dihapus'
                                : isEn
                                  ? 'Delete user'
                                  : 'Hapus pengguna'
                            }
                            className="text-[var(--status-danger-text)] hover:border-[#DC2626] hover:bg-[var(--status-danger-bg)]"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>

          <div className="md:hidden">
            <MobileDataList
              actionLabel={isEn ? 'Action' : 'Aksi'}
              rows={paginatedUsers.map((u) => {
                const active = u.isActive !== false;
                const isSelf = currentAdmin?.id === u.id;
                const isDemoTarget = isDemoAccountEmail(u.email);
                return {
                  id: u.id,
                  primaryLabel: isEn ? 'Name' : 'Nama',
                  primaryValue: u.name,
                  fields: [
                    { label: 'Email', value: <span className="break-all">{u.email}</span> },
                    { label: isEn ? 'Code' : 'Kode', value: <span className="font-mono">{u.memberCode}</span> },
                    { label: isEn ? 'Role' : 'Peran', value: <Badge variant={u.role === 'ADMIN' ? 'primary' : 'neutral'}>{u.role}</Badge> },
                    { label: isEn ? 'Joined' : 'Daftar', value: <span className="font-mono">{formatDateID(u.createdAt)}</span> },
                    { label: 'Status', value: <Badge variant={active ? 'success' : 'error'}>{active ? (isEn ? 'Active' : 'Aktif') : isEn ? 'Inactive' : 'Nonaktif'}</Badge> },
                  ],
                  actions: (
                    <>
                      <Button
                        variant="outline"
                        size="icon"
                        disabled={isDemoMode}
                        onClick={() => openEditModal(u)}
                        aria-label={`${isEn ? 'Edit' : 'Ubah'} ${u.name}`}
                        title={isEn ? 'Edit user' : 'Ubah pengguna'}
                        className="min-w-[40px] min-h-[40px] text-[var(--accent-link)] border-[var(--accent-border)] bg-[var(--accent-soft)]"
                      >
                        <Edit3 className="w-4 h-4" aria-hidden="true" />
                      </Button>
                      <Button
                        variant={active ? 'destructive' : 'outline'}
                        size="icon"
                        disabled={busyId === u.id || isSelf || isDemoMode || isDemoTarget}
                        onClick={() => void handleToggleActive(u)}
                        aria-label={active ? (isEn ? 'Deactivate' : 'Nonaktifkan') : isEn ? 'Activate' : 'Aktifkan'}
                        title={active ? (isEn ? 'Deactivate' : 'Nonaktifkan') : isEn ? 'Activate' : 'Aktifkan'}
                        className="min-w-[40px] min-h-[40px]"
                      >
                        {active ? (
                          <UserX className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <UserCheck className="w-4 h-4" aria-hidden="true" />
                        )}
                      </Button>
                      <Button
                        variant="destructive"
                        size="icon"
                        disabled={busyId === u.id || isSelf || isDemoMode || isDemoTarget}
                        onClick={() => setDeletingUser(u)}
                        aria-label={`${isEn ? 'Delete' : 'Hapus'} ${u.name}`}
                        title={isEn ? 'Delete user' : 'Hapus pengguna'}
                        className="min-w-[40px] min-h-[40px]"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </Button>
                    </>
                  ),
                };
              })}
            />
          </div>

          <PaginationControls
            pageIndex={table.getState().pagination.pageIndex}
            pageCount={table.getPageCount()}
            totalItems={filteredUsers.length}
            pageSize={pagination.pageSize}
            pageSizeOptions={[10, 20, 30, 50]}
            canPrevious={table.getCanPreviousPage()}
            canNext={table.getCanNextPage()}
            onPrevious={() => table.previousPage()}
            onNext={() => table.nextPage()}
            onPageIndexChange={(nextIndex) =>
              setPagination((prev) => ({ ...prev, pageIndex: nextIndex }))
            }
            onPageSizeChange={(nextSize) =>
              setPagination({ pageIndex: 0, pageSize: nextSize })
            }
          />
        </>
      )}

      {/* Full Edit User Modal */}
      <Dialog
        open={Boolean(editingUser)}
        onClose={() => setEditingUser(null)}
        title={isEn ? 'Edit User Account' : 'Ubah Akun Pengguna'}
        description={
          isEn
            ? 'Update profile details, role, status, or set a new password.'
            : 'Perbarui detail profil, peran, status akun, atau atur password baru.'
        }
      >
        <form onSubmit={handleSaveUser} noValidate className="space-y-[16px]">
          <Input
            label={isEn ? 'Full Name' : 'Nama Lengkap'}
            value={formState.name}
            onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
            error={formErrors.name}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-[12px]">
            <Input
              label="Email"
              type="email"
              value={formState.email}
              onChange={(e) => setFormState((s) => ({ ...s, email: e.target.value }))}
              error={formErrors.email}
              required
            />
            <Input
              label={isEn ? 'Member Code' : 'Kode Anggota'}
              value={formState.memberCode}
              onChange={(e) => setFormState((s) => ({ ...s, memberCode: e.target.value }))}
              error={formErrors.memberCode}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-[12px]">
            <Select
              label={isEn ? 'Role' : 'Peran'}
              value={formState.role}
              disabled={isEditingSelf}
              onChange={(e) => setFormState((s) => ({ ...s, role: e.target.value as UserRole }))}
            >
              <option value="MEMBER">MEMBER</option>
              <option value="ADMIN">ADMIN</option>
            </Select>

            <Select
              label="Status"
              value={formState.isActive ? 'active' : 'inactive'}
              disabled={isEditingSelf}
              onChange={(e) => setFormState((s) => ({ ...s, isActive: e.target.value === 'active' }))}
            >
              <option value="active">{isEn ? 'Active' : 'Aktif'}</option>
              <option value="inactive">{isEn ? 'Inactive' : 'Nonaktif'}</option>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="edit-user-password" className="block text-[13px] font-medium text-[var(--ink)]">
              {isEn ? 'New Password (Optional)' : 'Password Baru (Opsional)'}
            </label>
            <div className="relative">
              <input
                id="edit-user-password"
                type={showPassword ? 'text' : 'password'}
                value={formState.newPassword}
                onChange={(e) => setFormState((s) => ({ ...s, newPassword: e.target.value }))}
                placeholder={isEn ? 'Leave empty to keep current' : 'Kosongkan jika tidak diubah'}
                className="w-full min-h-[48px] pl-[16px] pr-[48px] rounded-[12px] bg-[var(--surface-elevated)] border border-[var(--hairline)] text-[14px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-focus)] focus:outline-none focus:ring-3 focus:ring-[var(--accent-focus)]/15"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-0.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {formErrors.newPassword && (
              <p role="alert" className="text-[12px] font-medium text-[var(--status-danger-text)]">
                {formErrors.newPassword}
              </p>
            )}
          </div>

          {isEditingSelf && (
            <p className="text-[12px] text-[var(--ink-muted)]">
              {isEn
                ? 'Role and status cannot be changed for your own active admin account.'
                : 'Peran dan status tidak dapat diubah untuk akun admin Anda sendiri yang sedang aktif.'}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setEditingUser(null)}>
              {isEn ? 'Cancel' : 'Batal'}
            </Button>
            <Button type="submit" disabled={busyId === editingUser?.id || isDemoMode}>
              {busyId === editingUser?.id
                ? isEn ? 'Saving...' : 'Menyimpan...'
                : isEn ? 'Save Changes' : 'Simpan Perubahan'}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Delete User Confirmation Modal */}
      <Dialog
        open={Boolean(deletingUser)}
        onClose={() => setDeletingUser(null)}
        title={isEn ? 'Delete User Account?' : 'Hapus Akun Pengguna?'}
        description={
          deletingUser
            ? isEn
              ? `Account "${deletingUser.name}" (${deletingUser.email}) and all its loan history will be permanently deleted. Any active borrowed book stock will be restored automatically.`
              : `Akun "${deletingUser.name}" (${deletingUser.email}) beserta seluruh riwayat peminjamannya akan dihapus permanen. Stok buku yang sedang dipinjam otomatis dikembalikan.`
            : undefined
        }
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setDeletingUser(null)}>
            {isEn ? 'Cancel' : 'Batal'}
          </Button>
          <Button
            variant="destructive"
            disabled={busyId === deletingUser?.id || isDemoMode}
            onClick={() => void handleDeleteUser()}
          >
            {busyId === deletingUser?.id
              ? isEn ? 'Deleting...' : 'Menghapus...'
              : isEn ? 'Yes, Delete' : 'Ya, Hapus'}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
