import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';
import {
  ArrowLeft, ArrowRight, BookOpen, Building2, CheckCircle2, GraduationCap,
  MapPin, ShieldCheck, Sparkles, Users, UserRound, BookMarked, LogOut
} from 'lucide-react';
import './style.css';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

function App() {
  const [campus, setCampus] = useState('');
  const [role, setRole] = useState('');
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [staffNumber, setStaffNumber] = useState('');
  const [phone, setPhone] = useState('');

  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  const step = user ? 'portal' : role ? 'signin' : campus ? 'role' : 'campus';

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) loadProfile(data.session.user);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) loadProfile(session.user);
      else { setUser(null); setProfile(null); }
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  async function loadProfile(authUser) {
    setUser(authUser);
    const { data } = await supabase.from('profiles').select('*, branches(name)').eq('id', authUser.id).maybeSingle();
    const pendingSetup = !data?.branch_id;
    setProfile(pendingSetup ? null : data);
    const savedCampus = sessionStorage.getItem('cardek-campus');
    const savedRole = sessionStorage.getItem('cardek-role');
    if (pendingSetup && savedCampus) setCampus(savedCampus);
    else if (data?.branches?.name) setCampus(data.branches.name.replace(/ Branch$/i, ''));
    if (pendingSetup && savedRole) setRole(savedRole);
    else if (data?.role) setRole(data.role);
  }

  async function signInWithGoogle() {
    setNotice('');
    if (!supabase) {
      setNotice('Google sign-in is not connected yet. Add the Supabase URL and anon key to the Vercel environment variables, then enable Google under Supabase Authentication.');
      return;
    }
    if (!campus || !role) {
      setNotice('Choose your campus and whether you are a student or teacher first.');
      return;
    }
    setBusy(true);
    sessionStorage.setItem('cardek-campus', campus);
    sessionStorage.setItem('cardek-role', role);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin }
    });
    if (error) setNotice(error.message);
    setBusy(false);
  }

  useEffect(() => {
    const savedCampus = sessionStorage.getItem('cardek-campus');
    const savedRole = sessionStorage.getItem('cardek-role');
    if (savedCampus) setCampus(savedCampus);
    if (savedRole) setRole(savedRole);
  }, []);

  async function saveSelectedProfile() {
    if (!supabase || !user) return;
    setBusy(true);
    const selectedCampus = campus || sessionStorage.getItem('cardek-campus');
    const selectedRole = role || sessionStorage.getItem('cardek-role');
    const { data: branch, error: branchError } = await supabase.from('branches').select('id,name').eq('code', String(selectedCampus).toUpperCase()).single();
    if (branchError || !branch) { setNotice('We could not find that campus. Please go back and select Kamangu or Rongai.'); setBusy(false); return; }
    const payload = {
      full_name: user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || '',
      school_email: (user.email || '').toLowerCase(),
      contact_email: (user.email || '').toLowerCase(),
      phone: phone.trim() || null,
      staff_number: selectedRole === 'teacher' ? (staffNumber.trim() || null) : null,
      role: selectedRole,
      branch_id: branch.id,
      account_status: 'pending',
      updated_at: new Date().toISOString()
    };
    const { data, error } = await supabase.from('profiles').update(payload).eq('id', user.id).select('*, branches(name)').single();
    if (error) setNotice(error.message);
    else { setProfile(data); setCampus(selectedCampus); setRole(selectedRole); setNotice(selectedRole === 'teacher' ? 'Teacher registration submitted. Your account is awaiting college approval.' : 'Your student profile is ready.'); }
    setBusy(false);
  }

  async function signOut() {
    if (supabase) await supabase.auth.signOut();
    setUser(null); setProfile(null); setRole(''); setCampus(''); setNotice('');
    sessionStorage.removeItem('cardek-campus');
    sessionStorage.removeItem('cardek-role');
  }

  function back() {
    setNotice('');
    if (role) setRole('');
    else if (campus) setCampus('');
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" onClick={(e) => { e.preventDefault(); setCampus(''); setRole(''); }}>
          <div className="brand-mark"><GraduationCap size={25} strokeWidth={2.2} /></div>
          <span><strong>CARDEK</strong><small>TRAINING COLLEGE</small></span>
        </a>
        <div className="topbar-right"><span className="secure"><ShieldCheck size={15}/> Official College Portal</span></div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><Sparkles size={15}/> LEARN • TEACH • GROW</div>
          <h1>Your college.<br/><em>Your next chapter.</em></h1>
          <p>One connected digital space for Cardek Training College students and teachers at Kamangu and Rongai.</p>
          <div className="hero-points">
            <span><CheckCircle2 size={16}/> Student learning space</span>
            <span><CheckCircle2 size={16}/> Teacher workspace</span>
            <span><CheckCircle2 size={16}/> Campus-based access</span>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="orbit orbit-one"></div><div className="orbit orbit-two"></div>
          <div className="book-stack"><BookOpen size={88} strokeWidth={1.15}/></div>
          <div className="float-card float-top"><GraduationCap size={20}/><span>Shape your future</span></div>
          <div className="float-card float-bottom"><Users size={19}/><span>One college community</span></div>
          <div className="art-dot dot-one"></div><div className="art-dot dot-two"></div>
        </div>
      </section>

      <section className="access-card">
        <div className="card-heading">
          <div>
            <div className="step-label">{user ? 'WELCOME BACK' : step === 'campus' ? 'STEP 01 · CAMPUS' : step === 'role' ? 'STEP 02 · YOUR ROLE' : 'STEP 03 · SIGN IN'}</div>
            <h2>{user ? 'Your learning portal' : step === 'campus' ? 'Choose your campus' : step === 'role' ? 'How do you use the portal?' : 'Continue with Google'}</h2>
            <p>{user ? 'Your Cardek Training College workspace.' : step === 'campus' ? 'Select the branch where you study or teach.' : step === 'role' ? 'Choose the account type that describes you.' : 'Use your Google account to access your college workspace.'}</p>
          </div>
          {campus && !user && <span className="campus-chip"><MapPin size={14}/>{campus}</span>}
        </div>

        {!user && step !== 'campus' && <button className="back-button" onClick={back}><ArrowLeft size={15}/> Back</button>}

        {!user && step === 'campus' && <div className="choice-grid">
          {['Kamangu', 'Rongai'].map((name, index) => <button className="choice-card" key={name} onClick={() => { setCampus(name); setNotice(''); }}>
            <span className="choice-icon"><Building2 size={25}/></span>
            <span className="choice-title">{name} Campus</span>
            <span className="choice-sub">{index === 0 ? 'Kamangu Branch' : 'Rongai Branch'}</span>
            <span className="choice-arrow"><ArrowRight size={18}/></span>
          </button>)}
        </div>}

        {!user && step === 'role' && <div className="choice-grid">
          <button className="choice-card" onClick={() => { setRole('student'); setNotice(''); }}>
            <span className="choice-icon"><GraduationCap size={25}/></span>
            <span className="choice-title">I am a Student</span>
            <span className="choice-sub">Access learning and college updates</span>
            <span className="choice-arrow"><ArrowRight size={18}/></span>
          </button>
          <button className="choice-card" onClick={() => { setRole('teacher'); setNotice(''); }}>
            <span className="choice-icon"><UserRound size={25}/></span>
            <span className="choice-title">I am a Teacher</span>
            <span className="choice-sub">Open your teaching workspace</span>
            <span className="choice-arrow"><ArrowRight size={18}/></span>
          </button>
        </div>}

        {!user && step === 'signin' && <div className="signin-area">
          <div className="selection-summary">
            <span><MapPin size={15}/>{campus} Campus</span><span><GraduationCap size={15}/>{role === 'teacher' ? 'Teacher account' : 'Student account'}</span>
          </div>
          <button className="google-button" onClick={signInWithGoogle} disabled={busy}>
            <span className="google-g">G</span>{busy ? 'Connecting…' : 'Continue with Google'}<ArrowRight size={18}/>
          </button>
          <p className="signin-note">Use the Google email you want associated with your college account.</p>
        </div>}

        {user && <div className="portal-area">
          <div className="user-row">
            <div className="avatar">{(user.user_metadata?.name || user.email || 'C').slice(0,1).toUpperCase()}</div>
            <div><strong>{user.user_metadata?.full_name || user.user_metadata?.name || 'College member'}</strong><small>{user.email}</small></div>
          </div>
          {!profile ? <div className="profile-confirm">
            <p>Confirm your portal details to finish setting up your account.</p>
            {role === 'teacher' && <div className="registration-fields"><label>Staff number <span>(if already assigned)</span><input value={staffNumber} onChange={e => setStaffNumber(e.target.value)} placeholder="Enter your staff number" /></label><label>Phone number<input value={phone} onChange={e => setPhone(e.target.value)} placeholder="07XX XXX XXX" inputMode="tel" /></label></div>}
            {role === 'student' && <div className="registration-fields"><label>Phone number<input value={phone} onChange={e => setPhone(e.target.value)} placeholder="07XX XXX XXX" inputMode="tel" /></label></div>}
            <div className="selection-summary"><span><MapPin size={15}/>{campus || 'Campus selected'}</span><span><GraduationCap size={15}/>{role || 'Role selected'}</span></div>
            <button className="primary-button" onClick={saveSelectedProfile} disabled={busy}>{busy ? 'Saving…' : 'Enter my portal'}<ArrowRight size={17}/></button>
          </div> : <div className="portal-welcome">
            <div className="portal-banner"><span className="portal-icon">{role === 'teacher' ? <BookMarked/> : <BookOpen/>}</span><div><small>{profile.branches?.name || campus + ' Campus'}</small><h3>{profile.role === 'teacher' ? 'Teacher Workspace' : 'Student Learning Space'}</h3></div></div>
            <div className="portal-features">
              {(profile.role === 'teacher'
                ? [['My subjects','Curriculum and subject allocation'],['Learning materials','Prepare and share class resources'],['My classes','Your assigned classes and learners']]
                : [['My learning','Your subjects and learning materials'],['Assignments','Tasks and class activities'],['College updates','Important notices and announcements']]
              ).map(([title, desc]) => <div className="feature-row" key={title}><span><BookOpen size={18}/></span><div><strong>{title}</strong><small>{desc}</small></div><span className="coming-soon">Coming next</span></div>)}
            </div>
            <p className="portal-hint">{profile.account_status === 'pending' ? 'Your registration has been received and is awaiting approval by the college administration.' : 'Your account is active. Assigned classes, subjects and curriculum will appear here.'}</p>
          </div>}
          <button className="signout-button" onClick={signOut}><LogOut size={15}/> Sign out</button>
        </div>}

        {notice && <div className="notice" role="status">{notice}</div>}
      </section>

      <footer className="footer"><span>© {new Date().getFullYear()} Cardek Training College</span><span>Learning for a brighter tomorrow</span></footer>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
