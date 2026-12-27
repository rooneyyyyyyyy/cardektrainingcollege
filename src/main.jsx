import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';
import {
  ArrowLeft, ArrowRight, BookOpen, Building2, CheckCircle2, GraduationCap,
  MapPin, ShieldCheck, Sparkles, Users, UserRound, BookMarked, LogOut,
  LayoutDashboard, ClipboardList, CalendarDays, LibraryBig, Search, Bell, Menu, ChevronRight
} from 'lucide-react';
import './style.css';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

function App() {
  const [campus, setCampus] = useState('');
  const [role, setRole] = useState(() => window.location.pathname === '/teacher' ? 'teacher' : window.location.pathname === '/student' ? 'student' : '');
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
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

  const [curriculumCourseId, setCurriculumCourseId] = useState('');
  const [curriculumModules, setCurriculumModules] = useState([]);
  const [curriculumAssessments, setCurriculumAssessments] = useState([]);
  const [curriculumResources, setCurriculumResources] = useState([]);
  const [curriculumBusy, setCurriculumBusy] = useState(false);
  const [moduleTitle, setModuleTitle] = useState('');
  const [moduleDescription, setModuleDescription] = useState('');
  const [lessonDrafts, setLessonDrafts] = useState({});
  const [assessmentDraft, setAssessmentDraft] = useState({title:'',assessment_type:'assignment',instructions:'',due_at:'',total_marks:'100'});
  const [resourceDraft, setResourceDraft] = useState({title:'',resource_type:'link',resource_url:''});
  const [selectedMaterialFile, setSelectedMaterialFile] = useState(null);
  const [studentCourses, setStudentCourses] = useState([]);
  const [studentLearning, setStudentLearning] = useState([]);
  const [availableCourses, setAvailableCourses] = useState([]);
  const [enrolmentBusy, setEnrolmentBusy] = useState('');
  const [enrolmentNotice, setEnrolmentNotice] = useState('');
  const [heroSlide, setHeroSlide] = useState(0);
  const [studentView, setStudentView] = useState('overview');
  const [teacherAssignments, setTeacherAssignments] = useState([]);
  const [teacherSubmissions, setTeacherSubmissions] = useState([]);
  const [assignmentDraft, setAssignmentDraft] = useState({course_id:'',title:'',instructions:'',due_at:''});
  const [studentAssignments, setStudentAssignments] = useState([]);
  const [studentSubmissionUrls, setStudentSubmissionUrls] = useState({});
  const [submissionBusy, setSubmissionBusy] = useState('');
  const [gradingDrafts, setGradingDrafts] = useState({});


  const publicProgrammes = [
    'Advanced CNA',
    'Caregiving',
    'Health Care',
    'Cosmetology',
    'Counselling',
    'Artificial Intelligence',
    'IT Assistant',
    'Orthopedics & Trauma',
    'Reflexology'
  ];

  const collegePhotos = [
    {src:'https://raw.githubusercontent.com/rooneyyyyyyyy/cardektrainingcollege/main/supabase/WhatsApp%20Image%202026-12-21%20at%2013.11.43.jpeg',label:'Celebrating achievement'},
    {src:'https://raw.githubusercontent.com/rooneyyyyyyyy/cardektrainingcollege/main/supabase/WhatsApp%20Image%202026-12-21%20at%2013.33.25.jpeg',label:'Practical hair and beauty training'},
    {src:'https://raw.githubusercontent.com/rooneyyyyyyyy/cardektrainingcollege/main/supabase/WhatsApp%20Image%202026-12-21%20at%2013.33.26.jpeg',label:'Cardek graduation day'},
    {src:'https://raw.githubusercontent.com/rooneyyyyyyyy/cardektrainingcollege/main/supabase/WhatsApp%20Image%202026-12-21%20at%2013.33.27.jpeg',label:'Hands-on beauty training'},
    {src:'https://raw.githubusercontent.com/rooneyyyyyyyy/cardektrainingcollege/main/supabase/WhatsApp%20Image%202026-12-21%20at%2013.34.56.jpeg',label:'Our graduates and college community'}
  ];

  useEffect(() => {
    const timer = window.setInterval(() => setHeroSlide(v => (v + 1) % collegePhotos.length), 5200);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (profile?.role === 'teacher' && profile?.account_status === 'active' && teacherCourses.length && !curriculumCourseId) {
      setCurriculumCourseId(teacherCourses[0].course_id);
    }
  }, [teacherCourses, profile?.role, profile?.account_status, curriculumCourseId]);

  useEffect(() => {
    if (profile?.role === 'teacher' && profile?.account_status === 'active' && curriculumCourseId) loadCurriculum();
  }, [curriculumCourseId, profile?.id, profile?.account_status]);

  useEffect(() => {
    if (profile?.role === 'student' && profile?.branch_id && user?.id) {
      loadAvailableCourses();
      loadStudentLearning();
    }
  }, [profile?.id, profile?.role, profile?.branch_id, user?.id]);

  async function loadCurriculum() {
    if (!supabase || !curriculumCourseId || !profile?.branch_id) return;
    setCurriculumBusy(true);
    const [m,l,a,r] = await Promise.all([
      supabase.from('course_modules').select('id,title,description,sort_order').eq('course_id',curriculumCourseId).eq('branch_id',profile.branch_id).order('sort_order'),
      supabase.from('course_lessons').select('id,module_id,title,content,video_url,resource_url,sort_order').order('sort_order'),
      supabase.from('course_assessments').select('id,title,assessment_type,instructions,due_at,total_marks,module_id').eq('course_id',curriculumCourseId).eq('branch_id',profile.branch_id).order('created_at',{ascending:false}),
      supabase.from('course_resources').select('id,title,resource_type,resource_url,module_id').eq('course_id',curriculumCourseId).eq('branch_id',profile.branch_id).order('created_at',{ascending:false})
    ]);
    if (m.error || l.error || a.error || r.error) setCourseNotice([m.error,l.error,a.error,r.error].find(Boolean)?.message || 'Could not load course content.');
    else {
      const moduleRows = m.data || [];
      const moduleIds = new Set(moduleRows.map(x=>x.id));
      setCurriculumModules(moduleRows.map(x=>({...x,lessons:(l.data||[]).filter(y=>y.module_id===x.id)})));
      setCurriculumAssessments(a.data || []);
      const resourceRows=await Promise.all((r.data||[]).map(async item=>({...item,resource_url:item.resource_url.startsWith('storage://')?(await supabase.storage.from('course-materials').createSignedUrl(item.resource_url.slice(10),3600)).data?.signedUrl||'':item.resource_url})));
      setCurriculumResources(resourceRows);
    }
    setCurriculumBusy(false);
  }

  async function addModule() {
    if (!moduleTitle.trim() || !curriculumCourseId) return;
    const {error} = await supabase.from('course_modules').insert({course_id:curriculumCourseId,branch_id:profile.branch_id,created_by:user.id,title:moduleTitle.trim(),description:moduleDescription.trim()||null,sort_order:curriculumModules.length+1});
    if(error) setCourseNotice(error.message);
    else {setModuleTitle('');setModuleDescription('');setCourseNotice('Module added to this campus course.');await loadCurriculum();}
  }

  async function addLesson(moduleId) {
    const draft = lessonDrafts[moduleId] || {};
    if(!draft.title?.trim()) {setCourseNotice('Enter a lesson title first.');return;}
    const module = curriculumModules.find(m=>m.id===moduleId);
    const {error}=await supabase.from('course_lessons').insert({module_id:moduleId,title:draft.title.trim(),content:draft.content?.trim()||null,video_url:draft.video_url?.trim()||null,resource_url:draft.resource_url?.trim()||null,sort_order:(module?.lessons?.length||0)+1});
    if(error) setCourseNotice(error.message);
    else {setLessonDrafts(v=>({...v,[moduleId]:{}}));setCourseNotice('Lesson saved.');await loadCurriculum();}
  }

  async function addAssessment() {
    if(!assessmentDraft.title.trim()) {setCourseNotice('Enter an assessment title.');return;}
    const {error}=await supabase.from('course_assessments').insert({course_id:curriculumCourseId,branch_id:profile.branch_id,teacher_id:user.id,title:assessmentDraft.title.trim(),assessment_type:assessmentDraft.assessment_type,instructions:assessmentDraft.instructions.trim()||null,due_at:assessmentDraft.due_at?new Date(assessmentDraft.due_at).toISOString():null,total_marks:Math.max(1,Number(assessmentDraft.total_marks)||100)});
    if(error) setCourseNotice(error.message);
    else {setAssessmentDraft({title:'',assessment_type:'assignment',instructions:'',due_at:'',total_marks:'100'});setCourseNotice('Assessment published to enrolled students.');await loadCurriculum();}
  }

  async function addResource() {
    if(!resourceDraft.title.trim() || (!resourceDraft.resource_url.trim() && !selectedMaterialFile)) {setCourseNotice('Add a material title and either a URL or a file.');return;}
    setCurriculumBusy(true);
    let finalUrl=resourceDraft.resource_url.trim();
    let finalType=resourceDraft.resource_type;
    if(selectedMaterialFile) {
      const safeName=selectedMaterialFile.name.replace(/[^a-zA-Z0-9._-]/g,'_');
      const path=user.id+'/'+curriculumCourseId+'/'+Date.now()+'-'+safeName;
      const {error:uploadError}=await supabase.storage.from('course-materials').upload(path,selectedMaterialFile,{upsert:false});
      if(uploadError) {setCourseNotice(uploadError.message);setCurriculumBusy(false);return;}
      finalUrl='storage://'+path;
      finalType='document';
    }
    const {error}=await supabase.from('course_resources').insert({course_id:curriculumCourseId,branch_id:profile.branch_id,teacher_id:user.id,title:resourceDraft.title.trim(),resource_type:finalType,resource_url:finalUrl});
    if(error) setCourseNotice(error.message);
    else {setResourceDraft({title:'',resource_type:'link',resource_url:''});setSelectedMaterialFile(null);setCourseNotice('Learning material added for enrolled students.');await loadCurriculum();}
    setCurriculumBusy(false);
  }

  async function loadAvailableCourses() {
    if (!supabase || !profile?.branch_id) return;
    const { data, error } = await supabase
      .from('teacher_course_assignments')
      .select('id,course_id,branch_id,courses(id,course_code,name,description,duration,fee_kes)')
      .eq('branch_id', profile.branch_id)
      .order('created_at', { ascending: false });
    if (error) { setEnrolmentNotice(error.message); return; }
    setAvailableCourses((data || []).filter(item => item.courses));
  }

  async function loadStudentLearning() {
    if (!supabase || !user?.id || !profile?.branch_id) return;
    const { data, error } = await supabase
      .from('enrolments')
      .select('id,course_id,status,courses(id,course_code,name,description,duration,fee_kes)')
      .eq('student_id', user.id)
      .eq('branch_id', profile.branch_id)
      .in('status', ['active', 'pending_payment']);
    if (error) { setEnrolmentNotice(error.message); return; }
    const rows = data || [];
    setStudentCourses(rows);
    const enrolledIds = rows.filter(row => row.status === 'active').map(row => row.course_id);
    if (enrolledIds.length) {
      const { data: assignmentRows, error: assignmentError } = await supabase.from('assignments')
        .select('id,course_id,title,instructions,due_at,status,courses(name,course_code)')
        .in('course_id', enrolledIds).eq('branch_id', profile.branch_id)
        .eq('status', 'published').order('due_at', { ascending: true });
      if (assignmentError) setEnrolmentNotice(assignmentError.message);
      else {
        const ids = (assignmentRows || []).map(a => a.id);
        let submissions = [];
        if (ids.length) {
          const result = await supabase.from('assignment_submissions')
            .select('id,assignment_id,submission_path,submitted_at,marks,feedback')
            .eq('student_id', user.id).in('assignment_id', ids);
          if (result.error) setEnrolmentNotice(result.error.message);
          else submissions = result.data || [];
        }
        setStudentAssignments((assignmentRows || []).map(a => ({...a, submission: submissions.find(s => s.assignment_id === a.id) || null})));
      }
    } else setStudentAssignments([]);
    const activeRows = rows.filter(row => row.status === 'active');
    const content = await Promise.all(activeRows.map(async row => {
      const courseId = row.course_id;
      const [m, a, r] = await Promise.all([
        supabase.from('course_modules').select('id,title,description,sort_order').eq('course_id', courseId).eq('branch_id', profile.branch_id).order('sort_order'),
        supabase.from('course_assessments').select('id,title,assessment_type,instructions,due_at,total_marks').eq('course_id', courseId).eq('branch_id', profile.branch_id).order('created_at', { ascending: false }),
        supabase.from('course_resources').select('id,title,resource_type,resource_url').eq('course_id', courseId).eq('branch_id', profile.branch_id).order('created_at', { ascending: false })
      ]);
      const modules = m.data || [];
      const moduleIds = modules.map(item => item.id);
      const lessons = moduleIds.length
        ? await supabase.from('course_lessons').select('id,module_id,title,content,video_url,resource_url').in('module_id', moduleIds)
        : { data: [] };
      const resources = await Promise.all((r.data || []).map(async item => ({
        ...item,
        resource_url: item.resource_url.startsWith('storage://')
          ? (await supabase.storage.from('course-materials').createSignedUrl(item.resource_url.slice(10), 3600)).data?.signedUrl || ''
          : item.resource_url
      })));
      return {
        course: row.courses,
        modules: modules.map(item => ({ ...item, lessons: (lessons.data || []).filter(lesson => lesson.module_id === item.id) })),
        assessments: a.data || [],
        resources
      };
    }));
    setStudentLearning(content);
  }

  async function enrolInCourse(course) {
    if (!course?.id || !user?.id || !profile?.branch_id) return;
    const existing = studentCourses.find(item => item.course_id === course.id);
    if (existing) {
      setEnrolmentNotice(existing.status === 'active' ? 'You are already enrolled in this course.' : 'Your enrolment request is awaiting payment confirmation.');
      return;
    }
    setEnrolmentBusy(course.id);
    setEnrolmentNotice('');
    const status = Number(course.fee_kes || 0) > 0 ? 'pending_payment' : 'active';
    const { error } = await supabase.from('enrolments').insert({
      student_id: user.id,
      course_id: course.id,
      branch_id: profile.branch_id,
      status,
      enrolled_at: status === 'active' ? new Date().toISOString() : null
    });
    if (error) {
      setEnrolmentNotice(error.code === '23505' ? 'You already have an enrolment record for this course. Refresh your portal.' : error.message);
    } else {
      setEnrolmentNotice(status === 'active'
        ? 'You are enrolled! This course and its teacher-published learning content are now in My Learning.'
        : 'Your course request is recorded. Payment confirmation is required before learning materials are unlocked.');
      await Promise.all([loadAvailableCourses(), loadStudentLearning()]);
    }
    setEnrolmentBusy('');
  }

  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  const step = user ? 'portal' : !campus ? 'campus' : !role ? 'role' : 'signin';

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
    const { data: assignmentRows, error: assignmentError } = await supabase
      .from('assignments')
      .select('id,course_id,branch_id,title,instructions,due_at,status,created_at,courses(name,course_code)')
      .eq('branch_id', profile.branch_id).order('created_at', { ascending: false });
    if (assignmentError) setCourseNotice(assignmentError.message);
    else {
      setTeacherAssignments(assignmentRows || []);
      const ids = (assignmentRows || []).map(a => a.id);
      if (ids.length) {
        const { data: submissions, error: submissionError } = await supabase
          .from('assignment_submissions')
          .select('id,assignment_id,student_id,submission_path,submitted_at,marks,feedback,profiles(full_name,school_email,contact_email)')
          .in('assignment_id', ids).order('submitted_at', { ascending: false });
        if (submissionError) setCourseNotice(submissionError.message);
        else setTeacherSubmissions(submissions || []);
      } else setTeacherSubmissions([]);
    }
    setCourseBusy(false);
  }


  async function publishAssignment() {
    if (!assignmentDraft.course_id || !assignmentDraft.title.trim() || !profile?.branch_id || !user?.id) {
      setCourseNotice('Choose a course and enter an assignment title.');
      return;
    }
    setCourseBusy(true);
    const { error } = await supabase.from('assignments').insert({
      course_id: assignmentDraft.course_id, branch_id: profile.branch_id,
      title: assignmentDraft.title.trim(), instructions: assignmentDraft.instructions.trim() || null,
      due_at: assignmentDraft.due_at ? new Date(assignmentDraft.due_at).toISOString() : null,
      created_by: user.id, status: 'published', published_at: new Date().toISOString()
    });
    if (error) setCourseNotice(error.message);
    else {
      setAssignmentDraft({course_id:assignmentDraft.course_id,title:'',instructions:'',due_at:''});
      setCourseNotice('Assignment published for students enrolled in this course.');
      await loadTeacherDashboard();
    }
    setCourseBusy(false);
  }

  async function gradeSubmission(submissionId) {
    const draft = gradingDrafts[submissionId] || {};
    const marks = draft.marks === '' || draft.marks === undefined ? null : Number(draft.marks);
    if (marks !== null && (!Number.isFinite(marks) || marks < 0)) {
      setCourseNotice('Enter a valid mark (zero or higher).'); return;
    }
    const { error } = await supabase.from('assignment_submissions')
      .update({ marks, feedback: (draft.feedback || '').trim() || null }).eq('id', submissionId);
    if (error) setCourseNotice(error.message);
    else { setCourseNotice('Grade and feedback saved. The student can now see the result.'); await loadTeacherDashboard(); }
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
    const generatedCode = newCourse.course_code.trim().toUpperCase() || ('CAR-' + title.replace(/[^A-Za-z0-9 ]/g, '').split(/\s+/).map(word => word[0]).join('').slice(0, 8).toUpperCase());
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
      options: { redirectTo: 'https://cardektrainingcollege.com' }
    });
    if (error) setNotice(error.message);
    setBusy(false);
  }

  useEffect(() => {
    const savedCampus = sessionStorage.getItem('cardek-campus');
    if (savedCampus) setCampus(savedCampus);
  }, []);

  async function saveSelectedProfile() {
    if (!supabase || !user) return;
    setBusy(true);
    const selectedCampus = campus || sessionStorage.getItem('cardek-campus');
    const selectedRole = role || sessionStorage.getItem('cardek-role');
    const { data: branch, error: branchError } = await supabase.from('branches').select('id,name').eq('code', String(selectedCampus).toUpperCase()).single();
    if (branchError || !branch) { setNotice('We could not find that campus. Please go back and select Kamangu, Rongai or Kabati.'); setBusy(false); return; }
    // Role, campus and approval status are protected by database policy.
    // Use the audited RPC rather than attempting a direct profile update.
    const { error: setupError } = await supabase.rpc('complete_cardek_profile', {
      p_role: selectedRole,
      p_branch_id: branch.id
    });
    if (setupError) {
      setNotice(setupError.message);
      setBusy(false);
      return;
    }

    // Contact details are not identity/authorization fields and can be saved separately.
    const { error: phoneError } = await supabase.from('profiles')
      .update({ phone: phone.trim() || null, updated_at: new Date().toISOString() })
      .eq('id', user.id);
    if (phoneError) {
      setNotice('Your portal access was created, but your phone number could not be saved: ' + phoneError.message);
      setBusy(false);
      return;
    }

    const { data: profileData, error: profileError } = await supabase
      .from('profiles')
      .select('*, branches(name)')
      .eq('id', user.id)
      .single();
    if (profileError) setNotice(profileError.message);
    else {
      setProfile(profileData);
      setCampus(selectedCampus);
      setRole(profileData.role);
      setNotice(profileData.role === 'teacher'
        ? 'Teacher registration submitted. Your account is awaiting college approval.'
        : 'Your student profile is ready.');
    }
    setBusy(false);
  }

  async function signOut() {
    if (supabase) await supabase.auth.signOut();
    setUser(null); setProfile(null); setRole(''); setCampus(''); setNotice(''); window.history.pushState({}, '', '/');
    sessionStorage.removeItem('cardek-campus');
    sessionStorage.removeItem('cardek-role');
  }

  function back() {
    setNotice('');
    if (role) { setRole(''); window.history.pushState({}, '', '/'); sessionStorage.removeItem('cardek-role'); }
    else if (campus) setCampus('');
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" onClick={(e) => { e.preventDefault(); setCampus(''); setRole(''); }}>
          <img className="brand-crest" src="/cardek-crest.svg" alt="Cardek Training College crest" />
          <span><strong>CARDEK</strong><small>TRAINING COLLEGE</small></span>
        </a>
        <div className="topbar-right"><span className="secure"><ShieldCheck size={15}/> Official College Portal</span></div>
      </header>

      {!role && !user && <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><Sparkles size={15}/> LEARN • TEACH • GROW</div>
          <h1>Your college.<br/><em>Your next chapter.</em></h1>
          <p>One connected digital space for Cardek Training College students and teachers at Kamangu, Rongai and Kabati.</p>
          <div className="hero-points">
            <span><CheckCircle2 size={16}/> Student learning space</span>
            <span><CheckCircle2 size={16}/> Teacher workspace</span>
            <span><CheckCircle2 size={16}/> Campus-based access</span>
          </div>
        </div>
        <div className="hero-art" aria-label="Cardek Training College campus photographs"><div className="hero-photo-stack">{collegePhotos.map((photo,index)=><img key={photo.src} src={photo.src} alt={photo.label} className={index===heroSlide?'hero-photo active':'hero-photo'} loading={index===0?'eager':'lazy'}/>)}</div><div className="hero-photo-caption">{collegePhotos[heroSlide].label}</div><div className="hero-photo-dots">{collegePhotos.map((p,i)=><button key={p.src} aria-label={'Show photo '+(i+1)} className={i===heroSlide?'active':''} onClick={()=>setHeroSlide(i)}/>)}</div>
          <div className="orbit orbit-one"></div><div className="orbit orbit-two"></div>
          <div className="book-stack"><BookOpen size={88} strokeWidth={1.15}/></div>
          <div className="float-card float-top"><GraduationCap size={20}/><span>Shape your future</span></div>
          <div className="float-card float-bottom"><Users size={19}/><span>One college community</span></div>
          <div className="art-dot dot-one"></div><div className="art-dot dot-two"></div>
        </div>
      </section>}


      {!user && !role && <section className="portal-entry-section" aria-label="Choose your college portal">
        <div className="portal-entry-heading"><span className="step-label">CARDEK ONLINE SERVICES</span><h2>Choose your portal</h2><p>Students and teachers have separate workspaces, connected to their campus.</p></div>
        <div className="portal-entry-grid">
          <button className="portal-entry-card student-entry" onClick={() => { window.history.pushState({}, '', '/student'); setRole('student'); setCampus(''); setNotice(''); sessionStorage.setItem('cardek-role','student'); sessionStorage.removeItem('cardek-campus'); }}>
            <span className="portal-entry-icon"><GraduationCap size={29}/></span><span className="portal-entry-title">Student Portal</span><span className="portal-entry-copy">Register, enrol in courses, access lessons, assignments and learning materials.</span><span className="portal-entry-action">Enter Student Portal <ArrowRight size={17}/></span>
          </button>
          <button className="portal-entry-card teacher-entry" onClick={() => { window.history.pushState({}, '', '/teacher'); setRole('teacher'); setCampus(''); setNotice(''); sessionStorage.setItem('cardek-role','teacher'); sessionStorage.removeItem('cardek-campus'); }}>
            <span className="portal-entry-icon"><BookMarked size={29}/></span><span className="portal-entry-title">Teacher Portal</span><span className="portal-entry-copy">Register, manage courses, publish lessons and assessments, and view student enrolments.</span><span className="portal-entry-action">Enter Teacher Portal <ArrowRight size={17}/></span>
          </button>
        </div>
      </section>}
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
          {['Kamangu', 'Rongai', 'Kabati'].map((name, index) => <button className="choice-card" key={name} onClick={() => { setCampus(name); setNotice(''); }}>
            <span className="choice-icon"><Building2 size={25}/></span>
            <span className="choice-title">{name} Campus</span>
            <span className="choice-sub">{name + ' Branch'}</span>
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
            {role === 'teacher' && <div className="registration-fields"><label>Phone number<input value={phone} onChange={e => setPhone(e.target.value)} placeholder="07XX XXX XXX" inputMode="tel" /></label></div>}
            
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

              {teacherCourses.length>0 && <div className="curriculum-panel">
                <div className="course-manager-heading"><div><h3>Course content & assessments</h3><p>Build the learning programme for students enrolled at your campus.</p></div></div>
                <label className="curriculum-course-picker">Manage course<select value={curriculumCourseId} onChange={e=>setCurriculumCourseId(e.target.value)}>{teacherCourses.map(a=><option key={a.course_id} value={a.course_id}>{a.courses?.course_code} — {a.courses?.name}</option>)}</select></label>
                <div className="curriculum-form"><h4>1. Add a module / topic</h4><input value={moduleTitle} onChange={e=>setModuleTitle(e.target.value)} placeholder="Module title e.g. Introduction to the subject"/><textarea value={moduleDescription} onChange={e=>setModuleDescription(e.target.value)} placeholder="Module overview and learning objectives" rows="2"/><button className="primary-button compact" onClick={addModule}>Add module</button></div>
                {curriculumBusy?<p className="portal-hint">Loading course content…</p>:curriculumModules.map(mod=><article className="curriculum-module" key={mod.id}><div><span className="course-code">MODULE {mod.sort_order}</span><h4>{mod.title}</h4><p>{mod.description}</p></div>{mod.lessons.map(lesson=><div className="curriculum-lesson" key={lesson.id}><b>{lesson.title}</b><p>{lesson.content}</p>{lesson.video_url&&<a href={lesson.video_url} target="_blank" rel="noreferrer">Video ↗</a>}{lesson.resource_url&&<a href={lesson.resource_url} target="_blank" rel="noreferrer">Notes ↗</a>}</div>)}<div className="curriculum-form compact-form"><strong>Add lesson to this module</strong><input placeholder="Lesson title" value={lessonDrafts[mod.id]?.title||''} onChange={e=>setLessonDrafts(v=>({...v,[mod.id]:{...v[mod.id],title:e.target.value}}))}/><textarea placeholder="Lesson notes / teaching content" rows="3" value={lessonDrafts[mod.id]?.content||''} onChange={e=>setLessonDrafts(v=>({...v,[mod.id]:{...v[mod.id],content:e.target.value}}))}/><div className="form-two"><input placeholder="Video URL (optional)" value={lessonDrafts[mod.id]?.video_url||''} onChange={e=>setLessonDrafts(v=>({...v,[mod.id]:{...v[mod.id],video_url:e.target.value}}))}/><input placeholder="Notes / file URL (optional)" value={lessonDrafts[mod.id]?.resource_url||''} onChange={e=>setLessonDrafts(v=>({...v,[mod.id]:{...v[mod.id],resource_url:e.target.value}}))}/></div><button className="outline-button" onClick={()=>addLesson(mod.id)}>Save lesson</button></div></article>)}
                <div className="curriculum-two-col">
                  <div className="curriculum-form"><h4>2. Publish assignment, CAT or exam</h4><input placeholder="Assessment title" value={assessmentDraft.title} onChange={e=>setAssessmentDraft(v=>({...v,title:e.target.value}))}/><select value={assessmentDraft.assessment_type} onChange={e=>setAssessmentDraft(v=>({...v,assessment_type:e.target.value}))}><option value="assignment">Assignment</option><option value="cat">CAT</option><option value="exam">Exam</option></select><textarea placeholder="Instructions for students" rows="3" value={assessmentDraft.instructions} onChange={e=>setAssessmentDraft(v=>({...v,instructions:e.target.value}))}/><div className="form-two"><label>Due date<input type="datetime-local" value={assessmentDraft.due_at} onChange={e=>setAssessmentDraft(v=>({...v,due_at:e.target.value}))}/></label><label>Total marks<input type="number" min="1" value={assessmentDraft.total_marks} onChange={e=>setAssessmentDraft(v=>({...v,total_marks:e.target.value}))}/></label></div><button className="primary-button compact" onClick={addAssessment}>Publish assessment</button>{curriculumAssessments.map(a=><div className="student-assessment" key={a.id}><b>{a.title}</b><small>{a.assessment_type.toUpperCase()} · {a.total_marks} marks</small></div>)}</div>
                  <div className="curriculum-form"><h4>3. Add learning material</h4><input placeholder="Material title" value={resourceDraft.title} onChange={e=>setResourceDraft(v=>({...v,title:e.target.value}))}/><select value={resourceDraft.resource_type} onChange={e=>setResourceDraft(v=>({...v,resource_type:e.target.value}))}><option value="link">Web link</option><option value="document">Document / notes</option><option value="video">Video</option></select><input type="url" placeholder="Paste material URL (optional if uploading a file)" value={resourceDraft.resource_url} onChange={e=>setResourceDraft(v=>({...v,resource_url:e.target.value}))}/><label className="file-picker">Or upload PDF, Office document, image or MP4 (max 50 MB)<input type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.jpg,.jpeg,.png,.mp4" onChange={e=>setSelectedMaterialFile(e.target.files?.[0]||null)}/></label>{selectedMaterialFile&&<small className="selected-file">Selected: {selectedMaterialFile.name}</small>}<button className="primary-button compact" onClick={addResource} disabled={curriculumBusy}>{curriculumBusy?'Uploading…':'Add material'}</button>{curriculumResources.map(r=><a className="student-resource" key={r.id} href={r.resource_url} target="_blank" rel="noreferrer">{r.title} ↗</a>)}</div>
                </div>
                <p className="portal-hint">Content is limited to this campus and is visible to students with an active enrolment in this course.</p>
              </div>}

<div className="curriculum-form assignment-publisher"><h4>Publish an assignment for enrolled students</h4><select value={assignmentDraft.course_id} onChange={e=>setAssignmentDraft(v=>({...v,course_id:e.target.value}))}><option value="">Choose a teaching course…</option>{teacherCourses.map(a=><option key={a.course_id} value={a.course_id}>{a.courses?.name || a.courses?.course_code}</option>)}</select><input value={assignmentDraft.title} onChange={e=>setAssignmentDraft(v=>({...v,title:e.target.value}))} placeholder="Assignment title"/><textarea rows="3" value={assignmentDraft.instructions} onChange={e=>setAssignmentDraft(v=>({...v,instructions:e.target.value}))} placeholder="Instructions and submission requirements"/><label>Due date <input type="datetime-local" value={assignmentDraft.due_at} onChange={e=>setAssignmentDraft(v=>({...v,due_at:e.target.value}))}/></label><button className="primary-button compact" disabled={courseBusy || !assignmentDraft.course_id || !assignmentDraft.title.trim()} onClick={publishAssignment}>Publish assignment</button></div><section className="teacher-submission-panel"><h3>Student submissions & marking</h3><p>Review submitted work and return marks and feedback.</p>{teacherSubmissions.length===0?<p className="portal-hint">No student submissions yet.</p>:teacherSubmissions.map(s=><article className="teacher-submission-card" key={s.id}><b>{s.profiles?.full_name || s.profiles?.contact_email || "Student"}</b><small>{teacherAssignments.find(a=>a.id===s.assignment_id)?.title || "Assignment"} · {new Date(s.submitted_at).toLocaleString()}</small><a href={s.submission_path} target="_blank" rel="noreferrer">Open submitted work ↗</a><label>Marks<input type="number" min="0" step="0.5" value={gradingDrafts[s.id]?.marks ?? s.marks ?? ""} onChange={e=>setGradingDrafts(v=>({...v,[s.id]:{...v[s.id],marks:e.target.value}}))}/></label><label>Feedback<textarea rows="2" value={gradingDrafts[s.id]?.feedback ?? s.feedback ?? ""} onChange={e=>setGradingDrafts(v=>({...v,[s.id]:{...v[s.id],feedback:e.target.value}}))}/></label><button className="outline-button" onClick={()=>gradeSubmission(s.id)}>Save grade & feedback</button></article>)}</section>              <button className="refresh-courses" onClick={loadTeacherDashboard} disabled={courseBusy}>↻ Refresh course and enrolment figures</button>
            </section> :
            <div className="student-portal-layout">
              <aside className="student-sidebar">
                <div className="student-sidebar-label">LEARNING MENU</div>
                {[
                  ['overview','Overview',LayoutDashboard],
                  ['courses','Course catalogue',Search],
                  ['learning','My courses',BookOpen],
                  ['assignments','Assignments & CATs',ClipboardList],
                  ['materials','Learning materials',LibraryBig]
                ].map(([key,label,Icon])=><button key={key} className={studentView===key?'active':''} onClick={()=>setStudentView(key)}><Icon size={18}/><span>{label}</span>{key==='courses'&&availableCourses.length>0&&<small>{availableCourses.length}</small>}</button>)}
                <div className="student-sidebar-campus"><span>MY CAMPUS</span><strong>{profile.branches?.name || campus + ' Campus'}</strong><small>Campus learning space</small></div>
              </aside>
              <div className="student-main-panel">
                <div className="student-page-heading">
                  <div><span className="student-eyebrow">CARDEK STUDENT PORTAL</span><h2>{({overview:'My learning dashboard',courses:'Explore courses',learning:'My enrolled courses',assignments:'Assignments & assessments',materials:'Learning library'})[studentView]}</h2><p>Welcome back, {user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0]}. Your learning starts here.</p></div>
                  <button className="student-refresh" onClick={()=>{loadAvailableCourses();loadStudentLearning();}}>↻ Refresh</button>
                </div>
                {enrolmentNotice&&<div className="course-notice">{enrolmentNotice}</div>}
                {studentView==='overview'&&<>
                  <div className="student-stat-grid">
                    <article><span>MY COURSES</span><strong>{studentLearning.length}</strong><small>Active enrolments</small></article>
                    <article><span>AVAILABLE</span><strong>{availableCourses.length}</strong><small>At your campus</small></article>
                    <article><span>ASSESSMENTS</span><strong>{studentLearning.reduce((n,x)=>n+x.assessments.length,0)}</strong><small>Published by teachers</small></article>
                    <article><span>PAYMENT PENDING</span><strong>{studentCourses.filter(x=>x.status==='pending_payment').length}</strong><small>Awaiting confirmation</small></article>
                  </div>
                  <div className="student-overview-grid">
                    <section className="student-overview-card">
                      <div className="student-section-title"><div><span>YOUR STUDIES</span><h3>Continue learning</h3></div><button onClick={()=>setStudentView('learning')}>View all <ChevronRight size={15}/></button></div>
                      {studentLearning.length===0?<div className="student-empty-inline"><BookOpen size={24}/><strong>You have no active courses yet</strong><p>Explore courses offered at {profile.branches?.name||campus+' Campus'} and enrol to begin.</p><button className="primary-button compact" onClick={()=>setStudentView('courses')}>Browse course catalogue <ArrowRight size={15}/></button></div>:studentLearning.slice(0,3).map(item=><button className="student-course-row" key={item.course?.id} onClick={()=>setStudentView('learning')}><span className="student-course-symbol"><BookOpen size={19}/></span><span><b>{item.course?.name}</b><small>{item.modules.length} modules · {item.assessments.length} assessments</small></span><ChevronRight size={17}/></button>)}
                    </section>
                    <section className="student-overview-card">
                      <div className="student-section-title"><div><span>DISCOVER</span><h3>Courses at your campus</h3></div><button onClick={()=>setStudentView('courses')}>Browse <ChevronRight size={15}/></button></div>
                      {availableCourses.length===0?<div className="student-empty-inline"><Search size={23}/><strong>No courses listed yet</strong><p>Your campus course catalogue will show courses as teachers publish them.</p></div>:availableCourses.slice(0,4).map(a=><div className="student-discover-row" key={a.id}><div><b>{a.courses?.name}</b><small>{a.courses?.course_code} · {Number(a.courses?.fee_kes)>0?'KSh '+Number(a.courses.fee_kes).toLocaleString():'Free'}</small></div><button onClick={()=>setStudentView('courses')}>View</button></div>)}
                    </section>
                  </div>
                  <section className="student-overview-card student-recent-assessments"><div className="student-section-title"><div><span>STAY ON TRACK</span><h3>Recent assessments</h3></div><button onClick={()=>setStudentView('assignments')}>View all <ChevronRight size={15}/></button></div>
                    {studentLearning.flatMap(x=>x.assessments.map(a=>({...a,courseName:x.course?.name}))).slice(0,4).length===0?<p className="student-muted">No assessments have been published for your active courses yet.</p>:studentLearning.flatMap(x=>x.assessments.map(a=>({...a,courseName:x.course?.name}))).slice(0,4).map(a=><div className="student-assessment-row" key={a.id}><span><ClipboardList size={17}/></span><div><b>{a.title}</b><small>{a.courseName} · {a.assessment_type.toUpperCase()}</small></div><time>{a.due_at?new Date(a.due_at).toLocaleDateString():'No due date'}</time></div>)}
                  </section>
                </>}
                {studentView==='courses'&&<section className="student-catalogue" id="student-catalogue">
                  <div className="course-manager-heading"><div><h3>Courses offered at {profile.branches?.name || campus + ' Campus'}</h3><p>Browse courses published by teachers at your campus and enrol online.</p></div></div>
                  {availableCourses.length===0?<div className="empty-courses"><BookOpen size={24}/><strong>No teacher-published courses yet</strong><p>Courses will appear here as soon as a teacher at your campus adds them to their teaching list.</p></div>:<div className="student-catalogue-grid">{availableCourses.map(assignment=>{const course=assignment.courses;const enrolled=studentCourses.find(item=>item.course_id===course.id);return <article className="student-catalogue-card" key={assignment.id}><span className="course-code">{course.course_code}</span><h4>{course.name}</h4><p>{course.description||'Course details will be provided by your teacher.'}</p><div className="student-course-meta"><span>{course.duration||'Duration to be confirmed'}</span><strong>{Number(course.fee_kes)>0?'KSh '+Number(course.fee_kes).toLocaleString():'Free'}</strong></div>{enrolled?<span className={enrolled.status==='active'?'enrolment-status active':'enrolment-status pending'}>{enrolled.status==='active'?'Enrolled · Open in My Courses':'Enrolment pending payment'}</span>:<button className="primary-button compact" disabled={enrolmentBusy===course.id} onClick={()=>enrolInCourse(course)}>{enrolmentBusy===course.id?'Submitting…':'Enrol in this course'}</button>}</article>})}</div>}
                </section>}
                {studentView==='learning'&&<section className="student-my-learning"><h3>My enrolled courses</h3>{studentLearning.length===0?<div className="empty-courses"><BookOpen size={24}/><strong>No active courses yet</strong><p>Enrol in a free course or wait for payment confirmation on a paid course to unlock its learning content.</p><button className="primary-button compact" onClick={()=>setStudentView('courses')}>Find a course</button></div>:studentLearning.map(item=><article className="student-course-card" key={item.course?.id}><h3>{item.course?.name}</h3><p>{item.course?.description}</p><div className="student-content-grid"><section><h4>Modules & lessons</h4>{item.modules.length===0&&<p className="student-muted">Your teacher has not added modules yet.</p>}{item.modules.map(mod=><div className="student-module" key={mod.id}><strong>{mod.title}</strong>{mod.description&&<p>{mod.description}</p>}{mod.lessons.map(lesson=><div className="student-lesson" key={lesson.id}><b>{lesson.title}</b>{lesson.content&&<p>{lesson.content}</p>}{lesson.video_url&&<a href={lesson.video_url} target="_blank" rel="noreferrer">Watch lesson video ↗</a>}{lesson.resource_url&&<a href={lesson.resource_url} target="_blank" rel="noreferrer">Open lesson notes ↗</a>}</div>)}</div>)}</section><section><h4>Course overview</h4><p className="student-muted">{item.modules.length} modules · {item.assessments.length} assessments · {item.resources.length} learning materials</p></section></div></article>)}</section>}
                {studentView==='assignments'&&<section className="student-my-learning"><h3>Assignments & submissions</h3>
                  {studentAssignments.length===0?<div className="empty-courses"><ClipboardList size={24}/><strong>No published assignments yet</strong><p>Assignments from your teachers will appear here when you are actively enrolled in their courses.</p></div>:studentAssignments.map(a=><article className="student-assignment-card" key={a.id}>
                    <div><span className="course-code">{a.courses?.course_code||'COURSE'}</span><h4>{a.title}</h4><p>{a.courses?.name}</p><p>{a.instructions||'Follow your teacher instructions.'}</p><small>{a.due_at?'Due '+new Date(a.due_at).toLocaleString():'No due date'}</small></div>
                    {a.submission?<div className="submission-result"><b>Submitted</b><a href={a.submission.submission_path} target="_blank" rel="noreferrer">View submitted work ↗</a><strong>{a.submission.marks===null?'Awaiting marking':'Marks: '+a.submission.marks}</strong>{a.submission.feedback&&<p>Teacher feedback: {a.submission.feedback}</p>}</div>:<div className="submission-form"><label>Share link to your completed work<input type="url" placeholder="https://…" value={studentSubmissionUrls[a.id]||''} onChange={e=>setStudentSubmissionUrls(v=>({...v,[a.id]:e.target.value}))}/></label><button className="primary-button compact" disabled={submissionBusy===a.id||!studentSubmissionUrls[a.id]?.trim()} onClick={async()=>{setSubmissionBusy(a.id);const link=studentSubmissionUrls[a.id].trim();const {error}=await supabase.from('assignment_submissions').insert({assignment_id:a.id,student_id:user.id,submission_path:link});if(error)setEnrolmentNotice(error.message);else{setStudentSubmissionUrls(v=>({...v,[a.id]:''}));setEnrolmentNotice('Your work has been submitted to your teacher.');await loadStudentLearning();}setSubmissionBusy('');}}>{submissionBusy===a.id?'Submitting…':'Submit work'}</button></div>}
                  </article>)}
                  <div className="student-assessment-archive"><h4>Course assessments & CATs</h4>{studentLearning.flatMap(x=>x.assessments.map(a=>({...a,courseName:x.course?.name}))).map(a=><article className="student-assessment-card" key={a.id}><b>{a.title}</b><small>{a.courseName} · {a.assessment_type.toUpperCase()} · {a.total_marks} marks</small><p>{a.instructions}</p></article>)}</div>
                </section>}
                {studentView==='materials'&&<section className="student-my-learning"><h3>Learning library</h3>{studentLearning.flatMap(x=>x.resources.map(r=>({...r,courseName:x.course?.name}))).length===0?<div className="empty-courses"><LibraryBig size={24}/><strong>No learning materials yet</strong><p>Materials shared by teachers for your active courses will appear here.</p></div>:studentLearning.flatMap(x=>x.resources.map(r=>({...r,courseName:x.course?.name}))).map(r=><a className="student-resource" key={r.id} href={r.resource_url} target="_blank" rel="noreferrer"><b>{r.title}</b><small> · {r.courseName}</small> ↗</a>)}</section>}
                {studentCourses.some(item=>item.status==='pending_payment')&&<section className="pending-enrolments"><h3>Enrolments awaiting payment</h3>{studentCourses.filter(item=>item.status==='pending_payment').map(item=><p key={item.id}>{item.courses?.name} — payment confirmation is required before learning materials unlock.</p>)}</section>}
                <div className="student-portal-footer"><ShieldCheck size={16}/> Your portal is connected to {profile.branches?.name||campus+' Campus'}. Course content is provided by your teachers.</div>
              </div>
            </div>}
            {profile.role !== 'teacher' && <p className="portal-hint">Your student learning space is connected to your campus.</p>}
          </div>}
          <button className="signout-button" onClick={signOut}><LogOut size={15}/> Sign out</button>
        </div>}

        {notice && <div className="notice" role="status">{notice}</div>}
      </section>

      {!role && !user && <section className="public-programmes" aria-labelledby="public-programmes-title">
        <div className="public-programmes-heading">
          <span className="step-label">EXPLORE OUR COURSES</span>
          <h2 id="public-programmes-title">Training programmes at Cardek Training College</h2>
          <p>Looking for where to study CNA (Certified Nursing Assistant) in Kenya? Cardek Training College's published course catalogue includes an Advanced CNA training programme, as well as Caregiving and Health Care. Explore the college's training options and confirm the details with admissions.</p>
        </div>
        <div className="public-programme-grid">
          {publicProgrammes.map(name => <article className="public-programme-card" key={name}>
            <BookOpen size={19} aria-hidden="true" />
            <h3>{name}</h3>
            {name === 'Advanced CNA' && <><p>Explore the Advanced CNA training programme listed in the college course catalogue.</p><a className="public-programme-link" href="/courses/advanced-cna/">View course details <ArrowRight size={14}/></a></>}
          </article>)}
        </div>
        <p className="public-programmes-note">For current entry requirements, course duration, fees, campus availability, practical training arrangements and awarding or regulatory details, confirm directly with Cardek Training College before enrolling.</p>
      </section>}

      {!role && !user && <footer className="footer"><span>© {new Date().getFullYear()} Cardek Training College</span><span>Learning for a brighter tomorrow</span></footer>}
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
