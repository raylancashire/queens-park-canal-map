'use strict';
const $=id=>document.getElementById(id);
const authURL='https://jjepxsrvqcwprjwcxekj.supabase.co', authKey='sb_publishable_zhLETs1BxtRGVUVpG_o2UA_jdjmraIS';
// Capture the implicit email callback before Supabase can consume its fragment.
function readPasswordLink(location){
 const hash=new URLSearchParams(location.hash.slice(1)), query=new URLSearchParams(location.search);
 const type=hash.get('type');
 if(hash.has('error')||hash.has('error_code')||query.has('error')||query.has('error_code'))return {error:true};
 if(type!=='invite'&&type!=='recovery')return null;
 return {type,access:hash.get('access_token'),refresh:hash.get('refresh_token')};
}
let passwordLink=readPasswordLink(window.location), recovering=!!passwordLink, setupClient=null, setupUser=null, setupBusy=false;
if(passwordLink){const clean=new URL(window.location.href);clean.hash='';for(const key of ['error','error_code','error_description'])clean.searchParams.delete(key);window.history.replaceState(null,'',clean.pathname+clean.search);}
const client=window.supabase?.createClient(authURL,authKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:!passwordLink,flowType:'implicit'}});
let adminRole=null, adminRequest=0, editingAdmin=null, editBusy=false;
function syncAdminTile(){ $('admin-management-tile').hidden=adminRole!=='super_admin'; }
let generation=0,allowed=false,records=[],activeUser=null,checkingUser=null;
let generatedReport=null,pdfBusy=false,pdfRevision=0;
function lock(){clearOrganisations();adminRole=null;syncAdminTile();clearAdminList();showAdminModule('home');activeUser=null;checkingUser=null;allowed=false;CanalQuality.resetSummary();records=[];window.CanalWordCloud?.clear();$('site-word-cloud-panel').open=false;generatedReport=null;++pdfRevision;$('pdf-output-panel').open=false;$('pdf-output-options').querySelector('[value="separate"]').checked=true;$('dashboard').hidden=true;$('report').replaceChildren();$('site').replaceChildren(new Option('All sites',''));for(const id of ['generate','csv','pdf','pdf-download','archive-save'])$(id).disabled=true;}
async function check(){if(recovering)return;const ticket=++generation;lock();$('login').hidden=true;$('logout').hidden=true;$('status').textContent='Checking access…';try{const {data,error}=await client.auth.getUser();if(ticket!==generation)return;if(error||!data.user){$('login').hidden=false;$('status').textContent='Sign in with your authorised email address.';return;}$('logout').hidden=false;const result=await client.from('canal_watch_admins').select('display_name,active,role').eq('user_id',data.user.id).eq('active',true).maybeSingle();if(ticket!==generation)return;if(result.error)throw result.error;if(!result.data){$('status').textContent='This account is not authorised for Canal Watch administration.';return;}adminRole=result.data.role;syncAdminTile();allowed=true;$('dashboard').hidden=false;CanalQuality.refreshSummary();$('status').textContent='Signed in: '+result.data.display_name;const response=await fetch('../freshwater.csv',{cache:'no-store'});if(!response.ok)throw Error('CSV HTTP '+response.status);const loaded=CanalReport.parse(await response.text());if(ticket!==generation||!allowed)return;records=loaded;activeUser=data.user.id;for(const site of CanalReport.sitesFor(records))$('site').add(new Option(site,site));await loadOrganisations(ticket);if(ticket!==generation||!allowed)return;restoreSettings();resetReport();}catch(e){if(ticket===generation)$('status').textContent='Unable to complete setup: '+e.message;}}
$('login').addEventListener('submit',async e=>{e.preventDefault();const button=e.target.querySelector('button');button.disabled=true;try{const {error}=await client.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});if(error)$('status').textContent=error.message;else{$('password').value='';await check();}}catch(e){$('status').textContent=e.message;}finally{button.disabled=false;}});
$('reset').onclick=async()=>{if(!$('email').reportValidity())return;const button=$('reset');button.disabled=true;try{const {error}=await client.auth.resetPasswordForEmail($('email').value.trim(),{redirectTo:'https://raylancashire.github.io/queens-park-canal-map/admin/'});$('status').textContent=error?error.message:'If eligible, check your email for the password setup link.';}catch(e){$('status').textContent=e.message;}finally{button.disabled=false;}};
function clearPasswordFields(){for(const id of ['new-password','confirm-password']){$(id).value='';$(id).type='password';}$('show-passwords').checked=false;}
function failPasswordLink(message){setupClient=null;setupUser=null;passwordLink=null;clearPasswordFields();$('recovery').hidden=true;$('password-link-error').hidden=false;$('password-link-message').textContent=message;$('login').hidden=true;$('logout').hidden=true;$('status').textContent='Password setup could not continue.';}
async function verifySetupAccount(){
 const {data,error}=await setupClient.auth.getUser();
 if(error||!data?.user||data.user.id!==setupUser.id)throw Error('The password setup session is no longer valid.');
 if(passwordLink.type==='invite'){
  const result=await setupClient.from('canal_watch_admins').select('user_id,active').eq('user_id',setupUser.id).eq('active',true).maybeSingle();
  if(result.error||!result.data)throw Error('This invitation does not have active Canal Watch administrator access. Contact your Super Administrator.');
 }
 return data.user;
}
async function openPasswordLink(){
 ++generation;lock();$('login').hidden=true;$('logout').hidden=true;$('status').textContent='Checking your email link…';
 if(passwordLink.error||!passwordLink.access||!passwordLink.refresh){failPasswordLink('The invitation or password reset link is invalid, expired or already used. Request a fresh link or use Forgotten your password if your account is already confirmed.');return;}
 try{
  // A separate in-memory client prevents an existing browser login from being used for this password change.
  setupClient=window.supabase.createClient(authURL,authKey,{auth:{storageKey:'canal-watch-password-setup',persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,flowType:'implicit'}});
  const result=await setupClient.auth.setSession({access_token:passwordLink.access,refresh_token:passwordLink.refresh});
  passwordLink.access=null;passwordLink.refresh=null;
  if(result.error||!result.data?.session||!result.data?.user)throw Error('The email link is invalid or expired. Request a fresh link.');
  setupUser=result.data.user;await verifySetupAccount();
  $('password-setup-email').textContent=setupUser.email||'';
  $('password-setup-title').textContent=passwordLink.type==='invite'?'Welcome to Canal Watch – create your password':'Reset your password';
  $('password-setup-intro').textContent=passwordLink.type==='invite'?'Your invitation has been accepted. Create a password to complete your account setup.':'Choose a new password for your shared Canal Watch login.';
  $('password-save').textContent=passwordLink.type==='invite'?'Set password and continue':'Save password and continue';
  $('recovery').hidden=false;$('status').textContent='Choose a password of at least 12 characters.';
 }catch(e){failPasswordLink(e.message||'Unable to verify the email link.');}
}
$('show-passwords').onchange=()=>{for(const id of ['new-password','confirm-password'])$(id).type=$('show-passwords').checked?'text':'password';};
$('password-link-back').onclick=()=>{window.location.replace(window.location.pathname);};
$('password-cancel').onclick=()=>{if(!setupBusy){clearPasswordFields();failPasswordLink('Password setup cancelled. If your email has been confirmed, use Forgotten your password to finish setup.');}};
$('recovery').onsubmit=async e=>{
 e.preventDefault();if(setupBusy||!recovering||!setupClient||!setupUser||!passwordLink||$('recovery').hidden)return;
 const password=$('new-password').value;
 if(password.length<12||password!==$('confirm-password').value){$('status').textContent='Enter at least 12 characters and make sure both passwords match.';return;}
 setupBusy=true;$('password-save').disabled=true;$('password-cancel').disabled=true;
 let saved=false;
 try{
  await verifySetupAccount();
  const {data,error}=await setupClient.auth.updateUser({password});if(error)throw error;
  if(data?.user?.id!==setupUser.id)throw Error('Unexpected account response. Use password recovery to check your account.');
  saved=true;clearPasswordFields();
  const {data:sessionData,error:sessionError}=await setupClient.auth.getSession();
  const session=sessionData?.session;
  if(sessionError||!session||session.user.id!==setupUser.id)throw Error('Password saved. Sign in with your new password.');
  const result=await client.auth.setSession({access_token:session.access_token,refresh_token:session.refresh_token});
  if(result.error||result.data?.user?.id!==setupUser.id)throw Error('Password saved. Sign in with your new password.');
  setupClient=null;setupUser=null;passwordLink=null;recovering=false;$('recovery').hidden=true;await check();
 }catch(e){if(saved)failPasswordLink('Your password was saved. Return to the Administration Centre, sign out of any other account and sign in with your new password.');else $('status').textContent=e.message||'Unable to save password.';}finally{setupBusy=false;$('password-save').disabled=false;$('password-cancel').disabled=false;}
};
$('logout').onclick=async()=>{try{const key=settingsKey();if(key)sessionStorage.removeItem(key);}catch(e){}++generation;lock();const {error}=await client.auth.signOut();if(error){$('status').textContent=error.message;return;}await check();};

function showAdminModule(name){
 const valid=['home','reports','inventory','quality','archive','administrators'];
 if(!valid.includes(name))name='home';
 if(name!=='home'&&!allowed)return;
 if(name==='administrators'&&adminRole!=='super_admin')name='home';
 for(const id of valid)$('admin-'+id).hidden=id!==name;
 $('admin-back').hidden=name==='home';
 if(name==='administrators')loadAdminList();else clearAdminList();
 if(name==='reports'&&activeUser){loadOrganisations(generation);refreshWordCloud();}
 if(name==='inventory')CanalInventory.load();else CanalInventory.clear();
 if(name==='quality')CanalQuality.load();else CanalQuality.clear();
 if(name==='archive'){CanalArchive.load();CanalMonthly.load();}else {CanalArchive.clear();CanalMonthly.clear();}
}
for(const tile of document.querySelectorAll('[data-admin-target]'))tile.addEventListener('click',()=>showAdminModule(tile.dataset.adminTarget));
$('admin-back').onclick=()=>{showAdminModule('home');if(allowed)CanalQuality.refreshSummary();};

function clearAdminList(){
 ++adminRequest;
 closeEdit(); $('admin-edit-status').textContent='';
 $('admin-invite-panel').open=false; $('admin-invite-form').reset(); syncInviteMode(); $('admin-invite-status').textContent='';
 $('admin-list-content').hidden=true;
 $('admin-list-rows').replaceChildren();
 $('admin-list-status').textContent='';
 for(const id of ['admin-total','admin-active','admin-inactive','admin-super','admin-pending'])$(id).textContent='0';
 $('admin-refresh').disabled=false;
}
async function loadAdminList(){
 clearAdminList();
 if(!allowed||$('admin-administrators').hidden)return;
 if(adminRole!=='super_admin'){$('admin-list-status').textContent='Only active Super Administrators can view the administrator list.';return;}
 const ticket=adminRequest, sessionGeneration=generation;
 const current=()=>ticket===adminRequest&&sessionGeneration===generation&&allowed&&adminRole==='super_admin'&&!$('admin-administrators').hidden;
 $('admin-list-status').textContent='Loading administrators…';
 try{
  const {data,error}=await client.rpc('canal_watch_admin_status');
  if(!current())return;
  if(error)throw error;
  if(!Array.isArray(data))throw Error('Unexpected response from the administrator service.');
  const rows=data;
  for(const r of rows){
   const tr=document.createElement('tr'), name=document.createElement('td');
   const strong=document.createElement('strong'), email=document.createElement('small');strong.textContent=r.display_name;email.textContent=r.email||'No email';name.append(strong,email);tr.append(name);
   for(const [i,value] of [r.role==='super_admin'?'Super Administrator':'Administrator',r.active?'Active':'Inactive',!r.auth_exists?'Login missing':r.email_confirmed_at?'Confirmed':'Awaiting confirmation',formatAccountDate(r.invited_at),formatAccountDate(r.last_sign_in_at),formatAccountDate(r.created_at)].entries()){const td=document.createElement('td');td.textContent=value;if(i===2)td.className=emailStatusClass(r);tr.append(td);}
   const td=document.createElement('td'), b=document.createElement('button');b.type='button';b.textContent='Edit';b.onclick=()=>openEdit(r,rows);td.append(b);tr.append(td);$('admin-list-rows').append(tr);
  }
  $('admin-pending').textContent=rows.filter(r=>r.auth_exists&&!r.email_confirmed_at).length;
  $('admin-total').textContent=rows.length;
  $('admin-active').textContent=rows.filter(r=>r.active===true).length;
  $('admin-inactive').textContent=rows.filter(r=>r.active!==true).length;
  $('admin-super').textContent=rows.filter(r=>r.active===true&&r.role==='super_admin').length;
  $('admin-list-content').hidden=false;
  $('admin-list-status').textContent='Administrator list loaded successfully.';
 }catch(e){if(current()){$('admin-list-status').textContent=e.message;}}
}
$('admin-refresh').onclick=loadAdminList;
let invitationBusy=false, checkedEmail=null, emailState=null, emailCheckTicket=0;
function formatAccountDate(value){if(!value)return '—';const date=new Date(value);return Number.isNaN(date.getTime())?'—':date.toLocaleString('en-GB',{timeZone:'Europe/London',dateStyle:'short',timeStyle:'short'});}
function syncInviteMode(){++emailCheckTicket;checkedEmail=null;emailState=null;$('invite-send').disabled=true;$('invite-send').textContent='Check account first';$('invite-check-status').textContent='';$('invite-check').disabled=false;}
$('invite-email').oninput=syncInviteMode;
$('invite-check').onclick=async()=>{
 if(invitationBusy||!allowed||adminRole!=='super_admin'||$('admin-administrators').hidden||$('admin-list-content').hidden||!$('invite-email').reportValidity())return;
 syncInviteMode();const ticket=emailCheckTicket, request=adminRequest, session=generation, email=$('invite-email').value.trim();
 const current=()=>ticket===emailCheckTicket&&request===adminRequest&&session===generation&&allowed&&adminRole==='super_admin'&&!$('admin-administrators').hidden&&email===$('invite-email').value.trim();
 $('invite-check').disabled=true;$('invite-check-status').textContent='Checking account…';
 try{const {data,error}=await client.rpc('canal_watch_check_email',{p_email:email});if(error)throw error;if(!current())return;
 const messages={new:'No existing account found. An invitation is required.',existing:'Confirmed existing account found. No invitation needed; existing login retained.',administrator:'Already a Canal Watch administrator. Use Edit to change or reactivate access.',unconfirmed:'Existing unconfirmed login. Resolve confirmation in Supabase Authentication before authorising.',unavailable:'Account is not eligible for authorisation.'};
 if(!messages[data?.state])throw Error('Unexpected account status.');checkedEmail=email;emailState=data.state;$('invite-check-status').textContent=messages[emailState];$('invite-send').disabled=!['new','existing'].includes(emailState);$('invite-send').textContent=emailState==='new'?'Send invitation':emailState==='existing'?'Authorise existing account':'Account not eligible';
 }catch(e){if(current())$('invite-check-status').textContent=e.message||'Unable to check account.';}finally{if(current())$('invite-check').disabled=false;}
};
$('invite-cancel').onclick=()=>{$('admin-invite-form').reset();syncInviteMode();$('admin-invite-panel').open=false;};
$('admin-invite-form').onsubmit=async e=>{
 e.preventDefault();
 if(invitationBusy||!allowed||adminRole!=='super_admin'||$('admin-administrators').hidden||$('admin-list-content').hidden||!e.target.reportValidity())return;
 const email=$('invite-email').value.trim(),display_name=$('invite-name').value.trim(),role=$('invite-role').value;
 if(!display_name||!email||!['admin','super_admin'].includes(role))return;
 if(email!==checkedEmail||!['new','existing'].includes(emailState))return;
 const existing=emailState==='existing';
 if(!window.confirm((existing?'Authorise existing account ':'Send an administrator invitation to ')+email+' with role '+role+'?'))return;
 const ticket=adminRequest, sessionGeneration=generation;
 const current=()=>ticket===adminRequest&&generation===sessionGeneration&&allowed&&adminRole==='super_admin'&&!$('admin-administrators').hidden;
 invitationBusy=true;$('invite-send').disabled=true;$('admin-invite-status').textContent=existing?'Authorising account…':'Sending invitation…';
 try{
  if(existing){
   const {error}=await client.rpc('authorise_canal_watch_admin',{p_email:email,p_display_name:display_name,p_role:role});
   if(error)throw error;
   if(!current())return;
   await loadAdminList();
   if(generation===sessionGeneration&&allowed&&adminRole==='super_admin'&&!$('admin-administrators').hidden)$('admin-invite-status').textContent='Existing account authorised. No invitation sent.';
   return;
  }
  const preflight=await client.rpc('canal_watch_check_email',{p_email:email});if(preflight.error)throw preflight.error;if(!current())return;if(preflight.data?.state!=='new')throw Error('Account status changed. Check the email again before continuing.');
  const {data,error}=await client.functions.invoke('manage-canal-watch-admins',{body:{action:'invite',email,display_name,role}});
  if(!current())return;
  if(error){let message='Invitation outcome uncertain. Check Supabase Authentication and administrator records before retrying.';try{const body=await error.context?.json();if(typeof body?.error==='string')message=body.error;}catch{}throw Error(message);}
  if(!data?.success)throw Error('Unexpected response. Check Supabase before retrying.');
  await loadAdminList();
  if(generation===sessionGeneration&&allowed&&adminRole==='super_admin'&&!$('admin-administrators').hidden)$('admin-invite-status').textContent='Invitation requested. The recipient can create a password after accepting the email invitation. Delivery is not confirmed.';
 }catch(e){if(current())$('admin-invite-status').textContent=e.message+' Check existing accounts before retrying.';}
 finally{invitationBusy=false;syncInviteMode();}
};


function emailStatusClass(r){return !r.auth_exists?'email-status-missing':r.email_confirmed_at?'email-status-confirmed':'email-status-pending';}
function canResend(r){return !!(r&&r.active&&r.auth_exists&&r.invited_at&&!r.email_confirmed_at);}
function syncEditEmail(){
 const r=editingAdmin;
 $('edit-resend').disabled=editBusy||!canResend(r);
 const status=$('edit-email-status');status.className=r?emailStatusClass(r):'';
 status.textContent=!r?'':!r.auth_exists?'Login missing':r.email_confirmed_at?'Email address confirmed':'Awaiting email confirmation';
 $('edit-resend-note').textContent=!r?'':!r.auth_exists?'Invitation unavailable — shared login is missing.':r.email_confirmed_at?'Invitation not required — email address already confirmed.':!r.active?'Reactivate this administrator before resending an invitation.':!r.invited_at?'No prior invitation recorded. Check the account in Supabase Authentication.':'An outstanding invitation can be requested again. Delivery is not guaranteed.';
}
function closeEdit(){editingAdmin=null;$('admin-edit-form').hidden=true;$('admin-edit-form').reset();$('edit-role').disabled=false;$('edit-active').disabled=false;syncEditEmail();}
function openEdit(r,rows){
 if(editBusy||!allowed||adminRole!=='super_admin')return;
 editingAdmin=r;$('edit-name').value=r.display_name;$('edit-role').value=r.role;$('edit-active').checked=r.active===true;
 const protectedAccount=r.active===true&&r.role==='super_admin'&&rows.filter(x=>x.active===true&&x.role==='super_admin').length===1;
 $('edit-role').disabled=protectedAccount;$('edit-active').disabled=protectedAccount;
 $('edit-delete').disabled=protectedAccount||r.user_id===activeUser; $('edit-reset').disabled=!r.active||!r.email_confirmed_at;syncEditEmail();
 $('edit-protection').textContent=protectedAccount?'Last active Super Administrator: name can be edited, but access level and status are protected.':'';
 $('admin-edit-status').textContent='';$('admin-edit-form').hidden=false;$('edit-name').focus();
}
$('edit-cancel').onclick=closeEdit;
$('admin-edit-form').onsubmit=async e=>{
 e.preventDefault();if(editBusy||!editingAdmin||!allowed||adminRole!=='super_admin'||$('admin-administrators').hidden||!e.target.reportValidity())return;
 const target=editingAdmin, name=$('edit-name').value.trim(),role=$('edit-role').value,active=$('edit-active').checked;
 if(!name||!['admin','super_admin'].includes(role))return;
 if(!window.confirm('Save changes for '+target.display_name+'? Access level: '+role+'; status: '+(active?'Active':'Inactive')+'.'))return;
 const ticket=adminRequest, sessionGeneration=generation, actor=activeUser;
 const current=()=>ticket===adminRequest&&generation===sessionGeneration&&allowed&&adminRole==='super_admin'&&!$('admin-administrators').hidden;
 editBusy=true;syncEditEmail();$('edit-save').disabled=true;$('admin-edit-status').textContent='Saving changes…';
 try{
  const {error}=await client.rpc('manage_canal_watch_admin',{p_user_id:target.user_id,p_display_name:name,p_role:role,p_active:active});
  if(error)throw error;
  if(!current())return;
  if(target.user_id===actor){await check();return;}
  await loadAdminList();if(generation===sessionGeneration&&allowed&&adminRole==='super_admin'&&!$('admin-administrators').hidden)$('admin-edit-status').textContent='Administrator updated. Review the refreshed list.';
 }catch(error){if(current())$('admin-edit-status').textContent=error.message||'Unable to save changes. Refresh the list before retrying.';}
 finally{editBusy=false;syncEditEmail();$('edit-save').disabled=false;}
};


async function extraAdminAction(action){
 if(editBusy||!editingAdmin||!allowed||adminRole!=='super_admin'||$('admin-administrators').hidden)return;
 const target=editingAdmin, ticket=adminRequest, sessionGeneration=generation;
 const current=()=>ticket===adminRequest&&generation===sessionGeneration&&allowed&&adminRole==='super_admin'&&!$('admin-administrators').hidden;
 if(action==='delete'&&(target.user_id===activeUser||$('edit-delete').disabled))return;
 if(action==='reset'&&!target.active)return;
 if(!window.confirm(action==='delete'?'Permanently remove Canal Watch administrator access for '+target.display_name+'? The shared login will remain.':'Send a password reset email to '+target.display_name+'? This is for the shared login.'))return;
 editBusy=true;syncEditEmail();for(const id of ['edit-save','edit-delete','edit-reset','edit-cancel'])$(id).disabled=true;
 $('admin-edit-status').textContent=action==='delete'?'Removing administrator…':'Requesting password reset…';
 try{
  if(action==='delete'){
   const {error}=await client.rpc('delete_canal_watch_admin',{p_user_id:target.user_id});if(error)throw error;
   if(!current())return;await loadAdminList();
   if(generation===sessionGeneration&&allowed&&adminRole==='super_admin'&&!$('admin-administrators').hidden)$('admin-edit-status').textContent='Administrator removed. Shared login retained.';
  }else{
   const {data:email,error}=await client.rpc('canal_watch_admin_email',{p_user_id:target.user_id});if(error)throw error;
   if(!current())return;if(typeof email!=='string'||!email)throw Error('No confirmed email found.');
   const result=await client.auth.resetPasswordForEmail(email,{redirectTo:'https://raylancashire.github.io/queens-park-canal-map/admin/'});if(result.error)throw result.error;
   if(current())$('admin-edit-status').textContent='Password reset requested. Ask the recipient to check their inbox.';
  }
 }catch(e){if(current())$('admin-edit-status').textContent=e.message||'Request failed. Refresh before retrying.';}
 finally{editBusy=false;syncEditEmail();$('edit-save').disabled=$('edit-cancel').disabled=false;if(editingAdmin===target){$('edit-delete').disabled=target.user_id===activeUser||($('edit-role').disabled&&$('edit-active').disabled);$('edit-reset').disabled=!target.active||!target.email_confirmed_at;}}
}
$('edit-delete').onclick=()=>extraAdminAction('delete');
$('edit-reset').onclick=()=>extraAdminAction('reset');
$('edit-resend').onclick=async()=>{
 if(editBusy||!editingAdmin||!allowed||adminRole!=='super_admin'||$('admin-administrators').hidden||!canResend(editingAdmin)||$('edit-resend').disabled)return;
 const target=editingAdmin, ticket=adminRequest, session=generation;
 const current=()=>ticket===adminRequest&&session===generation&&allowed&&adminRole==='super_admin'&&!$('admin-administrators').hidden;
 if(!window.confirm('Resend invitation to '+target.email+'?'))return;
 editBusy=true;$('edit-resend').disabled=true;$('admin-edit-status').textContent='Requesting invitation…';
 try{const {data,error}=await client.functions.invoke('resend-canal-watch-invite',{body:{user_id:target.user_id}});if(error){let message=error.message;try{const body=await error.context?.json();message=body?.error||message;}catch{}throw Error(message);}if(!data?.success)throw Error('Unexpected response. Check Auth logs before retrying.');if(!current())return;await loadAdminList();if(session===generation&&allowed&&adminRole==='super_admin'&&!$('admin-administrators').hidden)$('admin-edit-status').textContent='Invitation requested. Delivery is not confirmed; check the recipient inbox.';}catch(e){if(current())$('admin-edit-status').textContent=e.message;}finally{editBusy=false;syncEditEmail();}
};

let orgs=[], orgReady=false, orgBusy=false, orgRequest=0;
const orgTable='canal_watch_report_organisations';
const orgKey=v=>v.trim().replace(/\s+/g,' ').toLowerCase();
const orgName=v=>v.trim().replace(/\s+/g,' ');
function clearOrganisations(){++orgRequest;orgs=[];orgReady=false;orgBusy=false;$('agency').replaceChildren(new Option('Environment Agency','ea'),new Option('Other agency or organisation','other'));$('custom-agency').value='';$('save-agency').checked=false;$('org-manager').open=false;$('org-search').value='';$('org-list').replaceChildren();$('org-status').textContent='';syncOrgEntry();}
function syncOrgEntry(){const custom=$('agency').value==='other';$('custom-agency-label').hidden=!custom;const name=orgName($('custom-agency').value);$('save-agency').disabled=!orgReady||orgBusy||!custom||!name||orgs.some(r=>orgKey(r.name)===orgKey(name));if($('save-agency').disabled&&!orgBusy)$('save-agency').checked=false;$('org-refresh').disabled=orgBusy;$('agency').disabled=orgBusy;$('custom-agency').disabled=orgBusy;}
function renderOrganisations(preferred){const before=recipient(),old=$('agency').value;orgs.sort((a,b)=>a.name.localeCompare(b.name,'en-GB',{sensitivity:'base'}));const options=orgs.map(r=>new Option(r.name,r.id));options.push(new Option('Other agency or organisation','other'));$('agency').replaceChildren(...options);const chosen=preferred|| (old==='ea'?orgs.find(r=>orgKey(r.name)==='environment agency')?.id:old);if(chosen&&options.some(o=>o.value===chosen))$('agency').value=chosen;else{$('agency').value='other';$('custom-agency').value=before;}$('save-agency').checked=false;syncOrgEntry();renderOrgList();if(before!==recipient()&&activeUser&&$('admin-reports').hidden===false)resetReport();}
function renderOrgList(){const list=$('org-list');list.replaceChildren();const term=orgKey($('org-search').value);for(const r of orgs.filter(r=>orgKey(r.name).includes(term))){const row=document.createElement('div');row.className='org-row';const input=document.createElement('input');input.value=r.name;input.maxLength=150;input.setAttribute('aria-label','Rename '+r.name);input.disabled=orgBusy||!orgReady;const rename=document.createElement('button');rename.type='button';rename.textContent='Rename';rename.disabled=orgBusy||!orgReady;rename.onclick=()=>changeOrganisation(r,orgName(input.value),false);const remove=document.createElement('button');remove.type='button';remove.textContent='Remove';remove.className='org-remove';remove.disabled=orgBusy||!orgReady;remove.onclick=()=>changeOrganisation(r,'',true);row.append(input,rename,remove);list.append(row);}if(!list.children.length)list.textContent=orgReady?'No matching saved organisations.':'Saved list unavailable.';}
async function loadOrganisations(ticket=generation,preferred){if(!allowed||orgBusy)return false;const request=++orgRequest;try{const {data,error}=await client.from(orgTable).select('id,name').order('name');if(ticket!==generation||request!==orgRequest||!allowed)return false;if(error)throw error;const previous=recipient(),old=$('agency').value;orgs=data||[];if(old==='ea'&&!orgs.some(r=>orgKey(r.name)==='environment agency')){$('agency').value='other';$('custom-agency').value='';}if(old!=='ea'&&old!=='other'&&!orgs.some(r=>r.id===old)){$('agency').value='other';$('custom-agency').value=previous;}orgReady=true;renderOrganisations(preferred);if(previous!==recipient()&&!$('admin-reports').hidden)resetReport();$('org-status').textContent='';return true;}catch(e){if(ticket===generation&&request===orgRequest&&allowed){orgReady=false;syncOrgEntry();renderOrgList();$('org-status').textContent='Saved organisations unavailable: '+e.message+'. You can still enter a name for this report.';}return false;}}
async function saveOrganisation(raw,ticket){const name=orgName(raw);if(!orgReady||orgBusy||!allowed||!name||name.length>150)return false;++orgRequest;orgBusy=true;syncOrgEntry();renderOrgList();$('generate').disabled=true;let saved=false;try{const {data,error}=await client.from(orgTable).insert({name}).select('id,name').single();if(ticket!==generation||!allowed)return false;if(error)throw error;orgs.push(data);renderOrganisations(data.id);saved=true;$('org-status').textContent='Organisation saved to the shared list.';return true;}catch(e){if(ticket===generation&&allowed){$('org-status').textContent=e.code==='23505'?'Organisation already exists. Refresh the list and select it.':'Unable to save organisation: '+e.message+'. Untick Save to list to generate without saving.';}return false;}finally{if(ticket===generation){orgBusy=false;syncOrgEntry();renderOrgList();resetReport();if(saved)$('save-agency').checked=false;}}}
async function changeOrganisation(r,name,remove){if(!allowed||!orgReady||orgBusy||(!remove&&(!name||name.length>150)))return;if(!remove&&name===r.name)return;if(!remove&&orgs.some(x=>x.id!==r.id&&orgKey(x.name)===orgKey(name))){$('org-status').textContent='An organisation with that name already exists.';return;}if(remove&&!window.confirm('Remove '+r.name+' from the shared report list? Previous reports are unchanged.'))return;const ticket=generation;++orgRequest;orgBusy=true;syncOrgEntry();renderOrgList();try{const query=remove?client.from(orgTable).delete():client.from(orgTable).update({name});const {data,error}=await query.eq('id',r.id).eq('name',r.name).select('id,name');if(ticket!==generation||!allowed)return;if(error)throw error;if(data.length!==1)throw Error('This name has changed or access was refused. Refresh the list.');const wasSelected=$('agency').value===r.id;if(remove&&wasSelected){$('agency').value='other';$('custom-agency').value=r.name;}orgs=remove?orgs.filter(x=>x.id!==r.id):orgs.map(x=>x.id===r.id?data[0]:x);renderOrganisations();if(wasSelected)resetReport();$('org-status').textContent=remove?'Organisation removed.':'Organisation renamed.';}catch(e){if(ticket===generation&&allowed)$('org-status').textContent=e.message;}finally{if(ticket===generation){orgBusy=false;syncOrgEntry();renderOrgList();}}}
$('org-search').oninput=renderOrgList;
$('org-refresh').onclick=()=>loadOrganisations();
function settingsKey(){return activeUser?'canal-watch-report-settings:'+activeUser:null;}
function saveSettings(){const key=settingsKey();if(!allowed||!key)return;try{sessionStorage.setItem(key,JSON.stringify({site:$('site').value,agency:$('agency').value,custom:$('custom-agency').value,recipient:recipient(),from:$('date-from').value,to:$('date-to').value,datesOpen:$('report-period-panel').open,chartsOpen:$('chart-options-panel').open,chartsEnabled:$('charts-enabled').checked,pdfOpen:!$('site').value&&$('pdf-output-panel').open,pdfMode:pdfMode(),metrics:[...document.querySelectorAll('[name="chart-metric"]:checked')].map(e=>e.value)}));}catch(e){/* Storage may be disabled. */}}
function restoreSettings(){resetChartPreferences();try{const key=settingsKey(),v=key&&JSON.parse(sessionStorage.getItem(key));if(!v)return;if([...$('site').options].some(o=>o.value===v.site))$('site').value=v.site;const choice=v.agency==='ea'?(orgs.find(r=>orgKey(r.name)==='environment agency')?.id||'ea'):v.agency;if([...$('agency').options].some(o=>o.value===choice))$('agency').value=choice;else if(v.recipient||v.agency==='ea'){$('agency').value='other';v.custom=v.recipient||'Environment Agency';}$('custom-agency').value=v.custom||'';syncOrgEntry();$('date-from').value=v.from||'';$('date-to').value=v.to||'';$('report-period-panel').open=!!v.datesOpen;$('chart-options-panel').open=!!v.chartsOpen;$('charts-enabled').checked=v.chartsEnabled!==false;syncChartSwitch();$('pdf-output-panel').open=!$('site').value&&!!v.pdfOpen;$('pdf-output-options').querySelector('[value="'+(v.pdfMode==='both'&&$('pdf-output-panel').open?'both':'separate')+'"]').checked=true;if(Array.isArray(v.metrics))document.querySelectorAll('[name="chart-metric"]').forEach(e=>e.checked=v.metrics.includes(e.value));}catch(e){/* Keep defaults if stored preferences cannot be read. */}}
async function recheckCurrentUser(id){if(checkingUser===id)return;checkingUser=id;const ticket=generation;try{const {data,error}=await client.auth.getUser();if(ticket!==generation||activeUser!==id)return;if(error||data.user?.id!==id){await check();return;}const result=await client.from('canal_watch_admins').select('display_name,active,role').eq('user_id',id).eq('active',true).maybeSingle();if(ticket!==generation||activeUser!==id)return;if(result.error||!result.data){await check();return;}if(adminRole!==result.data.role){adminRole=result.data.role;syncAdminTile();clearAdminList();if(!$('admin-archive').hidden)CanalMonthly.load();if(!$('admin-administrators').hidden)showAdminModule(adminRole==='super_admin'?'administrators':'home');}}catch(e){if(ticket===generation&&activeUser===id)await check();}finally{if(checkingUser===id)checkingUser=null;}}

function siteRecords(){return records.filter(r=>!$('site').value||r.site===$('site').value);}
function period(){return $('report-period-panel').open?{from:$('date-from').value,to:$('date-to').value}:{from:'',to:''};}
function periodValid(){if(!$('report-period-panel').open)return true;const {from,to}=period();return $('date-from').validity.valid&&$('date-to').validity.valid&&(!from||!to||from<=to);}
function selected(){const {from,to}=period();return periodValid()?CanalReport.filterPeriod(siteRecords(),from,to):[];}
function periodLabel(){const {from,to}=period(),uk=d=>d.split('-').reverse().join('/');return !from&&!to?'All available dates':from&&to?uk(from)+' – '+uk(to):from?'From '+uk(from):'Up to '+uk(to);}
function updateCount(){if(!periodValid()){$('report-status').textContent='Enter a valid date range: From must not be after To.';return;}const rows=selected(),n=rows.length,sites=CanalReport.sitesFor(rows).length;const samples=n+' test sample'+(n===1?'':'s');$('report-status').textContent=$('site').value?samples+' at '+$('site').value:sites+' sampling site'+(sites===1?'':'s')+' · '+samples;const {from,to}=period();if(from||to){const undated=siteRecords().filter(r=>!CanalReport.validDateKey(r.key)).length;$('report-status').textContent+=' · '+periodLabel()+(undated?' · '+undated+' record(s) without a valid date excluded':'');}}
function recipient(){const v=$('agency').value;return v==='ea'?'Environment Agency':v==='other'?$('custom-agency').value.trim():(orgs.find(r=>r.id===v)?.name||'');}
function refreshWordCloud(){
 if(!$('site-word-cloud-panel').open||$('admin-reports').hidden||!window.CanalWordCloud)return;
 if(!allowed||!activeUser){window.CanalWordCloud.clear();return;}
 if(!periodValid()){window.CanalWordCloud.render([], 'Enter a valid date range: From must not be after To.');return;}
 const rows=selected(),scope=($('site').value||'All sites')+' · '+periodLabel();
 window.CanalWordCloud.render(rows,scope);
}
$('site-word-cloud-panel').addEventListener('toggle',refreshWordCloud);
function resetReport(){generatedReport=null;++pdfRevision;syncPDFControls();saveSettings();$('report').replaceChildren();$('pdf').disabled=$('pdf-download').disabled=$('csv').disabled=true;$('generate').textContent='Generate report';$('generate').disabled=!allowed||!selected().length||!recipient();updateCount();refreshWordCloud();}
function syncChartSwitch(){$('chart-options').disabled=!$('charts-enabled').checked;}
function resetChartPreferences(){
 $('charts-enabled').checked=true;
 $('chart-options-panel').open=false;
 document.querySelectorAll('[name="chart-metric"]').forEach(e=>{e.checked=e.defaultChecked;});
 syncChartSwitch();
}
CanalCharts.setup($('chart-metrics'),resetReport);
document.querySelectorAll('[name="chart-metric"]').forEach(e=>{e.defaultChecked=e.checked;});
$('charts-enabled').addEventListener('change',()=>{syncChartSwitch();resetReport();});
for(const [id,checked] of [['chart-all',true],['chart-clear',false]])$(id).onclick=()=>{document.querySelectorAll('[name="chart-metric"]').forEach(e=>e.checked=checked);resetReport();};
$('site').onchange=resetReport;
$('pdf-output-panel').addEventListener('toggle',()=>{++pdfRevision;syncPDFControls();saveSettings();});
$('pdf-output-options').addEventListener('change',()=>{++pdfRevision;syncPDFControls();saveSettings();});
$('report-period-panel').addEventListener('toggle',resetReport);
$('chart-options-panel').addEventListener('toggle',saveSettings);
for(const id of ['date-from','date-to'])$(id).oninput=resetReport;
$('date-clear').onclick=()=>{$('date-from').value=$('date-to').value='';resetReport();};
$('agency').onchange=()=>{$('save-agency').checked=false;syncOrgEntry();resetReport();};
$('custom-agency').oninput=()=>{syncOrgEntry();resetReport();};
function pdfMode(){return $('site').value||!$('pdf-output-panel').open?'combined':($('pdf-output-options').querySelector(':checked')?.value==='both'?'both':'separate');}
function syncPDFControls(){const panel=$('pdf-output-panel');panel.hidden=!!$('site').value;if(panel.hidden)panel.open=false;if(!panel.open)$('pdf-output-options').querySelector('[value="separate"]').checked=true;const zipped=pdfMode()!=='combined';$('pdf').textContent=zipped?'View combined PDF':'View PDF';$('pdf-download').textContent=zipped?'Download ZIP':'Download PDF';$('pdf').disabled=$('pdf-download').disabled=pdfBusy||!allowed||!generatedReport;$('archive-save').disabled=pdfBusy||!allowed||!generatedReport||!!generatedReport.archived;}
function renderReport(root,snapshot,focus){const rows=focus?snapshot.rows.filter(r=>r.site===focus):snapshot.rows;CanalReport.render(root,rows,snapshot.recipient,snapshot.periodLabel,snapshot.context,focus);root.dataset.reportSite=focus||'';if(snapshot.date)root.dataset.reportDate=snapshot.date;CanalCharts.render(root,rows,snapshot.charts,snapshot.context,snapshot.knownSites,focus,snapshot.range);}
$('generate').onclick=async()=>{if(!allowed||$('generate').disabled||orgBusy)return;const ticket=generation;const name=recipient();if($('agency').value==='other'&&$('save-agency').checked){if(!await saveOrganisation(name,ticket))return;if(ticket!==generation||!allowed||$('admin-reports').hidden||orgKey(recipient())!==orgKey(name))return;}const button=$('generate');button.disabled=true;button.textContent='Generating…';try{const {from,to}=period(),snapshot={rows:selected(),recipient:recipient(),periodLabel:periodLabel(),range:{from,to},context:CanalReport.filterPeriod(records,from,to),knownSites:CanalReport.sitesFor(records),charts:CanalCharts.options(),focus:$('site').value};const root=$('report');renderReport(root,snapshot,snapshot.focus);snapshot.date=root.dataset.reportDate;generatedReport=snapshot;++pdfRevision;$('csv').disabled=false;syncPDFControls();button.textContent='Report generated';updateCount();}catch(e){resetReport();$('report-status').textContent+=' · Report error: '+e.message;}};
function startPDF(){const snapshot=generatedReport,ticket=generation,revision=pdfRevision,mode=pdfMode(),root=$('report').cloneNode(true);const current=()=>allowed&&generation===ticket&&generatedReport===snapshot&&pdfRevision===revision&&pdfMode()===mode&&!$('admin-reports').hidden;pdfBusy=true;syncPDFControls();return {snapshot,mode,root,current};}
function finishPDF(job){pdfBusy=false;syncPDFControls();if(job.current())updateCount();}
async function outputPDF(){if(!allowed||$('pdf').disabled||pdfBusy||!generatedReport)return;let tab;const job=startPDF();let failure='';try{tab=window.open('','_blank');if(!tab)throw Error('Allow pop-ups for this site to view the PDF.');tab.opener=null;const pdf=await CanalPDF.create(job.root);if(!job.current()){if(!tab.closed)tab.close();return;}pdf.open({},tab);}catch(e){if(tab&&!tab.closed)tab.close();failure='PDF error: '+e.message;}finally{finishPDF(job);if(failure&&job.current())$('report-status').textContent=failure;}}
$('pdf').onclick=outputPDF;
$('pdf-download').onclick=async()=>{if(!allowed||$('pdf-download').disabled||pdfBusy||!generatedReport)return;const job=startPDF();let message='';try{const {snapshot,root,mode,current}=job;if(mode==='combined'){$('report-status').textContent='Preparing PDF…';const bytes=await CanalPDF.buffer(root);if(current()){CanalPDF.downloadBlob(new Blob([bytes],{type:'application/pdf'}),CanalPDF.filename(root));message='PDF download prepared.';}return;}if(!window.JSZip)throw Error('ZIP library could not load. Refresh and try again.');const zip=new window.JSZip(),used=new Set(),sites=CanalReport.sitesFor(snapshot.rows);if(mode==='both'){$('report-status').textContent='Preparing combined PDF…';const bytes=await CanalPDF.buffer(root);if(!current())return;zip.file(CanalPDF.uniqueFilename(root,used),bytes);}else{used.add(CanalPDF.filename(root).toLowerCase());}for(let i=0;i<sites.length;i++){if(!current())return;$('report-status').textContent='Preparing site PDF '+(i+1)+' of '+sites.length+'…';const siteRoot=document.createElement('article');renderReport(siteRoot,snapshot,sites[i]);const name=CanalPDF.uniqueFilename(siteRoot,used),bytes=await CanalPDF.buffer(siteRoot);if(!current())return;zip.file(name,bytes);}if(!current())return;$('report-status').textContent='Packaging PDF files…';const blob=await zip.generateAsync({type:'blob',compression:'STORE'});if(current()){CanalPDF.downloadBlob(blob,CanalPDF.zipFilename(root));message=(sites.length+(mode==='both'?1:0))+' PDF files packaged in ZIP.';}}catch(e){message='PDF export error: '+e.message;}finally{finishPDF(job);if(message&&job.current())$('report-status').textContent=message;}};
$('csv').onclick=()=>{if(allowed)CanalReport.download(selected());};
$('archive-save').onclick=async()=>{
 if(!allowed||$('archive-save').disabled||pdfBusy||!generatedReport)return;
 const job=startPDF();let failure='',saved=false;
 $('report-status').textContent='Saving combined PDF and CSV to Report Archive…';
 try{await CanalArchive.save(job.snapshot,job.root,job.current);job.snapshot.archived=true;saved=true;}
 catch(e){failure=e.message||'Unable to save report.';}
 finally{finishPDF(job);if(job.current())$('report-status').textContent=saved?'Report saved to Report Archive.':failure;}
};
CanalInventory.init(client,()=>allowed);
CanalQuality.init(()=>allowed);
CanalArchive.init(client,()=>allowed,()=>adminRole==='super_admin');
CanalMonthly.init(client,()=>allowed,()=>adminRole==='super_admin');
if(client){
 client.auth.onAuthStateChange((event,session)=>{
  if(recovering)return;
  if(event==='PASSWORD_RECOVERY'){recovering=true;setTimeout(()=>{++generation;lock();failPasswordLink('This password recovery link format is not supported here. Request a fresh password reset email.');},0);return;}
  if(event==='SIGNED_IN'&&allowed&&activeUser&&session?.user?.id===activeUser){const id=activeUser;setTimeout(()=>{if(allowed&&activeUser===id)recheckCurrentUser(id);},0);return;}
  if(['SIGNED_OUT','SIGNED_IN','INITIAL_SESSION'].includes(event))setTimeout(check,0);
 });
 if(passwordLink)openPasswordLink();
}else{$('status').textContent='Authentication library could not load. Refresh the page.';}
