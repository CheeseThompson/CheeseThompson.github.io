function supa(cfg){
 const sb=supabase.createClient(cfg.url,cfg.key);
 let n=0;
 const strip=r=>{const o=Object.assign({},r);delete o.id;return o};
 function watch(table,filter,load,cb,err){
  const run=()=>load().then(cb,err);
  const opts={event:'*',schema:'public',table:table};
  if(filter)opts.filter=filter;
  const ch=sb.channel('w'+(++n)+'-'+table).on('postgres_changes',opts,run).subscribe(s=>{if(s==='SUBSCRIBED')run()});
  run();
  return()=>{sb.removeChannel(ch)};
 }
 const doc=path=>{const p=path.split('/'),t=p[0],id=p[1];return{
  set:async d=>{const r=Object.assign({id:id},d);const x=await (t==='calls'||t==='sales'||t==='orders'?sb.from(t).insert(r):sb.from(t).upsert(r));if(x.error&&x.error.code!=='23505')throw x.error},
  update:async d=>{const x=await sb.from(t).update(d).eq('id',id);if(x.error)throw x.error},
  delete:async()=>{const x=await sb.from(t).delete().eq('id',id);if(x.error)throw x.error},
  onSnapshot:(cb,err)=>watch(t,'id=eq.'+id,async()=>{const x=await sb.from(t).select('*').eq('id',id).maybeSingle();if(x.error)throw x.error;return{exists:!!x.data,data:()=>x.data?strip(x.data):undefined}},cb,err||(()=>{}))
 }};
 const collection=t=>{const q={ord:null,gte:null};const api={
  orderBy:f=>{q.ord=f;return api},
  since:(f,v)=>{q.gte=[f,v];return api},
  onSnapshot:(cb,err)=>watch(t,null,async()=>{let r=sb.from(t).select('*');if(q.gte)r=r.gte(q.gte[0],q.gte[1]);if(q.ord)r=r.order(q.ord,{ascending:true});const x=await r;if(x.error)throw x.error;return{docs:x.data.map(r=>({id:r.id,data:()=>strip(r)}))}},cb,err||(()=>{}))};
  return api};
 const auth={
  get:async()=>(await sb.auth.getSession()).data.session,
  profile:async()=>{const s=(await sb.auth.getSession()).data.session;if(!s)return null;const x=await sb.from('profiles').select('*').eq('user_id',s.user.id).maybeSingle();return x.data||null},
  signIn:async(u,p)=>{const email=u.indexOf('@')>0?u:u.toLowerCase()+'@clay-lanches.app';const x=await sb.auth.signInWithPassword({email:email,password:p});if(x.error)throw x.error},
  signOut:()=>sb.auth.signOut(),
  setPassword:async p=>{const x=await sb.auth.updateUser({password:p});if(x.error)throw x.error}
 };
 const fn=async(name,body)=>{const x=await sb.functions.invoke(name,{body:body});if(x.error){let m=x.error.message;try{const j=await x.error.context.json();if(j&&j.error)m=j.error}catch(e){}throw new Error(m)}return x.data};
 const upload=async(blob,path)=>{const x=await sb.storage.from('menu').upload(path,blob,{contentType:'image/jpeg',upsert:true});if(x.error)throw x.error;return sb.storage.from('menu').getPublicUrl(path).data.publicUrl};
 const rpc=async(n,args)=>{const x=await sb.rpc(n,args||{});if(x.error)throw x.error;return x.data};
 return{doc:doc,collection:collection,auth:auth,fn:fn,upload:upload,rpc:rpc};
}
