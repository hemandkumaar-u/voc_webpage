import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Award, Leaf, Package, Users } from 'lucide-react';
import { Modal } from '../components/common/Modal';
import { formatDate } from '../helper/formatDate.helper';
import { getStatusBadgeClass } from '../helper/sectionColor.helper';
import { useAuth } from '../hooks/useAuth';
import { useSiteContent } from '../hooks/useSiteContent';
import { extractApiErrorMessage } from '../services/api.service';
import { badgeService } from '../services/badge.service';
import { quartermasterService } from '../services/quartermaster.service';
import type { EquipmentItem, EquipmentLoanItem } from '../types/domain.types';
import { ADVANCEMENT_PATHWAYS, BADGE_STAGES } from '../utils/constants.util';
import './Resources.css';

type HubTab = 'badges' | 'quartermaster' | 'parents' | 'eco';

export function ResourcesPage() {
  const { getText } = useSiteContent();
  const { isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as HubTab) || 'badges';
  const [tab, setTab] = useState<HubTab>(
    ['badges', 'quartermaster', 'parents', 'eco'].includes(initialTab) ? initialTab : 'badges',
  );
  const [items, setItems] = useState<EquipmentItem[]>([]);
  const [myLoans, setMyLoans] = useState<EquipmentLoanItem[]>([]);
  const [selectedItem, setSelectedItem] = useState<EquipmentItem | null>(null);
  const [loanQty, setLoanQty] = useState(1);
  const [loanPurpose, setLoanPurpose] = useState('');
  const [loanDueDate, setLoanDueDate] = useState('');
  const [badgeName, setBadgeName] = useState('');
  const [badgeStage, setBadgeStage] = useState('pratham_sopan');
  const [badgeType, setBadgeType] = useState('advancement');
  const [badgeDesc, setBadgeDesc] = useState('');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const loadQuartermaster = useCallback(async () => {
    if (!isAuthenticated) {
      return;
    }
    try {
      const [inv, loans] = await Promise.all([
        quartermasterService.listItems(),
        quartermasterService.getMyLoans(),
      ]);
      setItems(inv);
      setMyLoans(loans);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Could not load Quartermaster inventory'));
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (tab === 'quartermaster') {
      void loadQuartermaster();
    }
  }, [tab, loadQuartermaster]);

  const selectTab = (next: HubTab) => {
    setTab(next);
    setFeedback('');
    setError('');
    setSearchParams({ tab: next });
  };

  const handleBadgeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      await badgeService.requestBadge({ badgeName, stage: badgeStage, badgeType, description: badgeDesc });
      setBadgeName('');
      setBadgeDesc('');
      setFeedback('Badge request submitted for Scouter review!');
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to submit badge request'));
    }
  };

  const handleLoanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) {
      return;
    }
    setError('');
    setFeedback('');
    try {
      await quartermasterService.requestLoan({
        item: selectedItem._id,
        quantity: loanQty,
        purpose: loanPurpose,
        dueDate: loanDueDate,
      });
      setSelectedItem(null);
      setLoanQty(1);
      setLoanPurpose('');
      setLoanDueDate('');
      setFeedback('Equipment loan request submitted to Quartermaster!');
      await loadQuartermaster();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to submit loan request'));
    }
  };

  const hubs: Array<{ key: HubTab; title: string; desc: string; Icon: typeof Award }> = [
    { key: 'badges', title: getText('resources', 'hub1Title'), desc: getText('resources', 'hub1Desc'), Icon: Award },
    { key: 'quartermaster', title: getText('resources', 'hub2Title'), desc: getText('resources', 'hub2Desc'), Icon: Package },
    { key: 'parents', title: getText('resources', 'hub3Title'), desc: getText('resources', 'hub3Desc'), Icon: Users },
    { key: 'eco', title: getText('resources', 'hub4Title'), desc: getText('resources', 'hub4Desc'), Icon: Leaf },
  ];

  return (
    <div>
      <section className="page-hero-band">
        <div className="container">
          <div className="page-breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <span>Resources & Hubs</span>
          </div>
          <h1>{getText('resources', 'pageTitle')}</h1>
          <p>{getText('resources', 'pageSubtitle')}</p>
        </div>
      </section>

      <section className="page-section">
        <div className="container stack-lg">
          <div className="grid-4">
            {hubs.map(({ key, title, desc, Icon }) => (
              <button
                key={key}
                type="button"
                className={`hub-card ${tab === key ? 'active' : ''}`}
                onClick={() => selectTab(key)}
              >
                <span className="hub-card__icon">
                  <Icon size={20} />
                </span>
                <h3>{title}</h3>
                <p>{desc}</p>
              </button>
            ))}
          </div>

          {feedback && <div className="alert alert-success">{feedback}</div>}
          {error && <div className="alert alert-error">{error}</div>}

          {tab === 'badges' && (
            <div className="grid-2">
              <div className="card card-padded stack-md">
                <h2 style={{ color: 'var(--color-navy)' }}>BSG Advancement Pathways</h2>
                <div>
                  <strong className="badge-pill badge-blue" style={{ marginBottom: 8 }}>Cubs & Bulbuls</strong>
                  <p className="form-hint">{ADVANCEMENT_PATHWAYS.cub_bulbul.join(' → ')}</p>
                </div>
                <div>
                  <strong className="badge-pill badge-green" style={{ marginBottom: 8 }}>Scouts & Guides</strong>
                  <p className="form-hint">{ADVANCEMENT_PATHWAYS.scout_guide.join(' → ')}</p>
                </div>
                <div>
                  <strong className="badge-pill badge-maroon" style={{ marginBottom: 8 }}>Rovers & Rangers</strong>
                  <p className="form-hint">{ADVANCEMENT_PATHWAYS.rover_ranger.join(' → ')}</p>
                </div>
              </div>

              <div className="card card-padded stack-md">
                <h2 style={{ color: 'var(--color-navy)' }}>Request Badge Verification</h2>
                {!isAuthenticated ? (
                  <div className="stack-sm">
                    <p className="form-hint">Sign in as a Scout/Guide/Rover member to submit badge requests.</p>
                    <Link to="/login" className="btn btn-primary">
                      Sign In to Portal
                    </Link>
                  </div>
                ) : (
                  <form className="stack-sm" onSubmit={handleBadgeSubmit}>
                    <div className="form-field">
                      <label className="form-label">Badge / Award Name</label>
                      <input
                        className="form-input"
                        required
                        placeholder="e.g., First Aid Proficiency"
                        value={badgeName}
                        onChange={(e) => setBadgeName(e.target.value)}
                      />
                    </div>
                    <div className="grid-2">
                      <div className="form-field">
                        <label className="form-label">Type</label>
                        <select
                          className="form-select"
                          value={badgeType}
                          onChange={(e) => setBadgeType(e.target.value)}
                        >
                          <option value="advancement">Advancement</option>
                          <option value="proficiency">Proficiency</option>
                          <option value="honor">Honor Award</option>
                        </select>
                      </div>
                      <div className="form-field">
                        <label className="form-label">Stage</label>
                        <select
                          className="form-select"
                          value={badgeStage}
                          onChange={(e) => setBadgeStage(e.target.value)}
                        >
                          {BADGE_STAGES.map((stage) => (
                            <option key={stage.value} value={stage.value}>
                              {stage.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="form-field">
                      <label className="form-label">Notes / Evidence Summary</label>
                      <textarea
                        className="form-textarea"
                        value={badgeDesc}
                        onChange={(e) => setBadgeDesc(e.target.value)}
                      />
                    </div>
                    <button type="submit" className="btn btn-green">
                      Submit Badge Request
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}

          {tab === 'quartermaster' && (
            <div className="stack-lg">
              {!isAuthenticated ? (
                <div className="empty-state">
                  <h3>Member Sign-In Required</h3>
                  <p style={{ marginBottom: 14 }}>
                    Please log in to view live Quartermaster inventory and submit equipment loan requests.
                  </p>
                  <Link to="/login" className="btn btn-primary">
                    Sign In
                  </Link>
                </div>
              ) : (
                <>
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Code</th>
                          <th>Item</th>
                          <th>Category</th>
                          <th>Available</th>
                          <th>Condition</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.map((item) => (
                          <tr key={item._id}>
                            <td><code>{item.code}</code></td>
                            <td>
                              <strong>{item.name}</strong>
                              <div className="form-hint">{item.location}</div>
                            </td>
                            <td>{item.category.replace('_', ' ')}</td>
                            <td>
                              <strong>{item.availableQuantity}</strong> / {item.totalQuantity}
                            </td>
                            <td>
                              <span className="badge-pill badge-neutral">{item.condition}</span>
                            </td>
                            <td>
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                disabled={item.availableQuantity === 0}
                                onClick={() => setSelectedItem(item)}
                              >
                                Request Loan
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div>
                    <h2 style={{ color: 'var(--color-navy)', marginBottom: 12 }}>My Loan Requests</h2>
                    {myLoans.length === 0 ? (
                      <div className="empty-state">
                        <p>No active or past equipment loan requests.</p>
                      </div>
                    ) : (
                      <div className="table-wrap">
                        <table className="data-table">
                          <thead>
                            <tr>
                              <th>Loan ID</th>
                              <th>Item</th>
                              <th>Qty</th>
                              <th>Due Date</th>
                              <th>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {myLoans.map((loan) => (
                              <tr key={loan._id}>
                                <td><code>{loan.loanId}</code></td>
                                <td>{typeof loan.item === 'object' ? loan.item.name : loan.item}</td>
                                <td>{loan.quantity}</td>
                                <td>{formatDate(loan.dueDate)}</td>
                                <td>
                                  <span className={`badge-pill ${getStatusBadgeClass(loan.status)}`}>
                                    {loan.status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {tab === 'parents' && (
            <div className="grid-2">
              <div className="card card-padded stack-sm">
                <h2 style={{ color: 'var(--color-navy)' }}>Weekly Parade Timings</h2>
                <p className="form-hint">Cubs & Bulbuls: {getText('sections', 'cubSchedule')}</p>
                <p className="form-hint">Scouts & Guides: {getText('sections', 'scoutSchedule')}</p>
                <p className="form-hint">Rovers & Rangers: {getText('sections', 'roverSchedule')}</p>
              </div>
              <div className="card card-padded stack-sm">
                <h2 style={{ color: 'var(--color-navy)' }}>Consent & Volunteer Onboarding</h2>
                <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                  Parents and adult railway staff interested in supporting camps or becoming warranted Scouters can apply online.
                </p>
                <Link to="/join" className="btn btn-green">
                  Open Application Wizard
                </Link>
              </div>
            </div>
          )}

          {tab === 'eco' && (
            <div className="card card-padded stack-md">
              <h2 style={{ color: 'var(--color-navy)' }}>Eco-Scouting & Swachh Rail Drives</h2>
              <p style={{ color: 'var(--text-secondary)' }}>{getText('resources', 'ecoSummary')}</p>
              <div className="flex-row">
                <Link to="/events-gallery" className="btn btn-primary">
                  View Service Drives
                </Link>
                <Link to="/travel" className="btn btn-outline">
                  Railway Concession Guide
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      <Modal
        open={Boolean(selectedItem)}
        title={`Request Loan: ${selectedItem?.name || ''}`}
        onClose={() => setSelectedItem(null)}
      >
        <form className="stack-md" onSubmit={handleLoanSubmit}>
          <div className="form-field">
            <label className="form-label">Quantity (max {selectedItem?.availableQuantity})</label>
            <input
              className="form-input"
              type="number"
              min={1}
              max={selectedItem?.availableQuantity || 1}
              value={loanQty}
              onChange={(e) => setLoanQty(Number(e.target.value))}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Purpose</label>
            <input
              className="form-input"
              required
              placeholder="e.g., ICF District Annual Camp"
              value={loanPurpose}
              onChange={(e) => setLoanPurpose(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Return Due Date</label>
            <input
              className="form-input"
              type="date"
              required
              value={loanDueDate}
              onChange={(e) => setLoanDueDate(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-green">
            Submit Request
          </button>
        </form>
      </Modal>
    </div>
  );
}
