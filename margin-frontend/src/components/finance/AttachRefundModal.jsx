import { useEffect, useState } from 'react';
import { asList, extractErrorMessage, financeApi } from '../../api/financeApi';

export default function AttachRefundModal({ fundingRequest, onClose, onSuccess }) {
  const [allRefunds, setAllRefunds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedRefundId, setSelectedRefundId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    financeApi
      .listRefundRequests()
      .then((res) => {
        if (!active) return;
        const list = asList(res).filter(
          (r) => r.funding_request !== fundingRequest.id
        );
        setAllRefunds(list);
      })
      .catch((err) => {
        if (!active) return;
        setError(extractErrorMessage(err, 'Failed to load existing refund requests.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fundingRequest.id]);

  const query = search.trim().toLowerCase();
  const filteredRefunds = query
    ? allRefunds.filter((r) => {
        const name = `${r.first_name || ''} ${r.last_name || ''} ${r.requester_username || ''}`.toLowerCase();
        const email = (r.email || '').toLowerCase();
        const approval = (r.approval_id_entered || '').toLowerCase();
        const title = (r.funding_request_summary?.title || '').toLowerCase();
        return (
          name.includes(query) ||
          email.includes(query) ||
          approval.includes(query) ||
          title.includes(query)
        );
      })
    : allRefunds;

  const handleLink = async (e) => {
    e.preventDefault();
    if (!selectedRefundId) {
      setError('Select a pre-existing refund request to link.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await financeApi.linkRefundRequest(selectedRefundId, fundingRequest.id);
      onSuccess();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to link refund request.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="sac-modal-backdrop" role="dialog" aria-modal="true">
      <div className="sac-modal wide">
        <div className="sac-modal-header">
          <div>
            <div className="sac-eyebrow">Link Pre-Existing Refund Request</div>
            <h3 className="sac-heading-md">{fundingRequest.title}</h3>
          </div>
          <button type="button" className="sac-btn sac-btn-ghost sac-btn-sm" onClick={onClose}>
            Close
          </button>
        </div>

        <form onSubmit={handleLink} style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div className="sac-modal-body">
            {error && <div className="sac-banner sac-banner-error">{error}</div>}

            <p className="sac-muted" style={{ marginTop: 0 }}>
              Target Funding Request:{' '}
              <strong className="sac-mono">{fundingRequest.approval_id || `#${fundingRequest.id}`}</strong>{' '}
              · Approved Total:{' '}
              <strong className="sac-mono" style={{ color: 'var(--sac-orange-400)' }}>
                ${Number(fundingRequest.total_amount).toFixed(2)}
              </strong>
            </p>

            <div className="sac-field">
              <label htmlFor="link-ref-search">Search Existing Refund Requests</label>
              <input
                id="link-ref-search"
                type="text"
                placeholder="Filter by recipient name, email, approval ID, or linked request..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            {loading ? (
              <p className="sac-muted">Loading existing refund requests...</p>
            ) : filteredRefunds.length === 0 ? (
              <p className="sac-muted">
                No other pre-existing refund requests available to link. Submit new refund requests
                from the General Director Dashboard.
              </p>
            ) : (
              <div className="sac-table-wrap">
                <table className="sac-data-table">
                  <thead>
                    <tr>
                      <th style={{ width: 36 }} />
                      <th>Recipient</th>
                      <th>Payout Method</th>
                      <th style={{ textAlign: 'right' }}>Amount</th>
                      <th>Status</th>
                      <th>Currently Linked To</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRefunds.map((ref) => {
                      const isSelected = selectedRefundId === ref.id;
                      const recipient =
                        ref.first_name || ref.last_name
                          ? `${ref.first_name} ${ref.last_name}`.trim()
                          : ref.requester_username;
                      return (
                        <tr
                          key={ref.id}
                          onClick={() => setSelectedRefundId(ref.id)}
                          style={{
                            cursor: 'pointer',
                            background: isSelected ? 'rgba(232, 114, 12, 0.1)' : undefined,
                          }}
                        >
                          <td>
                            <input
                              type="radio"
                              name="selected_refund"
                              checked={isSelected}
                              onChange={() => setSelectedRefundId(ref.id)}
                            />
                          </td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{recipient}</div>
                            <div className="sac-muted" style={{ fontSize: 12 }}>
                              {ref.email || ref.receipt_original_filename}
                            </div>
                          </td>
                          <td style={{ fontSize: 13 }}>
                            <span style={{ textTransform: 'uppercase', fontWeight: 600 }}>
                              {ref.refund_method || 'zelle'}
                            </span>
                            {ref.refund_method_details ? ` · ${ref.refund_method_details}` : ''}
                          </td>
                          <td className="sac-mono" style={{ textAlign: 'right' }}>
                            ${Number(ref.amount_claimed).toFixed(2)}
                          </td>
                          <td>
                            <span className={`sac-pill sac-pill-${ref.status}`}>{ref.status}</span>
                          </td>
                          <td className="sac-muted" style={{ fontSize: 12 }}>
                            {ref.funding_request_summary?.title || 'Unlinked'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="sac-modal-footer">
            <button type="button" className="sac-btn sac-btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="sac-btn sac-btn-primary"
              disabled={submitting || !selectedRefundId}
            >
              {submitting ? 'Linking...' : 'Link Refund Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
