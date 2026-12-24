import {randomBytes} from 'node:crypto'
import {OAuth2Client} from 'google-auth-library'
import {get,put} from '@vercel/blob'
import initial from '../catalogue.json' with {type:'json'}

const google=new OAuth2Client()
const prefix=process.env.VERCEL_ENV==='production'?'live':'preview'
const cookie=(name,value,age)=>'__Host-rdx-'+name+'='+value+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+age
const root=prefix+'/games-v2/'
const fields={gameTitle:48,version:30,summary:220,notes:600,category:32,tags:100,devices:60,controls:300,cover:1200,thumb:1200,play:1200,download:1200}
const kinds={html:'text/html',png:'image/png',jpg:'image/jpeg',webp:'image/webp',zip:'application/zip',exe:'application/octet-stream'}
function clean(data,id){
 const g={id}
 for(const [key,max] of Object.entries(fields)){
  const v=data?.[key]??''
  if(typeof v!=='string'||v.length>max)return null
  g[key]=v.trim()
 }
 if(!g.gameTitle||!g.summary||(!g.play&&!g.download))return null
 for(const key of ['play','download','cover','thumb']){
  const v=g[key]
  if(!v||v==='pico.html'&&key==='play'||v==='/download/pico'&&key==='download'||v==='#reaction'&&key==='play'||v==='pad.webp'&&['cover','thumb'].includes(key))continue
  if(/^https:\/\//i.test(v)){try{let u=new URL(v);if(u.username||u.password||u.protocol!=='https:')return null}catch{return null}continue}
  const m=/^asset:([a-f0-9]{32})\.(html|zip|exe|png|jpg|webp)$/.exec(v)
  if(!m||!(key==='play'?['html']:key==='download'?['zip','exe']:['jpg','png','webp']).includes(m[2]))return null
 }
 return g
}
async function read(){
 let item=await get(root+'catalogue.json',{access:'private',useCache:false})
 if(item)return {...await new Response(item.stream).json(),etag:item.blob.etag}
 let legacy=await get(prefix+'/studio.json',{access:'private',useCache:false})
 let old=legacy?await new Response(legacy.stream).json():{}
 const pico=d=>clean({...initial,...d,controls:'Drag or use WASD. Space throws a grenade, Shift dashes and P pauses.',devices:'Desktop, mobile',play:'pico.html',download:'/download/pico'},'pico')
 const reflex=clean({gameTitle:'Red light',category:'Reflex',summary:'Wait for red, then tap as fast as you can. Can you beat your best reaction time?',play:'#reaction',devices:'Desktop, mobile',controls:'Press Start, then tap when the button turns red.'},'reflex')
 const seed=d=>[pico(d),reflex]
 return {draft:seed(old.draft),published:seed(old.published),revision:0}
}
async function verified(credential,nonce,login){
 if(typeof credential!=='string'||!credential||credential.length>3800||!nonce)return false
 try{
  const ticket=await google.verifyIdToken({idToken:credential,audience:process.env.GOOGLE_CLIENT_ID})
  const claims=ticket.getPayload(),now=Math.floor(Date.now()/1000)
  return claims?.email_verified===true&&claims.email?.toLowerCase()===process.env.RDX_OWNER_EMAIL.toLowerCase()
   &&claims.nonce===nonce&&claims.exp>now&&claims.iat<=now+30&&(!login||now-claims.iat<300)
 }catch{return false}
}
export default async function desk(req,res){
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('Vary','Cookie')
 const send=(code,data)=>res.status(code).json(data)
 const error=(code,message)=>send(code,{error:message})
 const post=req.method==='POST',action=post?req.body?.action:req.query.action
 if(!post&&req.method!=='GET')return error(405,'Unsupported method')
 if(post&&(req.headers.origin!=='https://'+req.headers.host||!/^application\/json(?:;|$)/i.test(req.headers['content-type']||'')))
  return error(403,'Invalid request origin')
 try{
  if(!post&&action==='public')return send(200,{games:(await read()).published})
  if(!post&&action==='asset'){
   const file=req.query.file
   if(typeof file!=='string'||!/^\w{32}\.(html|zip|exe|png|jpg|webp)$/.test(file))return error(404,'Unavailable')
   const state=await read(),uses=g=>['cover','thumb','play','download'].some(k=>g[k]==='asset:'+file)
   if(!state.published.some(uses)){
    const [n,t]=(req.cookies?.['__Host-rdx-session']||'').split('~')
    if(!await verified(t,n,false)||!state.draft.some(uses))return error(404,'Unavailable')
   }
   const blob=await get(root+file,{access:'private',useCache:false})
   if(!blob?.stream)return error(404,'Unavailable')
   const ext=file.split('.')[1]
   res.setHeader('Content-Type',kinds[ext])
   res.setHeader('X-Content-Type-Options','nosniff')
   if(ext==='html')res.setHeader('Content-Security-Policy',"sandbox allow-scripts; default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; img-src data: blob:; style-src 'unsafe-inline'; media-src data: blob:; font-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'")
   if(['zip','exe'].includes(ext))res.setHeader('Content-Disposition','attachment; filename="rdx-game.'+ext+'"')
   return res.status(200).send(Buffer.from(await new Response(blob.stream).arrayBuffer()))
  }
  if(post&&action==='logout'){
   res.setHeader('Set-Cookie',[cookie('session','',0),cookie('challenge','',0)])
   return send(200,{ok:true})
  }
  const client=process.env.GOOGLE_CLIENT_ID
  if(!client||!process.env.RDX_OWNER_EMAIL||!process.env.BLOB_READ_WRITE_TOKEN)
   return error(503,'Owner sign-in is not configured yet.')
  if(!post&&action==='challenge'){
   const nonce=randomBytes(24).toString('hex')
   res.setHeader('Set-Cookie',cookie('challenge',nonce,300))
   return send(200,{client,nonce})
  }
  const login=post&&action==='login'
  const [sessionNonce,sessionToken]=(req.cookies?.['__Host-rdx-session']||'').split('~')
  const nonce=login?req.cookies?.['__Host-rdx-challenge']:sessionNonce
  const token=login?req.body?.credential:sessionToken
  if(!await verified(token,nonce,login))return error(401,'Sign in with the studio owner account.')
  if(login)res.setHeader('Set-Cookie',[cookie('session',nonce+'~'+token,2700),cookie('challenge','',0)])
  if(post&&action==='upload'){
   const {ext,bytes}=req.body
   if(!Object.hasOwn(kinds,ext)||typeof bytes!=='string'||bytes.length>4000000)return error(422,'Invalid upload')
   const buf=Buffer.from(bytes,'base64')
   if(!buf.length||buf.length>3000000)return error(422,'File must be 3 MB or smaller')
   const file=randomBytes(16).toString('hex')+'.'+ext
   await put(root+file,buf,{access:'private',addRandomSuffix:false,contentType:kinds[ext]})
   return send(200,{asset:'asset:'+file})
  }
  const state=await read()
  if(login||(!post&&action==='load'))return send(200,state)
  if(!post||!['save','publish','delete','hide','feature'].includes(action))return error(400,'Unknown action')
  if(state.revision!==req.body.revision)return error(409,'Another edit was saved. Reload before editing.')
  const id=req.body.id||randomBytes(12).toString('hex')
  let {draft,published}=state
  const index=draft.findIndex(g=>g.id===id)
  if(index<0&&(req.body.id||!['save','publish'].includes(action)))return error(404,'Game unavailable')
  if(action==='save'||action==='publish'){
   const g=clean(req.body.data,id)
   if(!g)return error(422,'Check the title, description, HTTPS links and file types.')
   if(index<0)draft.push(g);else draft[index]=g
   if(action==='publish'){
    const i=published.findIndex(v=>v.id===id)
    if(i<0)published.push(g);else published[i]=g
   }
  }else if(action==='feature'){
   const g=published.find(v=>v.id===id)
   if(!g)return error(422,'Publish first')
   published=[g,...published.filter(v=>v.id!==id)]
  }else{
   published=published.filter(v=>v.id!==id)
   if(action==='delete')draft=draft.filter(v=>v.id!==id)
  }
  const updated={draft,published,revision:state.revision+1}
  await put(root+'catalogue.json',JSON.stringify(updated),{access:'private',contentType:'application/json',addRandomSuffix:false,allowOverwrite:!!state.etag,...(state.etag?{ifMatch:state.etag}:{})})
  return send(200,{...updated,id})
 }catch(e){
  if(e.name==='BlobPreconditionFailedError')return error(409,'This draft changed. Reload before editing.')
  return error(503,'Storage is temporarily unavailable.')
 }
}
