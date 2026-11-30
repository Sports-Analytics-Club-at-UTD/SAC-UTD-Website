import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BASE_URL } from '../config';

export default function Secretary() {
  const [pendingMembers, setPendingMembers] = useState([]);
  const [allMembers, setAllMembers] = useState([]);
  const [availableTags, setAvailableTags] = useState([]);
  const [status, setStatus] = useState({ type: '', message: '' });

  const ROLES = [
    { value: 'member', label: 'Member' },
    { value: 'officer_finance', label: 'Finance Officer' },
    { value: 'officer_marketing', label: 'Marketing Officer' },
    { value: 'officer_rnd', label: 'R&D Officer' },
    { value: 'officer_projects', label: 'Projects Officer' },
    { value: 'officer_events', label: 'Events Officer' },
    { value: 'director_events', label: 'Events Director' },
    { value: 'director_marketing', label: 'Marketing Director' },
    { value: 'director_finance', label: 'Finance Director' },
    { value: 'director_rnd', label: 'R&D Director' },
    { value: 'director_secretary', label: 'Secretary' },
    { value: 'exec', label: 'Executive' },
    { value: 'vice_president', label: 'Vice President' },
    { value: 'president', label: 'President' },
  ];

  const loadAll = async () => {
    const token = localStorage.getItem('sac_auth_token');
    if (!token) return;

    try {
      const [pendingRes, membersRes, tagsRes] = await Promise.all([
        fetch(`${BASE_URL}/api/auth/pending/`, {
          headers: { Authorization: `Token ${token}` },
        }),
        fetch(`${BASE_URL}/api/auth/members/`, {
          headers: { Authorization: `Token ${token}` },
        }),
        fetch(`${BASE_URL}/api/auth/tags/`, {
          headers: { Authorization: `Token ${token}` },
        }),
      ]);

      if (pendingRes.ok) {
        const pendingData = await pendingRes.json();
        setPendingMembers(Array.isArray(pendingData) ? pendingData : pendingData?.results || []);
      }
      if (membersRes.ok) {
        const membersData = await membersRes.json();
        setAllMembers(Array.isArray(membersData) ? membersData : membersData?.results || []);
      }
      if (tagsRes.ok) {
        const tagsData = await tagsRes.json();
        setAvailableTags(Array.isArray(tagsData) ? tagsData : tagsData?.results || []);
      }
    } catch {
      setStatus({ type: 'error', message: 'Failed to fetch user data.' });
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('sac_auth_token');
    if (!token) return;

    Promise.all([
      fetch(`${BASE_URL}/api/auth/pending/`, { headers: { Authorization: `Token ${token}` } }),
      fetch(`${BASE_URL}/api/auth/members/`, { headers: { Authorization: `Token ${token}` } }),
      fetch(`${BASE_URL}/api/auth/tags/`, { headers: { Authorization: `Token ${token}` } }),
    ])
      .then(async ([pRes, mRes, tRes]) => {
        if (pRes.ok) {
          const d = await pRes.json();
          setPendingMembers(Array.isArray(d) ? d : d?.results || []);
        }
        if (mRes.ok) {
          const d = await mRes.json();
          setAllMembers(Array.isArray(d) ? d : d?.results || []);
        }
        if (tRes.ok) {
          const d = await tRes.json();
          setAvailableTags(Array.isArray(d) ? d : d?.results || []);
        }
      })
      .catch(() => {
        setStatus({ type: 'error', message: 'Failed to fetch user data.' });
      });
  }, []);

  const handleRoleUpdate = async (userId, newRole) => {
    const token = localStorage.getItem('sac_auth_token');
    setStatus({ type: 'loading', message: 'Updating role...' });

    try {
      const response = await fetch(`${BASE_URL}/api/auth/members/${userId}/role/`, {
        method: 'PATCH',
        headers: {
          Authorization: `Token ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ role: newRole, is_approved: true }),
      });

      if (response.ok) {
        setStatus({ type: 'success', message: 'Role updated successfully.' });
        loadAll();
        setTimeout(() => setStatus({ type: '', message: '' }), 3000);
      } else {
        const data = await response.json();
        setStatus({ type: 'error', message: data.error || 'Failed to update role.' });
      }
    } catch {
      setStatus({ type: 'error', message: 'Network error updating role.' });
    }
  };

  const handleToggleTag = async (userObj, tagSlug) => {
    const token = localStorage.getItem('sac_auth_token');
    const current = Array.isArray(userObj.tags) ? userObj.tags : [];
    const nextTags = current.includes(tagSlug)
      ? current.filter((t) => t !== tagSlug)
      : [...current, tagSlug];

    setStatus({ type: 'loading', message: `Updating tags for ${userObj.username}...` });
    try {
      const response = await fetch(`${BASE_URL}/api/auth/members/${userObj.id}/tags/`, {
        method: 'PATCH',
        headers: {
          Authorization: `Token ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ tags: nextTags, is_approved: true }),
      });
      if (response.ok) {
        setStatus({ type: 'success', message: 'Permission tags updated.' });
        loadAll();
        setTimeout(() => setStatus({ type: '', message: '' }), 2500);
      } else {
        setStatus({ type: 'error', message: 'Failed to update permission tags.' });
      }
    } catch {
      setStatus({ type: 'error', message: 'Network error updating permission tags.' });
    }
  };

  const handleDeleteUser = async (userObj) => {
    if (!window.confirm(`Permanently delete account "${userObj.username}" (${userObj.email})? This cannot be undone.`)) {
      return;
    }
    const token = localStorage.getItem('sac_auth_token');
    setStatus({ type: 'loading', message: `Deleting account ${userObj.username}...` });
    try {
      const response = await fetch(`${BASE_URL}/api/auth/members/${userObj.id}/delete/`, {
        method: 'DELETE',
        headers: {
          Authorization: `Token ${token}`,
        },
      });
      if (response.ok) {
        setStatus({ type: 'success', message: `Account "${userObj.username}" deleted.` });
        loadAll();
        setTimeout(() => setStatus({ type: '', message: '' }), 2500);
      } else {
        let detail = 'Failed to delete account.';
        try {
          const data = await response.json();
          if (data?.detail) detail = data.detail;
        } catch {
          // ignore non-json body
        }
        setStatus({ type: 'error', message: detail });
      }
    } catch {
      setStatus({ type: 'error', message: 'Network error deleting account.' });
    }
  };

  return (
    <main className="portal-container" style={{ alignItems: 'flex-start' }}>
      <div className="card" style={{ maxWidth: '1200px', width: '100%', margin: '0 auto' }}>
        <div style={{ marginBottom: '24px' }}>
          <Link to="/" style={{ color: 'var(--text-dim)', textDecoration: 'none', fontSize: '14px' }}>
            ← Return to Homepage
          </Link>
        </div>

        <h2 style={{ marginTop: '0' }}>Executive</h2>
        <p>Executive control panel for approving members, base roles, and permission tags.</p>

        {status.message && (
          <div
            className="badge"
            style={{
              backgroundColor: status.type === 'error' ? 'rgba(229,72,77,0.15)' : 'rgba(21,71,52,0.15)',
              color: status.type === 'error' ? 'var(--red)' : 'var(--green)',
              marginBottom: '20px',
            }}
          >
            {status.message}
          </div>
        )}

        <hr style={{ border: 'none', borderTop: '1px solid var(--line)', margin: '24px 0' }} />

        <h3 style={{ color: 'var(--accent)' }}>Pending Approvals · {pendingMembers.length}</h3>
        {pendingMembers.length === 0 ? (
          <p style={{ color: 'var(--text-dim)', fontSize: '14px' }}>No new users waiting for approval.</p>
        ) : (
          <div style={{ overflowX: 'auto', marginBottom: '40px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--line)', color: 'var(--text-dim)' }}>
                  <th style={{ padding: '12px 8px' }}>Name</th>
                  <th style={{ padding: '12px 8px' }}>Email</th>
                  <th style={{ padding: '12px 8px' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {pendingMembers.map((user) => (
                  <tr key={user.id} style={{ borderBottom: '1px solid var(--line)' }}>
                    <td style={{ padding: '12px 8px' }}>{user.username}</td>
                    <td style={{ padding: '12px 8px' }}>{user.email}</td>
                    <td style={{ padding: '12px 8px' }}>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <button
                          onClick={() => handleRoleUpdate(user.id, 'member')}
                          className="btn-primary"
                          style={{ padding: '6px 12px', fontSize: '12px' }}
                        >
                          Approve as Member
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteUser(user)}
                          style={{
                            padding: '6px 12px',
                            fontSize: '12px',
                            background: 'transparent',
                            color: '#ef4444',
                            border: '1px solid rgba(239, 68, 68, 0.45)',
                            borderRadius: '3px',
                            cursor: 'pointer',
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <h3>Manage Active Roster &amp; Permission Tags · {allMembers.length}</h3>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--line)', color: 'var(--text-dim)' }}>
                <th style={{ padding: '12px 8px' }}>Username</th>
                <th style={{ padding: '12px 8px' }}>Base Role</th>
                <th style={{ padding: '12px 8px' }}>Permission Tags</th>
                <th style={{ padding: '12px 8px' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {allMembers.map((user) => {
                const userTags = Array.isArray(user.tags) ? user.tags : [];
                return (
                  <tr key={user.id} style={{ borderBottom: '1px solid var(--line)' }}>
                    <td style={{ padding: '12px 8px', fontWeight: 600 }}>{user.username}</td>
                    <td style={{ padding: '12px 8px' }}>
                      <select
                        value={user.role}
                        onChange={(e) => handleRoleUpdate(user.id, e.target.value)}
                        style={{
                          background: 'var(--panel-2)',
                          color: 'var(--text)',
                          border: '1px solid var(--line)',
                          padding: '6px 10px',
                          borderRadius: '3px',
                        }}
                      >
                        {ROLES.map((role) => (
                          <option key={role.value} value={role.value}>
                            {role.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td style={{ padding: '12px 8px' }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        {availableTags.map((tag) => {
                          const active = userTags.includes(tag.slug);
                          return (
                            <button
                              key={tag.slug}
                              type="button"
                              onClick={() => handleToggleTag(user, tag.slug)}
                              style={{
                                padding: '4px 10px',
                                fontSize: '12px',
                                borderRadius: '999px',
                                cursor: 'pointer',
                                border: active ? '1px solid var(--accent)' : '1px solid var(--line)',
                                background: active ? 'rgba(232, 117, 0, 0.18)' : 'var(--panel-2)',
                                color: active ? 'var(--accent)' : 'var(--text-dim)',
                                fontWeight: active ? 600 : 400,
                              }}
                            >
                              {tag.name}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                    <td style={{ padding: '12px 8px', whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        onClick={() => handleDeleteUser(user)}
                        style={{
                          padding: '5px 10px',
                          fontSize: '12px',
                          background: 'transparent',
                          color: '#ef4444',
                          border: '1px solid rgba(239, 68, 68, 0.45)',
                          borderRadius: '3px',
                          cursor: 'pointer',
                        }}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
