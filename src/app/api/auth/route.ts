import {NextRequest,NextResponse} from 'next/server'
const config=()=>({url:process.env.SUPABASE_URL,key:process.env.SUPABASE_ANON_KEY})
export async function POST(req:NextRequest){
 const {url,key}=config(); if(!url||!key)return NextResponse.json({error:'Configure Supabase in .env.local first.'},{status:503})
 if(req.headers.get('origin')!==req.nextUrl.origin)return NextResponse.json({error:'Invalid origin'},{status:403})
 try{const {action,email,password}=await req.json();if(action==='logout'){const token=req.cookies.get('aq_session')?.value;if(token)await fetch(`${url}/auth/v1/logout`,{method:'POST',headers:{apikey:key,Authorization:`Bearer ${token}`}}).catch(()=>null);const r=NextResponse.json({ok:true});r.cookies.delete('aq_session');return r}
 if(action==='reset'||action==='resend'){
   if(typeof email!=='string'||!email.includes('@'))return NextResponse.json({error:'Enter a valid email address.'},{status:400})
   const endpoint=action==='reset'?'recover':'resend'
   const body=action==='reset'?{email}:{email,type:'signup'}
   const upstream=await fetch(`${url}/auth/v1/${endpoint}`,{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store'})
   const data=await upstream.json().catch(()=>({}))
   if(!upstream.ok)return NextResponse.json({error:data.msg||data.message||'Unable to process the email request.'},{status:400})
   return NextResponse.json({ok:true,message:action==='reset'?'Password reset instructions have been sent.':'A verification email has been sent.'})
 }
 if(!['login','signup'].includes(action)||typeof email!=='string'||typeof password!=='string'||password.length<8)return NextResponse.json({error:'Enter an email and password of at least 8 characters.'},{status:400});
 const upstream=await fetch(`${url}/auth/v1/${action==='signup'?'signup':'token?grant_type=password'}`,{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({email,password}),cache:'no-store'});const data=await upstream.json();if(!upstream.ok)return NextResponse.json({error:data.msg||data.message||'Authentication failed'},{status:400});if(!data.access_token)return NextResponse.json({message:'Check your email to confirm registration, then sign in.'});const r=NextResponse.json({user:{id:data.user.id,email:data.user.email}});r.cookies.set('aq_session',data.access_token,{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',path:'/',maxAge:data.expires_in||3600});return r}catch{return NextResponse.json({error:'Authentication service unavailable'},{status:502})}
}
export async function GET(req:NextRequest){const {url,key}=config();const token=req.cookies.get('aq_session')?.value;if(!url||!key||!token)return NextResponse.json({user:null,configured:!!(url&&key)});try{const r=await fetch(`${url}/auth/v1/user`,{headers:{apikey:key,Authorization:`Bearer ${token}`},cache:'no-store'});const u=await r.json();return NextResponse.json({user:r.ok?{id:u.id,email:u.email}:null,configured:true})}catch{return NextResponse.json({user:null,configured:true,error:'Authentication unavailable'},{status:502})}}
