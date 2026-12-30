import React, { useEffect, useState } from 'react';
import { Camera, Save, UserRound } from 'lucide-react';

export default function StudentProfileCard({supabase,user,profile,onSaved}) {
  const [draft,setDraft]=useState({phone:profile.phone||'',date_of_birth:profile.date_of_birth||'',emergency_contact_name:profile.emergency_contact_name||'',emergency_contact_phone:profile.emergency_contact_phone||''});
  const [photo,setPhoto]=useState(null);
  const [photoUrl,setPhotoUrl]=useState('');
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  useEffect(()=>{let live=true;(async()=>{if(profile.passport_photo_path){const {data}=await supabase.storage.from('student-passports').createSignedUrl(profile.passport_photo_path,300);if(live)setPhotoUrl(data?.signedUrl||'');}})();return()=>{live=false};},[profile.passport_photo_path]);
  async function save(){
    setBusy(true);setNotice('');
    let path=profile.passport_photo_path||null;
    if(photo){
      if(!['image/jpeg','image/png'].includes(photo.type)||photo.size>5*1024*1024){setNotice('Choose a JPG or PNG passport photo under 5 MB.');setBusy(false);return;}
      const ext=photo.type==='image/png'?'png':'jpg';
      path=user.id+'/passport.'+ext;
      const {error}=await supabase.storage.from('student-passports').upload(path,photo,{upsert:true,contentType:photo.type});
      if(error){setNotice(error.message);setBusy(false);return;}
    }
    const {error}=await supabase.from('profiles').update({...draft,passport_photo_path:path,updated_at:new Date().toISOString()}).eq('id',user.id);
    if(error)setNotice(error.message);else{setNotice('Your student details and passport photo have been saved.');setPhoto(null);onSaved?.({...profile,...draft,passport_photo_path:path});}
    setBusy(false);
  }
  return <section className="student-profile-card"><div className="student-profile-title"><span><UserRound size={18}/></span><div><b>My student details</b><small>Keep your college contact information and passport photo up to date.</small></div></div>
    <div className="student-profile-grid"><label>Full name<input value={profile.full_name||''} readOnly/></label><label>Admission number<input value={profile.admission_number||''} readOnly placeholder="Issued by the college office"/></label><label>Campus<input value={profile.branches?.name||''} readOnly/></label><label>Contact phone<input value={draft.phone} onChange={e=>setDraft(v=>({...v,phone:e.target.value}))} placeholder="07xx xxx xxx"/></label><label>Date of birth<input type="date" value={draft.date_of_birth} onChange={e=>setDraft(v=>({...v,date_of_birth:e.target.value}))}/></label><label>Emergency contact name<input value={draft.emergency_contact_name} onChange={e=>setDraft(v=>({...v,emergency_contact_name:e.target.value}))}/></label><label>Emergency contact phone<input value={draft.emergency_contact_phone} onChange={e=>setDraft(v=>({...v,emergency_contact_phone:e.target.value}))}/></label></div>
    <div className="student-photo-upload">{photoUrl?<img src={photoUrl} alt="Your passport photo"/>:<span><Camera size={24}/></span>}<label>Passport-size photo<input type="file" accept="image/jpeg,image/png" onChange={e=>setPhoto(e.target.files?.[0]||null)}/><small>JPG or PNG, maximum 5 MB. Visible only to you and authorised college office staff.</small></label></div>
    {notice&&<p className="course-notice">{notice}</p>}<button className="primary-button compact" onClick={save} disabled={busy}><Save size={15}/>{busy?'Saving…':'Save student details'}</button>
  </section>;
}
