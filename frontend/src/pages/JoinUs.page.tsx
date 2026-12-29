import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { TurnstileWidget } from '../components/common/TurnstileWidget';
import { getSectionBadgeClass, getSectionLabel } from '../helper/sectionColor.helper';
import { useSiteContent } from '../hooks/useSiteContent';
import { extractApiErrorMessage } from '../services/api.service';
import { applicationService } from '../services/application.service';
import type { SectionType } from '../types/auth.types';
import { inferSectionFromDob, isValidEmail, isValidPhone } from '../utils/validators.util';
import './JoinUs.css';

const STEPS = [
  '1. Personal Details',
  '2. Section Selection',
  '3. Guardian & Railway Ward',
  '4. Consent & Submit',
];

export function JoinUsPage() {
  const { getText } = useSiteContent();
  const [searchParams] = useSearchParams();
  const prefillSection = (searchParams.get('section') as SectionType) || 'scout_guide';

  const [step, setStep] = useState(0);
  const [applicantType, setApplicantType] = useState<'scout_member' | 'adult_volunteer'>('scout_member');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | 'other'>('male');
  const [schoolOrCollege, setSchoolOrCollege] = useState('');
  const [address, setAddress] = useState('');
  const [section, setSection] = useState<SectionType>(prefillSection);
  const [unit, setUnit] = useState('scout');
  const [isRailwayWard, setIsRailwayWard] = useState(false);
  const [employeeId, setEmployeeId] = useState('');
  const [department, setDepartment] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [guardianRelation, setGuardianRelation] = useState('Parent');
  const [photo, setPhoto] = useState<File | null>(null);
  const [dobProof, setDobProof] = useState<File | null>(null);
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedId, setSubmittedId] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [website, setWebsite] = useState('');

  const handleDobChange = (value: string) => {
    setDob(value);
    if (value) {
      setSection(inferSectionFromDob(value));
    }
  };

  const nextStep = () => {
    setError('');
    if (step === 0) {
      if (!fullName.trim() || !isValidEmail(email) || !isValidPhone(phone) || !dob || !address.trim()) {
        setError('Please complete all required personal details with a valid email and phone.');
        return;
      }
    }
    if (step === 2) {
      if (!guardianName.trim() || !isValidPhone(guardianPhone)) {
        setError('Please enter valid guardian name and phone number.');
        return;
      }
      if (isRailwayWard && !employeeId.trim()) {
        setError('Employee ID is required for ICF / Southern Railway wards.');
        return;
      }
    }
    setStep((prev) => Math.min(prev + 1, STEPS.length - 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consent) {
      setError('Please accept the Scout Promise & accuracy consent checkbox.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('applicantType', applicantType);
      formData.append('fullName', fullName.trim());
      formData.append('email', email.trim());
      formData.append('phone', phone.trim());
      formData.append('dob', dob);
      formData.append('gender', gender);
      formData.append('section', section);
      formData.append('unit', unit);
      formData.append('isRailwayWard', String(isRailwayWard));
      if (employeeId.trim()) {
        formData.append('employeeId', employeeId.trim());
      }
      if (department.trim()) {
        formData.append('department', department.trim());
      }
      if (schoolOrCollege.trim()) {
        formData.append('schoolOrCollege', schoolOrCollege.trim());
      }
      formData.append('address', address.trim());
      formData.append('guardianName', guardianName.trim());
      formData.append('guardianPhone', guardianPhone.trim());
      formData.append('guardianRelation', guardianRelation.trim());
      if (photo) {
        formData.append('photo', photo);
      }
      if (dobProof) {
        formData.append('dobProof', dobProof);
      }
      if (turnstileToken) {
        formData.append('turnstileToken', turnstileToken);
      }
      if (website) {
        formData.append('website', website);
      }

      const result = await applicationService.submit(formData);
      setSubmittedId(result.applicationId);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to submit membership application'));
      setTurnstileResetKey((prev) => prev + 1);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <section className="page-hero-band">
        <div className="container">
          <div className="page-breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <span>Join Us</span>
          </div>
          <h1>{getText('join', 'pageTitle')}</h1>
          <p>{getText('join', 'pageSubtitle')}</p>
        </div>
      </section>

      <section className="page-section">
        <div className="container join-layout">
          <div>
            {submittedId ? (
              <div className="card join-success">
                <CheckCircle2 size={48} color="var(--color-green)" />
                <h2 style={{ color: 'var(--color-navy)' }}>{getText('join', 'successTitle')}</h2>
                <div className="join-app-id">{submittedId}</div>
                <p style={{ maxWidth: 500, color: 'var(--text-secondary)', fontSize: 'var(--text-sm)' }}>
                  {getText('join', 'successNote')}
                </p>
                <div className="flex-row">
                  <Link to="/" className="btn btn-primary">Return Home</Link>
                  <Link to="/sections" className="btn btn-outline">Explore Sections</Link>
                </div>
              </div>
            ) : (
              <>
                <div className="join-stepper">
                  {STEPS.map((label, idx) => (
                    <div
                      key={label}
                      className={`join-step ${idx === step ? 'active' : idx < step ? 'done' : ''}`}
                    >
                      {label}
                    </div>
                  ))}
                </div>

                <form className="card card-padded stack-md" onSubmit={handleSubmit}>
                  {error && <div className="alert alert-error">{error}</div>}

                  {step === 0 && (
                    <div className="stack-md">
                      <div className="grid-2">
                        <div className="form-field">
                          <label className="form-label">Application Type</label>
                          <select
                            className="form-select"
                            value={applicantType}
                            onChange={(e) => setApplicantType(e.target.value as 'scout_member' | 'adult_volunteer')}
                          >
                            <option value="scout_member">Youth Scout / Guide / Rover Member</option>
                            <option value="adult_volunteer">Adult Leader / Volunteer</option>
                          </select>
                        </div>
                        <div className="form-field">
                          <label className="form-label">Full Name *</label>
                          <input
                            className="form-input"
                            required
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="grid-2">
                        <div className="form-field">
                          <label className="form-label">Email Address *</label>
                          <input
                            className="form-input"
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                          />
                        </div>
                        <div className="form-field">
                          <label className="form-label">Phone Number *</label>
                          <input
                            className="form-input"
                            required
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="grid-2">
                        <div className="form-field">
                          <label className="form-label">Date of Birth *</label>
                          <input
                            className="form-input"
                            type="date"
                            required
                            value={dob}
                            onChange={(e) => handleDobChange(e.target.value)}
                          />
                          <span className="form-hint">Auto-selects your BSG section based on age.</span>
                        </div>
                        <div className="form-field">
                          <label className="form-label">Gender *</label>
                          <select
                            className="form-select"
                            value={gender}
                            onChange={(e) => setGender(e.target.value as 'male' | 'female' | 'other')}
                          >
                            <option value="male">Male</option>
                            <option value="female">Female</option>
                            <option value="other">Other</option>
                          </select>
                        </div>
                      </div>
                      <div className="form-field">
                        <label className="form-label">School / College</label>
                        <input
                          className="form-input"
                          value={schoolOrCollege}
                          onChange={(e) => setSchoolOrCollege(e.target.value)}
                        />
                      </div>
                      <div className="form-field">
                        <label className="form-label">Residential Address *</label>
                        <textarea
                          className="form-textarea"
                          required
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                        />
                      </div>
                    </div>
                  )}

                  {step === 1 && (
                    <div className="stack-md">
                      <div className="alert alert-info">
                        Recommended section based on Date of Birth:{' '}
                        <strong className={`badge-pill ${getSectionBadgeClass(section)}`}>
                          {getSectionLabel(section)}
                        </strong>
                      </div>
                      <div className="grid-2">
                        <div className="form-field">
                          <label className="form-label">Section</label>
                          <select
                            className="form-select"
                            value={section}
                            onChange={(e) => setSection(e.target.value as SectionType)}
                          >
                            <option value="cub_bulbul">Cubs & Bulbuls (Ages 5–10)</option>
                            <option value="scout_guide">Scouts & Guides (Ages 10–17)</option>
                            <option value="rover_ranger">Rovers & Rangers (Ages 17–25)</option>
                          </select>
                        </div>
                        <div className="form-field">
                          <label className="form-label">Preferred Wing / Unit</label>
                          <select className="form-select" value={unit} onChange={(e) => setUnit(e.target.value)}>
                            <option value="cub">Cub</option>
                            <option value="bulbul">Bulbul</option>
                            <option value="scout">Scout</option>
                            <option value="guide">Guide</option>
                            <option value="rover">Rover</option>
                            <option value="ranger">Ranger</option>
                            <option value="leader">Adult Leader</option>
                          </select>
                        </div>
                      </div>
                      <div className="grid-2">
                        <div className="form-field">
                          <label className="form-label">Applicant Photo (optional)</label>
                          <input
                            className="form-input"
                            type="file"
                            accept="image/*"
                            onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
                          />
                        </div>
                        <div className="form-field">
                          <label className="form-label">DOB Proof PDF/Image (optional)</label>
                          <input
                            className="form-input"
                            type="file"
                            accept="image/*,application/pdf"
                            onChange={(e) => setDobProof(e.target.files?.[0] ?? null)}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {step === 2 && (
                    <div className="stack-md">
                      <label className="flex-row" style={{ cursor: 'pointer', fontWeight: 600 }}>
                        <input
                          type="checkbox"
                          checked={isRailwayWard}
                          onChange={(e) => setIsRailwayWard(e.target.checked)}
                        />
                        <span>Child / Ward of ICF or Southern Railway Employee</span>
                      </label>
                      {isRailwayWard && (
                        <div className="grid-2">
                          <div className="form-field">
                            <label className="form-label">Railway Employee ID *</label>
                            <input
                              className="form-input"
                              required
                              value={employeeId}
                              onChange={(e) => setEmployeeId(e.target.value)}
                            />
                          </div>
                          <div className="form-field">
                            <label className="form-label">Department / Shop</label>
                            <input
                              className="form-input"
                              placeholder="e.g., Shell / Furnishing"
                              value={department}
                              onChange={(e) => setDepartment(e.target.value)}
                            />
                          </div>
                        </div>
                      )}
                      <div className="grid-2">
                        <div className="form-field">
                          <label className="form-label">Parent / Guardian Name *</label>
                          <input
                            className="form-input"
                            required
                            value={guardianName}
                            onChange={(e) => setGuardianName(e.target.value)}
                          />
                        </div>
                        <div className="form-field">
                          <label className="form-label">Guardian Phone *</label>
                          <input
                            className="form-input"
                            required
                            value={guardianPhone}
                            onChange={(e) => setGuardianPhone(e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="form-field">
                        <label className="form-label">Relationship</label>
                        <input
                          className="form-input"
                          value={guardianRelation}
                          onChange={(e) => setGuardianRelation(e.target.value)}
                        />
                      </div>
                    </div>
                  )}

                  {step === 3 && (
                    <div className="stack-md">
                      <div className="card card-padded" style={{ backgroundColor: 'var(--bg-canvas)' }}>
                        <h3 style={{ color: 'var(--color-navy)', marginBottom: 10 }}>Application Summary</h3>
                        <p className="form-hint"><strong>Name:</strong> {fullName}</p>
                        <p className="form-hint"><strong>Email:</strong> {email} • <strong>Phone:</strong> {phone}</p>
                        <p className="form-hint"><strong>Section:</strong> {getSectionLabel(section)} ({unit})</p>
                        <p className="form-hint">
                          <strong>Railway Ward:</strong> {isRailwayWard ? `Yes (${employeeId})` : 'Community Applicant'}
                        </p>
                        <p className="form-hint"><strong>Guardian:</strong> {guardianName} ({guardianPhone})</p>
                      </div>
                      <label className="flex-row" style={{ alignItems: 'flex-start', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={consent}
                          onChange={(e) => setConsent(e.target.checked)}
                          style={{ marginTop: 4 }}
                        />
                        <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', flex: 1 }}>
                          {getText('join', 'consentText')}
                        </span>
                      </label>
                      <TurnstileWidget
                        onToken={setTurnstileToken}
                        resetKey={turnstileResetKey}
                        honeypotValue={website}
                        onHoneypotChange={setWebsite}
                      />
                    </div>
                  )}

                  <div className="flex-between" style={{ paddingTop: 12, borderTop: '1px solid var(--border-subtle)' }}>
                    <button
                      type="button"
                      className="btn btn-outline"
                      disabled={step === 0}
                      onClick={() => setStep((prev) => Math.max(prev - 1, 0))}
                    >
                      Back
                    </button>
                    {step < STEPS.length - 1 ? (
                      <button type="button" className="btn btn-green" onClick={nextStep}>
                        Save & Continue
                      </button>
                    ) : (
                      <button type="submit" className="btn btn-green" disabled={submitting}>
                        {submitting ? 'Submitting...' : 'Submit Application'}
                      </button>
                    )}
                  </div>
                </form>
              </>
            )}
          </div>

          <aside className="card card-padded stack-md">
            <h3 style={{ color: 'var(--color-navy)' }}>{getText('join', 'sidebarTitle')}</h3>
            <div className="stack-sm">
              <div className="badge-pill badge-blue">{getText('join', 'sidebarCub')}</div>
              <div className="badge-pill badge-green">{getText('join', 'sidebarScout')}</div>
              <div className="badge-pill badge-maroon">{getText('join', 'sidebarRover')}</div>
            </div>
            <p className="form-hint">
              Need help with ICF employee ward verification? Contact the Scouting Den on parade days or email{' '}
              <strong>{getText('global', 'footerEmail')}</strong>.
            </p>
          </aside>
        </div>
      </section>
    </div>
  );
}
