import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  Banknote,
  ClipboardCheck,
  ClipboardList,
  RefreshCcw,
  Search,
  Send,
  ShieldCheck,
  LogOut,
  UserRound
} from 'lucide-react';
import {
  checkEligibility,
  createApplication,
  getAcknowledgement,
  loginUser,
  listApplications
} from './api.js';

const initialForm = {
  fullName: '',
  email: '',
  phone: '',
  address: '',
  employmentType: 'salaried',
  employerName: '',
  monthlyIncome: '',
  existingMonthlyDebt: '',
  creditScore: '',
  loanAmount: '',
  loanTermMonths: '36',
  loanPurpose: 'personal',
  collateralValue: '',
  dependents: '0',
  missedPaymentsLastYear: '0',
  bankruptcyHistory: 'no'
};

const fields = [
  { name: 'fullName', label: 'Full name', type: 'text', required: true },
  { name: 'email', label: 'Email', type: 'email', required: true },
  { name: 'phone', label: 'Phone', type: 'tel', required: true },
  { name: 'address', label: 'Address', type: 'text', required: true },
  {
    name: 'employmentType',
    label: 'Employment type',
    type: 'select',
    options: ['salaried', 'self-employed', 'business owner', 'contract']
  },
  { name: 'employerName', label: 'Employer or business', type: 'text', required: true },
  { name: 'monthlyIncome', label: 'Monthly income', type: 'number', required: true },
  { name: 'existingMonthlyDebt', label: 'Monthly debt payments', type: 'number', required: true },
  { name: 'creditScore', label: 'Credit score', type: 'number', required: true },
  { name: 'loanAmount', label: 'Loan amount', type: 'number', required: true },
  { name: 'loanTermMonths', label: 'Term in months', type: 'number', required: true },
  {
    name: 'loanPurpose',
    label: 'Loan purpose',
    type: 'select',
    options: ['personal', 'home', 'vehicle', 'education', 'business', 'medical']
  },
  { name: 'collateralValue', label: 'Collateral value', type: 'number' },
  { name: 'dependents', label: 'Dependents', type: 'number', required: true },
  { name: 'missedPaymentsLastYear', label: 'Missed payments last year', type: 'number', required: true },
  {
    name: 'bankruptcyHistory',
    label: 'Bankruptcy history',
    type: 'select',
    options: ['no', 'yes']
  }
];

function money(value) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0
  }).format(Number(value || 0));
}

function percent(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return 'N/A';
  }
  return `${Math.round(Number(value) * 100)}%`;
}

function App() {
  const [session, setSession] = useState(() => {
    const saved = localStorage.getItem('loan-risk-session');
    return saved ? JSON.parse(saved) : null;
  });
  const [loginForm, setLoginForm] = useState({ role: 'client', userId: '', password: '' });
  const [activeInterface, setActiveInterface] = useState(session?.role === 'admin' ? 'banker' : 'client');
  const [form, setForm] = useState(initialForm);
  const [submission, setSubmission] = useState(null);
  const [clientStatus, setClientStatus] = useState(null);
  const [statusLookup, setStatusLookup] = useState({ applicationId: '', email: '' });
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const pendingCount = useMemo(
    () => applications.filter((application) => application.status === 'pending').length,
    [applications]
  );

  async function submitLogin(event) {
    event.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const user = await loginUser(loginForm);
      localStorage.setItem('loan-risk-session', JSON.stringify(user));
      setSession(user);
      setActiveInterface(user.role === 'admin' ? 'banker' : 'client');
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem('loan-risk-session');
    setSession(null);
    setLoginForm({ role: 'client', userId: '', password: '' });
    setActiveInterface('client');
    setMessage('');
  }

  async function refreshApplications() {
    setLoading(true);
    setMessage('');
    try {
      setApplications(await listApplications());
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (session && activeInterface === 'banker') {
      refreshApplications();
    }
  }, [activeInterface, session]);

  function updateForm(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function submitApplication(event) {
    event.preventDefault();
    setLoading(true);
    setMessage('');
    setClientStatus(null);

    const payload = {
      borrower: {
        fullName: form.fullName,
        email: form.email,
        phone: form.phone,
        address: form.address
      },
      financials: {
        employmentType: form.employmentType,
        employerName: form.employerName,
        monthlyIncome: Number(form.monthlyIncome),
        existingMonthlyDebt: Number(form.existingMonthlyDebt),
        creditScore: Number(form.creditScore),
        dependents: Number(form.dependents),
        missedPaymentsLastYear: Number(form.missedPaymentsLastYear),
        bankruptcyHistory: form.bankruptcyHistory === 'yes'
      },
      loan: {
        amount: Number(form.loanAmount),
        termMonths: Number(form.loanTermMonths),
        purpose: form.loanPurpose,
        collateralValue: Number(form.collateralValue || 0)
      }
    };

    try {
      const saved = await createApplication(payload);
      setSubmission(saved);
      setStatusLookup({ applicationId: saved._id, email: form.email });
      setForm(initialForm);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function runEligibility(applicationId) {
    setLoading(true);
    setMessage('');

    try {
      const updated = await checkEligibility(applicationId);
      setApplications((current) =>
        current.map((application) => (application._id === updated._id ? updated : application))
      );
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function lookupAcknowledgement(event) {
    event.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      setClientStatus(
        await getAcknowledgement(statusLookup.applicationId.trim(), statusLookup.email.trim())
      );
    } catch (error) {
      setClientStatus(null);
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="app-shell">
      {!session ? (
        <>
          <header className="login-header">
            <span className="eyebrow">Loan Risk Desk</span>
            <h1>Secure loan portal</h1>
          </header>

          {message && (
            <div className="alert" role="alert">
              <AlertTriangle size={18} />
              {message}
            </div>
          )}

          <section className="login-shell">
            <form className="login-panel" onSubmit={submitLogin}>
              <div className="section-heading">
                <ShieldCheck size={24} />
                <div>
                  <h2>Sign in</h2>
                  <p>Choose your role and enter your user ID and password.</p>
                </div>
              </div>

              <div className="role-picker" aria-label="Choose login role">
                <button
                  className={loginForm.role === 'client' ? 'active' : ''}
                  onClick={() => setLoginForm((current) => ({ ...current, role: 'client' }))}
                  type="button"
                >
                  <UserRound size={18} />
                  Client
                </button>
                <button
                  className={loginForm.role === 'admin' ? 'active' : ''}
                  onClick={() => setLoginForm((current) => ({ ...current, role: 'admin' }))}
                  type="button"
                >
                  <Banknote size={18} />
                  Admin
                </button>
              </div>

              <label>
                <span>User ID</span>
                <input
                  autoComplete="username"
                  value={loginForm.userId}
                  onChange={(event) =>
                    setLoginForm((current) => ({ ...current, userId: event.target.value }))
                  }
                  required
                />
              </label>
              <label>
                <span>Password</span>
                <input
                  autoComplete="current-password"
                  type="password"
                  value={loginForm.password}
                  onChange={(event) =>
                    setLoginForm((current) => ({ ...current, password: event.target.value }))
                  }
                  required
                />
              </label>

              <button className="primary-action" disabled={loading} type="submit">
                <ShieldCheck size={18} />
                Login
              </button>

              <div className="demo-credentials">
                <strong>Demo credentials</strong>
                <p>Admin: admin / admin123</p>
                <p>Client: client / client123</p>
              </div>
            </form>
          </section>
        </>
      ) : (
        <>
      <header className="topbar">
        <div>
          <span className="eyebrow">Loan Risk Desk</span>
          <h1>Borrower eligibility workflow</h1>
        </div>
        <div className="topbar-actions">
          {session.role === 'admin' && (
            <div className="mode-switch" aria-label="Choose interface">
              <button
                className={activeInterface === 'client' ? 'active' : ''}
                onClick={() => setActiveInterface('client')}
                type="button"
              >
                <UserRound size={18} />
                Client
              </button>
              <button
                className={activeInterface === 'banker' ? 'active' : ''}
                onClick={() => setActiveInterface('banker')}
                type="button"
              >
                <Banknote size={18} />
                Admin
              </button>
            </div>
          )}
          <button className="logout-button" onClick={logout} type="button">
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </header>

      {message && (
        <div className="alert" role="alert">
          <AlertTriangle size={18} />
          {message}
        </div>
      )}

      {activeInterface === 'client' ? (
        <section className="workspace two-column">
          <form className="panel" onSubmit={submitApplication}>
            <div className="section-heading">
              <ClipboardList size={22} />
              <div>
                <h2>Client loan request</h2>
                <p>Enter borrower, income, credit, and loan details for banker review.</p>
              </div>
            </div>

            <div className="form-grid">
              {fields.map((field) => (
                <label key={field.name} className={field.name === 'address' ? 'wide' : ''}>
                  <span>{field.label}</span>
                  {field.type === 'select' ? (
                    <select name={field.name} value={form[field.name]} onChange={updateForm}>
                      {field.options.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      min={field.type === 'number' ? '0' : undefined}
                      name={field.name}
                      onChange={updateForm}
                      required={field.required}
                      type={field.type}
                      value={form[field.name]}
                    />
                  )}
                </label>
              ))}
            </div>

            <button className="primary-action" disabled={loading} type="submit">
              <Send size={18} />
              Submit to banker
            </button>
          </form>

          <aside className="panel">
            <div className="section-heading">
              <ShieldCheck size={22} />
              <div>
                <h2>Client acknowledgement</h2>
                <p>Use the reference id and email to view the banker decision.</p>
              </div>
            </div>

            {submission && (
              <div className="success-box">
                <BadgeCheck size={22} />
                <div>
                  <strong>Application submitted</strong>
                  <p>Reference ID: {submission._id}</p>
                </div>
              </div>
            )}

            <form className="status-form" onSubmit={lookupAcknowledgement}>
              <label>
                <span>Reference ID</span>
                <input
                  value={statusLookup.applicationId}
                  onChange={(event) =>
                    setStatusLookup((current) => ({ ...current, applicationId: event.target.value }))
                  }
                  required
                />
              </label>
              <label>
                <span>Email</span>
                <input
                  type="email"
                  value={statusLookup.email}
                  onChange={(event) =>
                    setStatusLookup((current) => ({ ...current, email: event.target.value }))
                  }
                  required
                />
              </label>
              <button className="secondary-action" disabled={loading} type="submit">
                <Search size={18} />
                Check status
              </button>
            </form>

            {clientStatus && (
              <div className={`decision-box ${clientStatus.decision?.classification || 'pending'}`}>
                <strong>{clientStatus.status === 'pending' ? 'Review pending' : 'Decision received'}</strong>
                <p>{clientStatus.acknowledgement.message}</p>
                {clientStatus.decision && (
                  <dl>
                    <div>
                      <dt>Result</dt>
                      <dd>{clientStatus.decision.eligible ? 'Eligible' : 'Not eligible'}</dd>
                    </div>
                    <div>
                      <dt>Risk</dt>
                      <dd>{clientStatus.decision.riskLevel}</dd>
                    </div>
                  </dl>
                )}
              </div>
            )}
          </aside>
        </section>
      ) : (
        <section className="workspace">
          <div className="banker-header">
            <div>
              <span className="eyebrow">Banker queue</span>
              <h2>{pendingCount} pending applications</h2>
            </div>
            <button className="secondary-action" disabled={loading} onClick={refreshApplications} type="button">
              <RefreshCcw size={18} />
              Refresh
            </button>
          </div>

          <div className="application-list">
            {applications.length === 0 && (
              <div className="empty-state">
                <ClipboardCheck size={34} />
                <p>No loan applications found.</p>
              </div>
            )}

            {applications.map((application) => {
              const decision = application.decision;
              return (
                <article className="application-card" key={application._id}>
                  <div className="card-main">
                    <div>
                      <div className="card-title-row">
                        <h3>{application.borrower.fullName}</h3>
                        <span className={`status-pill ${application.status}`}>{application.status}</span>
                      </div>
                      <p>{application.borrower.email} | {application.borrower.phone}</p>
                    </div>
                    <dl className="metrics-grid">
                      <div>
                        <dt>Loan</dt>
                        <dd>{money(application.loan.amount)}</dd>
                      </div>
                      <div>
                        <dt>Income</dt>
                        <dd>{money(application.financials.monthlyIncome)}/mo</dd>
                      </div>
                      <div>
                        <dt>Credit</dt>
                        <dd>{application.financials.creditScore}</dd>
                      </div>
                      <div>
                        <dt>Debt</dt>
                        <dd>{money(application.financials.existingMonthlyDebt)}/mo</dd>
                      </div>
                    </dl>
                  </div>

                  {decision ? (
                    <div className={`decision-panel ${decision.classification}`}>
                      <div>
                        <strong>{decision.eligible ? 'Eligible' : 'Not eligible'}</strong>
                        <span>{decision.classification} risk | score {decision.score}</span>
                      </div>
                      <dl className="decision-metrics">
                        <div>
                          <dt>DTI</dt>
                          <dd>{percent(decision.metrics.debtToIncome)}</dd>
                        </div>
                        <div>
                          <dt>Loan/income</dt>
                          <dd>{percent(decision.metrics.loanToAnnualIncome)}</dd>
                        </div>
                        <div>
                          <dt>Collateral</dt>
                          <dd>{percent(decision.metrics.collateralCoverage)}</dd>
                        </div>
                      </dl>
                      <ul>
                        {decision.reasons.map((reason) => (
                          <li key={reason}>{reason}</li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <button
                      className="primary-action compact"
                      disabled={loading}
                      onClick={() => runEligibility(application._id)}
                      type="button"
                    >
                      <ClipboardCheck size={18} />
                      Check eligibility
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}
        </>
      )}
    </main>
  );
}

export default App;
