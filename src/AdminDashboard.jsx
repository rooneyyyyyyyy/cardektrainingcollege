import React, { useEffect, useState } from 'react';
import { ShieldCheck, Users, BookOpen, RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react';

export default function AdminDashboard({ supabase, user }) {
  const [profiles, setProfiles] = useState([]);
  const [branches, setBranches] = useState([]);
  const [courses, setCourses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [drafts, setDrafts] = useState({});
  const [courseDraft, setCourseDraft] = useState({name:'',course_code:'',description:'',duration:'',fee_kes:'0'});
  const [assignment, setAssignment] = useState({teacher_id:'',course_id:'',branch_id:''});

  async function load() {
    setBusy(true); setNotice('');
    const [p,b,c] = await Promise.all([
      supabase.from('profiles').select('id,full_name,school_email,contact_email,phone,admission_number,staff_number,role,branch_id,account_status,passport_photo_path,branches(name)').order('created_at',{ascending:false}),
      supabase.from('branches').select('id,code,name,is_main').order('is_main',{ascending:false}).order('name'),
      supabase.from('courses').select('id,course_code,name,fee_kes,is_published').order('name')
    ]);
    const error = p.error || b.error || c.error;
    if (error) setNotice(error.message);
    else {
      setProfiles(p.data||[]); setBranches(b.data||[]); setCourses(c.data||[]);
      setTeachers((p.data||[]).filter(x=>x.role==='teacher'&&x.account_status==='active'));
      setDrafts(Object.fromEntries((p.data||[]).map(x=>[x.id,{role:x.role,account_status:x.account_status,branch_id:x.branch_id||'',admission_number:x.admission_number||'',staff_number:x.staff_number||'',full_name:x.full_name||''}])));
    }
    setBusy(false);
  }
  useEffect(()=>{load();},[]);

  async function saveProfile(id) {
    const d=drafts[id]||{};
    if (d.role!=='admin'&&!d.branch_id) {setNotice('Select a campus before activating this account.');return;}
    const {error}=await supabase.from('profiles').update({
      role:d.role, account_status:d.account_status, branch_id:d.role==='admin'?null:d.branch_id,
      admission_number:d.role==='student'?(d.admission_number.trim()||null):null,
      staff_number:d.role==='teacher'?(d.staff_number.trim()||null):null,
      full_name:d.full_name.trim()
    }).eq('id',id);
    if(error) setNotice(error.message); else {setNotice('College account updated.');await load();}
  }
  async function createCourse() {
    if(!courseDraft.name.trim()||!courseDraft.course_code.trim()){setNotice('Enter a course name and course code.');return;}
    setBusy(true);
    const {error}=await supabase.from('courses').insert({name:courseDraft.name.trim(),course_code:courseDraft.course_code.trim().toUpperCase(),description:courseDraft.description.trim()||null,duration:courseDraft.duration.trim()||null,fee_kes:Math.max(0,Number(courseDraft.fee_kes)||0),is_published:true,created_by:user.id});
    if(error)setNotice(error.message);else{setCourseDraft({name:'',course_code:'',description:'',duration:'',fee_kes:'0'});setNotice('Official course published to the college catalogue.');await load();}
    setBusy(false);
  }
  async function assignTeacher() {
    if(!assignment.teacher_id||!assignment.course_id||!assignment.branch_id){setNotice('Choose a teacher, course and campus.');return;}
    const {error}=await supabase.from('teacher_course_assignments').insert({teacher_id:assignment.teacher_id,course_id:assignment.course_id,branch_id:assignment.branch_id,assigned_by:user.id});
    if(error)setNotice(error.code==='23505'?'That teacher is already assigned to this course at this campus.':error.message);
    else {setAssignment({teacher_id:'',course_id:'',branch_id:''});setNotice('Teacher assigned to the course and campus.');}
  }
  async function viewPhoto(row) {
    if(!row.passport_photo_path)return;
    const {data,error}=await supabase.storage.from('student-passports').createSignedUrl(row.passport_photo_path,300);
    if(error)setNotice(error.message);else if(data?.signedUrl)window.open(data.signedUrl,'_blank','noopener,noreferrer');
  }

  return <section className="office-dashboard">
    <div className="office-heading"><div><span className="step-label">CARDEK COLLEGE OFFICE</span><h2>Admissions & academic administration</h2><p>Approve accounts, maintain official student records, publish courses and allocate teachers.</p></div><button className="outline-button" onClick={load} disabled={busy}><RefreshCw size={15}/> Refresh</button></div>
    {notice&&<div className="course-notice" role="status">{notice}</div>}
    <div className="office-stats"><article><Users/><span>Registered accounts</span><strong>{profiles.length}</strong></article><article><AlertCircle/><span>Awaiting approval</span><strong>{profiles.filter(p=>p.account_status==='pending').length}</strong></article><article><BookOpen/><span>Published courses</span><strong>{courses.filter(c=>c.is_published).length}</strong></article></div>
    <section className="office-panel"><h3><Users size={18}/> Admissions & account approvals</h3><p>Only the office assigns the official role, campus, admission number and staff number. A Google login by itself does not activate portal access.</p>
      {profiles.map(row=>{const d=drafts[row.id]||{};return <article className="office-account" key={row.id}>
        <div className="office-account-title"><div><strong>{row.full_name||'New college account'}</strong><small>{row.school_email||row.contact_email||row.id}</small></div><span className={'office-status '+row.account_status}>{row.account_status}</span></div>
        <div className="office-fields">
          <label>Full name<input value={d.full_name||''} onChange={e=>setDrafts(v=>({...v,[row.id]:{...v[row.id],full_name:e.target.value}}))}/></label>
          <label>Role<select value={d.role||'student'} onChange={e=>setDrafts(v=>({...v,[row.id]:{...v[row.id],role:e.target.value}}))}><option value="student">Student</option><option value="teacher">Teacher</option><option value="admin">Office admin</option></select></label>
          <label>Campus<select value={d.branch_id||''} disabled={d.role==='admin'} onChange={e=>setDrafts(v=>({...v,[row.id]:{...v[row.id],branch_id:e.target.value}}))}><option value="">Select campus</option>{branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
          {d.role==='student'?<label>Admission number<input value={d.admission_number||''} onChange={e=>setDrafts(v=>({...v,[row.id]:{...v[row.id],admission_number:e.target.value}}))} placeholder="e.g. CTC/2027/001"/></label>:d.role==='teacher'?<label>Staff number<input value={d.staff_number||''} onChange={e=>setDrafts(v=>({...v,[row.id]:{...v[row.id],staff_number:e.target.value}}))} placeholder="e.g. CTC/STAFF/001"/></label>:null}
          <label>Account status<select value={d.account_status||'pending'} onChange={e=>setDrafts(v=>({...v,[row.id]:{...v[row.id],account_status:e.target.value}}))}><option value="pending">Pending</option><option value="active">Active / approved</option><option value="suspended">Suspended</option></select></label>
        </div>
        <div className="office-account-actions">{row.passport_photo_path&&<button className="outline-button" onClick={()=>viewPhoto(row)}>View passport photo</button>}<button className="primary-button compact" onClick={()=>saveProfile(row.id)}>Save account</button></div>
      </article>})}
      {!profiles.length&&<p>No accounts have signed in yet. New Google sign-ins will appear here as pending accounts.</p>}
    </section>
    <section className="office-panel"><h3><BookOpen size={18}/> Official course catalogue</h3><p>Course creation and publication are reserved for the college office.</p>
      <div className="office-fields"><label>Course name<input value={courseDraft.name} onChange={e=>setCourseDraft(v=>({...v,name:e.target.value}))}/></label><label>Course code<input value={courseDraft.course_code} onChange={e=>setCourseDraft(v=>({...v,course_code:e.target.value}))}/></label><label>Duration<input value={courseDraft.duration} onChange={e=>setCourseDraft(v=>({...v,duration:e.target.value}))}/></label><label>Fee (KSh)<input type="number" min="0" value={courseDraft.fee_kes} onChange={e=>setCourseDraft(v=>({...v,fee_kes:e.target.value}))}/></label></div>
      <label className="office-description">Description<textarea rows="2" value={courseDraft.description} onChange={e=>setCourseDraft(v=>({...v,description:e.target.value}))}/></label><button className="primary-button compact" disabled={busy} onClick={createCourse}>Publish official course</button>
      <div className="office-course-list">{courses.map(c=><div key={c.id}><span><b>{c.course_code}</b> · {c.name}</span><small>{c.is_published?'Published':'Draft'} · KSh {Number(c.fee_kes||0).toLocaleString()}</small></div>)}</div>
    </section>
    <section className="office-panel"><h3><ShieldCheck size={18}/> Teacher course allocation</h3><p>Teachers can manage learning content only after the office assigns them to a course and campus.</p>
      <div className="office-fields"><label>Teacher<select value={assignment.teacher_id} onChange={e=>setAssignment(v=>({...v,teacher_id:e.target.value}))}><option value="">Choose teacher</option>{teachers.map(t=><option key={t.id} value={t.id}>{t.full_name} · {t.staff_number||t.school_email}</option>)}</select></label><label>Course<select value={assignment.course_id} onChange={e=>setAssignment(v=>({...v,course_id:e.target.value}))}><option value="">Choose course</option>{courses.map(c=><option key={c.id} value={c.id}>{c.course_code} — {c.name}</option>)}</select></label><label>Campus<select value={assignment.branch_id} onChange={e=>setAssignment(v=>({...v,branch_id:e.target.value}))}><option value="">Choose campus</option>{branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label></div><button className="primary-button compact" onClick={assignTeacher}>Assign teacher</button>
    </section>
    <div className="student-portal-footer"><CheckCircle2 size={16}/> Office actions are enforced by Supabase row-level security, not just by hiding buttons.</div>
  </section>;
}
