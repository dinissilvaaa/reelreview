import { useEffect, useState } from 'react';
import { deleteUser, fetchUsers, updateUserRole } from '../../api/userApi';
import { getErrorMessage } from '../../api/client';
import { useAuth } from '../../hooks/useAuth';
import { Spinner } from '../Spinner';
import { Alert } from '../Alert';
import { formatDate } from '../../utils/format';
import type { AdminUser } from '../../types';

export function AdminUsersTab() {
  const { user: me } = useAuth();
  const [reloadCount, setReloadCount] = useState(0);
  const [state, setState] = useState<{ key: number; users: AdminUser[]; error: string }>({ key: -1, users: [], error: '' });
  const [busyId, setBusyId] = useState('');
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');

  const loading = state.key !== reloadCount;

  useEffect(() => {
    let ignore = false;
    fetchUsers()
      .then((users) => {
        if (!ignore) setState({ key: reloadCount, users, error: '' });
      })
      .catch((error: unknown) => {
        if (!ignore) setState({ key: reloadCount, users: [], error: getErrorMessage(error) });
      });
    return () => {
      ignore = true;
    };
  }, [reloadCount]);

  const reload = () => setReloadCount((count) => count + 1);

  const handleRoleToggle = async (user: AdminUser) => {
    const newRole = user.role === 'admin' ? 'user' : 'admin';
    setBusyId(user.id);
    setActionError('');
    try {
      await updateUserRole(user.id, newRole);
      setNotice(`${user.username} is now ${newRole === 'admin' ? 'an admin' : 'a regular user'}.`);
      reload();
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setBusyId('');
    }
  };

  const handleDelete = async (user: AdminUser) => {
    if (!window.confirm(`Delete ${user.username} and all of their reviews? This cannot be undone.`)) return;
    setBusyId(user.id);
    setActionError('');
    try {
      await deleteUser(user.id);
      setNotice(`${user.username} was deleted.`);
      reload();
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setBusyId('');
    }
  };

  if (loading && state.key === -1) return <Spinner label="Loading users..." />;

  return (
    <div className="space-y-5">
      {state.error && <Alert type="error">{state.error}</Alert>}
      {notice && (
        <Alert type="success" onClose={() => setNotice('')}>
          {notice}
        </Alert>
      )}
      {actionError && (
        <Alert type="error" onClose={() => setActionError('')}>
          {actionError}
        </Alert>
      )}

      <div className={`overflow-x-auto rounded-xl border border-slate-800 transition-opacity ${loading ? 'opacity-50' : ''}`}>
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-slate-900 text-xs text-slate-400 uppercase">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Reviews</th>
              <th className="px-4 py-3">Joined</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {state.users.map((user) => {
              const isMe = user.id === me?.id;
              const busy = busyId === user.id;
              return (
                <tr key={user.id} className="hover:bg-slate-900/60">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-white">
                      {user.username} {isMe && <span className="text-xs font-normal text-slate-500">(you)</span>}
                    </p>
                    <p className="text-xs text-slate-500">{user.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded px-2 py-0.5 text-xs ${user.role === 'admin' ? 'bg-amber-400/20 text-amber-300' : 'bg-slate-800 text-slate-300'}`}>
                      {user.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-300">{user.reviewCount}</td>
                  <td className="px-4 py-3 text-slate-400">{formatDate(user.createdAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button type="button" className="btn btn-secondary px-3 py-1" disabled={isMe || busy} onClick={() => void handleRoleToggle(user)}>
                        {user.role === 'admin' ? 'Make user' : 'Make admin'}
                      </button>
                      <button type="button" className="btn btn-danger px-3 py-1" disabled={isMe || busy} onClick={() => void handleDelete(user)}>
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
