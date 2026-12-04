import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ADMIN_ID = "6683090f-57d1-4d9b-b358-6107e909c40f";
const ALLOWED = new Set(["https://zenof519-ops.github.io","http://localhost:4321","http://127.0.0.1:4321"]);
const service = createClient(URL, SERVICE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
const encoder = new TextEncoder();
const cors = (origin:string) => ({ "Access-Control-Allow-Origin":origin, "Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods":"POST, OPTIONS", "Vary":"Origin" });
const json = (body:unknown,status:number,origin:string) => new Response(JSON.stringify(body),{status,headers:{...cors(origin),"Content-Type":"application/json","Cache-Control":"no-store"}});
const clean = (v:unknown,n=100) => typeof v === "string" ? v.trim().slice(0,n) : "";
const hex = (b:ArrayBuffer) => Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,"0")).join("");
function b64(bytes:Uint8Array){ let s=""; for(const b of bytes)s+=String.fromCharCode(b); return btoa(s); }
async function derive(pin:string,salt:string){
  const key=await crypto.subtle.importKey("raw",encoder.encode(pin),"PBKDF2",false,["deriveBits"]);
  const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt:Uint8Array.from(atob(salt),c=>c.charCodeAt(0)),iterations:310000,hash:"SHA-256"},key,256);
  return hex(bits);
}
async function ipHash(ip:string){
  const key=await crypto.subtle.importKey("raw",encoder.encode(SERVICE_KEY),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  return hex(await crypto.subtle.sign("HMAC",key,encoder.encode(ip)));
}
async function isAdmin(req:Request){
  const auth=req.headers.get("Authorization")||"", key=req.headers.get("apikey")||"";
  if(!auth.startsWith("Bearer ")||!key)return false;
  const client=createClient(URL,key,{global:{headers:{Authorization:auth}},auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await client.auth.getUser();
  return !error && data.user?.id===ADMIN_ID;
}
Deno.serve(async(req:Request)=>{
  const origin=req.headers.get("origin")||"";
  if(!ALLOWED.has(origin))return new Response("Origin not allowed",{status:403});
  if(req.method==="OPTIONS")return new Response("ok",{headers:cors(origin)});
  if(req.method!=="POST")return json({error:"Méthode non autorisée."},405,origin);
  let body:Record<string,unknown>;
  try{body=await req.json();}catch{return json({error:"JSON invalide."},400,origin);}
  const action=clean(body.action,20), categoryId=clean(body.categoryId,36);
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(categoryId))return json({error:"Dossier invalide."},400,origin);
  try{
    if(action==="set_pin"){
      if(!await isAdmin(req))return json({error:"Action réservée à l'administration."},403,origin);
      const pin=clean(body.pin,20);
      if(!pin){
        const {error}=await service.from("category_pin_credentials").delete().eq("category_id",categoryId);
        if(error)throw error;
        const {error:updateError}=await service.from("video_categories").update({is_pin_protected:false}).eq("id",categoryId);
        if(updateError)throw updateError;
        return json({success:true,protected:false},200,origin);
      }
      if(!/^\d{4,12}$/.test(pin))return json({error:"Le PIN doit contenir entre 4 et 12 chiffres."},400,origin);
      const saltBytes=crypto.getRandomValues(new Uint8Array(16)), salt=b64(saltBytes), hash=await derive(pin,salt);
      const {error:upsertError}=await service.from("category_pin_credentials").upsert({category_id:categoryId,pin_salt:salt,pin_hash:hash,updated_at:new Date().toISOString()});
      if(upsertError)throw upsertError;
      const {error:updateError}=await service.from("video_categories").update({is_pin_protected:true}).eq("id",categoryId);
      if(updateError)throw updateError;
      return json({success:true,protected:true},200,origin);
    }
    if(action==="verify"){
      const pin=clean(body.pin,20);
      if(!/^\d{4,12}$/.test(pin))return json({error:"Saisis un PIN de 4 à 12 chiffres."},400,origin);
      const ip=req.headers.get("cf-connecting-ip")||req.headers.get("x-forwarded-for")?.split(",")[0].trim()||"unknown";
      const hashedIp=await ipHash(ip);
      const since=new Date(Date.now()-15*60*1000).toISOString();
      const {count,error:countError}=await service.from("category_pin_attempts").select("id",{count:"exact",head:true}).eq("category_id",categoryId).eq("ip_hash",hashedIp).gte("attempted_at",since);
      if(countError)throw countError;
      if((count||0)>=8)return json({error:"Trop de tentatives. Réessaie dans 15 minutes."},429,origin);
      const {data:category,error:catError}=await service.from("video_categories").select("id,is_pin_protected").eq("id",categoryId).maybeSingle();
      if(catError)throw catError;
      if(!category?.is_pin_protected)return json({error:"Ce dossier n'est pas protégé ou n'existe plus."},404,origin);
      const {data:credential,error:credError}=await service.from("category_pin_credentials").select("pin_salt,pin_hash").eq("category_id",categoryId).maybeSingle();
      if(credError)throw credError;
      const supplied=credential?await derive(pin,credential.pin_salt):"";
      if(!credential || supplied!==credential.pin_hash){
        await service.from("category_pin_attempts").insert({category_id:categoryId,ip_hash:hashedIp});
        return json({error:"PIN incorrect. Vérifie ton code et réessaie."},401,origin);
      }
      await service.from("category_pin_attempts").delete().eq("category_id",categoryId).eq("ip_hash",hashedIp);
      const {data:allCategories,error:categoriesError}=await service.from("video_categories")
        .select("id,name,parent_id,sort_order,cover_url,is_published,is_hidden,is_pin_protected,genre,description,release_year")
        .order("sort_order",{ascending:true}).order("name",{ascending:true});
      if(categoriesError)throw categoriesError;
      const categoryIds=new Set([categoryId]);
      let frontier=[categoryId];
      while(frontier.length){
        const next=(allCategories||[]).filter((item:any)=>item.parent_id && frontier.includes(item.parent_id) && !categoryIds.has(item.id));
        frontier=next.map((item:any)=>item.id);
        for(const item of next)categoryIds.add(item.id);
      }
      const allowedCategories=(allCategories||[]).filter((item:any)=>categoryIds.has(item.id));
      const {data:videos,error:videosError}=await service.from("videos")
        .select("id,title,description,thumbnail_url,thumbnail_provider,playback_url,download_url,cloudinary_public_id,format,provider,mux_playback_id,created_at,category_id,announcement_id,is_published,sort_order")
        .in("category_id",Array.from(categoryIds)).eq("is_published",true).is("announcement_id",null)
        .order("sort_order",{ascending:true}).order("created_at",{ascending:false});
      if(videosError)throw videosError;
      return json({success:true,categories:allowedCategories,videos:videos||[]},200,origin);
    }
    return json({error:"Action inconnue."},400,origin);
  }catch(error){console.error("category-access:",error);return json({error:"Le service de protection est momentanément indisponible."},500,origin);}
});
