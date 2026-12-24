import {randomBytes} from 'node:crypto'
import {OAuth2Client} from 'google-auth-library'
import {get,put} from '@vercel/blob'
import initial from '../catalogue.json' with {type:'json'}

const google=new OAuth2Client()
const prefix=process.env.VERCEL_ENV==='production'?'live':'preview'
const cookie=(name,value,age)=>'__Host-rdx-'+name+'='+value+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+age
const fields={gameTitle:32,version:26,summary:150,notes:240}
function clean(data){
 const out={}
 for(const [key,limit] of Object.entries(fields)){
  const value=data?.[key]
  if(typeof value!=='string'||!value.trim()||value.length>limit)return null
  out[key]=value.trim()
 }
 return out
}
async function read(){
 const item=await get(prefix+'/studio.json',{access:'private',useCache:false})
 if(!item)return {draft:initial,published:initial,revision:0}
 if(!item.stream)throw Error('Storage unavailable')
 const record=await new Response(item.stream).json()
 return {...record,etag:item.blob.etag}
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
  if(!post&&action==='public'){
   const data=process.env.BLOB_READ_WRITE_TOKEN?(await read()).published:initial
   return send(200,clean(data)||initial)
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
  const state=await read()
  if(login||(!post&&action==='load'))return send(200,state)
  if(!post||!['save','publish'].includes(action))return error(400,'Unknown action')
  if(state.revision!==req.body.revision)return error(409,'A newer draft exists. Reload before editing.')
  const draft=clean(req.body.data)
  if(!draft)return error(422,'Check all four fields and their length limits.')
  const updated={draft,published:action==='publish'?draft:state.published,revision:state.revision+1,updatedAt:new Date().toISOString()}
  await put(prefix+'/studio.json',JSON.stringify(updated),{access:'private',contentType:'application/json',addRandomSuffix:false,allowOverwrite:!!state.etag,...(state.etag?{ifMatch:state.etag}:{})})
  return send(200,updated)
 }catch(e){
  if(e.name==='BlobPreconditionFailedError')return error(409,'This draft changed. Reload before editing.')
  return error(503,'Storage is temporarily unavailable.')
 }
}
