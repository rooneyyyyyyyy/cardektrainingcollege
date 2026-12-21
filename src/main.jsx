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
  const [teacherCourses, setTeacherCourses] = useState([]);
  const [collegeCourses, setCollegeCourses] = useState([]);
  const [campusList, setCampusList] = useState([]);
  const [courseCounts, setCourseCounts] = useState({});
  const [courseBusy, setCourseBusy] = useState(false);
  const [courseNotice, setCourseNotice] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [newCourseOpen, setNewCourseOpen] = useState(false);
  const [newCourse, setNewCourse] = useState({ name: '', course_code: '', description: '', duration: '', fee_kes: '0' });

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

  useEffect(() => {
    if (profile?.role === 'teacher' && profile?.account_status === 'active' && profile?.branch_id && user?.id) {
      loadTeacherDashboard();
    }
  }, [profile?.id, profile?.role, profile?.account_status, profile?.branch_id, user?.id]);

  async function loadTeacherDashboard() {
    if (!supabase || !user?.id || !profile?.branch_id) return;
    setCourseBusy(true);
    setCourseNotice('');
    const [branchesResult, catalogueResult, assignmentsResult] = await Promise.all([
      supabase.from('branches').select('id,code,name,is_main').order('is_main', { ascending: false }).order('name'),
      supabase.from('courses').select('id,course_code,name,description,duration,fee_kes,is_published').eq('is_published', true).order('name'),
      supabase.from('teacher_course_assignments').select('id,course_id,branch_id,courses(id,course_code,name,description,duration,fee_kes)').eq('teacher_id', user.id).eq('branch_id', profile.branch_id)
    ]);
    const error = branchesResult.error || catalogueResult.error || assignmentsResult.error;
    if (error) {
      setCourseNotice(error.message);
      setCourseBusy(false);
      return;
    }
    const branches = branchesResult.data || [];
    const assignments = assignmentsResult.data || [];
    setCampusList(branches);
    setCollegeCourses(catalogueResult.data || []);
    setTeacherCourses(assignments);
    const counts = {};
    await Promise.all(assignments.map(async (assignment) => {
      const { data, error: countError } = await supabase.from('enrolments').select('branch_id').eq('course_id', assignment.course_id).eq('status', 'active');
      if (countError) {
        counts[assignment.course_id] = { error: countError.message, byBranch: {} };
        return;
      }
      const byBranch = {};
      for (const branch of branches) byBranch[branch.id] = 0;
      for (const enrolment of (data || [])) byBranch[enrolment.branch_id] = (byBranch[enrolment.branch_id] || 0) + 1;
      counts[assignment.course_id] = { byBranch, total: (data || []).length };
    }));
    setCourseCounts(counts);
    setCourseBusy(false);
  }

  async function assignCourse(courseId) {
    if (!courseId || !profile?.branch_id || !user?.id) return;
    setCourseBusy(true);
    setCourseNotice('');
    const { error } = await supabase.from('teacher_course_assignments').insert({ teacher_id: user.id, course_id: courseId, branch_id: profile.branch_id, assigned_by: null });
    if (error && !String(error.message).toLowerCase().includes('duplicate')) setCourseNotice(error.message);
    else setCourseNotice('Course added to your teaching list for ' + (profile.branches?.name || campus) + '.');
    setSelectedCourseId('');
    await loadTeacherDashboard();
  }

  async function createCourse() {
    const title = newCourse.name.trim();
    if (!title) { setCourseNotice('Enter the course name first.'); return; }
    setCourseBusy(true);
    setCourseNotice('');
    const generatedCode = newCourse.course_code.trim().toUpperCase() || ('CAR-' + title.replace(/[^A-Za-z0-9 ]/g, '').split(/\\s+/).map(word => word[0]).join('').slice(0, 8).toUpperCase());
    const { data, error } = await supabase.from('courses').insert({
      course_code: generatedCode,
      name: title,
      description: newCourse.description.trim() || null,
      duration: newCourse.duration.trim() || null,
      fee_kes: Math.max(0, Number(newCourse.fee_kes) || 0),
      is_published: true,
      created_by: user.id
    }).select('id').single();
    if (error) {
      setCourseNotice(error.message);
      setCourseBusy(false);
      return;
    }
    const { error: assignError } = await supabase.from('teacher_course_assignments').insert({ teacher_id: user.id, course_id: data.id, branch_id: profile.branch_id, assigned_by: null });
    if (assignError) setCourseNotice('Course was created, but assigning it failed: ' + assignError.message);
    else setCourseNotice('New course created and added to your teaching list.');
    setNewCourse({ name: '', course_code: '', description: '', duration: '', fee_kes: '0' });
    setNewCourseOpen(false);
    await loadTeacherDashboard();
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
          {['Kamangu', 'Kabati', 'Rongai'].map((name, index) => <button className="choice-card" key={name} onClick={() => { setCampus(name); setNotice(''); }}>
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
            <div className="portal-banner"><span className="portal-icon">{profile.role === 'teacher' ? <BookMarked/> : <BookOpen/>}</span><div><small>{profile.branches?.name || campus + ' Campus'}</small><h3>{profile.role === 'teacher' ? 'Teacher Workspace' : 'Student Learning Space'}</h3></div></div>
            {profile.role === 'teacher' && profile.account_status !== 'active' ? <div className="teacher-pending"><ShieldCheck size={23}/><div><strong>Registration awaiting approval</strong><p>Your teacher account must be activated by college administration before you can manage courses and view student enrolments.</p></div></div> :
            profile.role === 'teacher' ? <section className="teacher-course-manager">
              <div className="course-manager-heading"><div><h3>My teaching courses</h3><p>Choose from the college catalogue or add a new course.</p></div><button className="outline-button" onClick={() => setNewCourseOpen(v => !v)}>{newCourseOpen ? 'Close' : '+ Add course'}</button></div>
              <div className="course-select-row"><select value={selectedCourseId} onChange={e => setSelectedCourseId(e.target.value)}><option value="">Select a college course…</option>{collegeCourses.filter(course => !teacherCourses.some(a => a.course_id === course.id)).map(course => <option key={course.id} value={course.id}>{course.course_code} — {course.name}</option>)}</select><button className="primary-button compact" disabled={!selectedCourseId || courseBusy} onClick={() => assignCourse(selectedCourseId)}>Add to my courses</button></div>
              {newCourseOpen && <div className="new-course-form"><h4>Create a college course</h4><div className="form-two"><label>Course name<input value={newCourse.name} onChange={e => setNewCourse({...newCourse,name:e.target.value})} placeholder="e.g. Community Health" /></label><label>Course code (optional)<input value={newCourse.course_code} onChange={e => setNewCourse({...newCourse,course_code:e.target.value})} placeholder="e.g. CAR-CH" /></label><label>Duration<input value={newCourse.duration} onChange={e => setNewCourse({...newCourse,duration:e.target.value})} placeholder="e.g. 6 months" /></label><label>Fee (KSh)<input type="number" min="0" value={newCourse.fee_kes} onChange={e => setNewCourse({...newCourse,fee_kes:e.target.value})} /></label></div><label className="full-field">Description<textarea value={newCourse.description} onChange={e => setNewCourse({...newCourse,description:e.target.value})} placeholder="Describe what this course covers" rows="3" /></label><button className="primary-button compact" disabled={courseBusy} onClick={createCourse}>{courseBusy ? 'Saving…' : 'Create course and assign to me'}</button></div>}
              {courseNotice && <div className="course-notice">{courseNotice}</div>}
              {courseBusy && teacherCourses.length === 0 ? <p className="portal-hint">Loading your teaching courses…</p> : teacherCourses.length === 0 ? <div className="empty-courses"><BookOpen size={24}/><strong>No courses selected yet</strong><p>Select a course from the college catalogue above, or add a new course.</p></div> : <div className="assigned-course-list">{teacherCourses.map(assignment => {const stats=courseCounts[assignment.course_id] || {byBranch:{},total:0};return <article className="assigned-course-card" key={assignment.id}><div className="assigned-course-top"><div><span className="course-code">{assignment.courses?.course_code}</span><h4>{assignment.courses?.name}</h4><p>{assignment.courses?.description || 'College course'}</p></div><div className="course-total"><strong>{stats.total ?? '—'}</strong><small>active students</small></div></div><div className="campus-enrolment-grid">{campusList.map(branch => <div className="campus-enrolment" key={branch.id}><span>{branch.name.replace(/ Branch$/i,'')}</span><strong>{stats.error ? '—' : (stats.byBranch?.[branch.id] ?? 0)}</strong></div>)}</div>{stats.error && <p className="course-error">{stats.error}</p>}</article>})}</div>}
              <button className="refresh-courses" onClick={loadTeacherDashboard} disabled={courseBusy}>↻ Refresh course and enrolment figures</button>
            </section> :
            <div className="portal-features">{[['My learning','Your subjects and learning materials'],['Assignments','Tasks and class activities'],['College updates','Important notices and announcements']].map(([title, desc]) => <div className="feature-row" key={title}><span><BookOpen size={18}/></span><div><strong>{title}</strong><small>{desc}</small></div><span className="coming-soon">Coming next</span></div>)}</div>}
            {profile.role !== 'teacher' && <p className="portal-hint">Your student learning space is connected to your campus.</p>}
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
