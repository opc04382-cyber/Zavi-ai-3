import { requireSupabase } from "./supabase";
import {
  OFFICIAL_BOOTSTRAPPED_OWNER_EMAIL,
  OFFICIAL_INSTALLER_FILENAME,
  OFFICIAL_PRODUCT_NAME,
} from "../config/brand";
import type {
  AdminRecord, AppFaqItem, AppPublicConfig, AppReview, CharacterId,
  ConversationMessage, MemoryCategory, PurchaseProofDoc, SkillActionType,
  SupportTicketDoc, UserMemory, UserPrivateSettings, UserProfile, UserSkill,
  VoiceGender,
} from "../types/ecosystem";

const db = () => requireSupabase();
const clip = (v: string | undefined, max: number) => (v ?? "").trim().slice(0, max);
const fail = (error: { message?: string } | null) => { if (error) throw new Error(error.message || "Supabase request failed"); };
function requireData<T>(data: T | null, message: string): T {
  if (data === null) throw new Error(message);
  return data;
}

export const DEFAULT_APP_PUBLIC_CONFIG: AppPublicConfig = {
  brandName: OFFICIAL_PRODUCT_NAME, supportEmail: "support@faizanservice.com",
  whatsappNumber: "", allowPublicRegistration: true, freeReleaseActive: true,
  lifetimePriceLabel: "FREE", githubOwner: "opc04382-cyber", githubRepo: "Zavi-ai-3",
  installerAssetName: OFFICIAL_INSTALLER_FILENAME, appVersion: "1.0.0",
  announcementBanner: "Zavi AI is live — Windows Desktop Companion.",
  updateNotes: "Supabase Auth, cloud sync, voice, Memory and Skills.",
  cloudAiEnabled: true,
};

function mapProfile(r: any): UserProfile {
  return {
    uid: r.user_id, displayName: r.display_name || "Zavi User",
    onboardingCompleted: !!r.onboarding_completed, primaryGoal: r.primary_goal || "",
    preferredGreeting: r.preferred_greeting || "Hey",
    selectedCharacter: (r.selected_character || "assistant") as CharacterId,
    customCharacterName: r.custom_character_name || "Nova",
    customCharacterPersona: r.custom_character_persona || "",
    selectedVoiceGender: (r.selected_voice_gender || "female") as VoiceGender,
    pushToTalkKey: r.push_to_talk_key || "Backquote",
    createdAt: r.created_at, updatedAt: r.updated_at,
  };
}
function mapSettings(r: any): UserPrivateSettings {
  return {
    uid: r.user_id, email: r.email || "", aiProvider: r.ai_provider || "faizan-cloud",
    customEndpointUrl: r.custom_endpoint_url || "", customModelName: r.custom_model_name || "gpt-4o-mini",
    voicePitch: Number(r.voice_pitch ?? 1), voiceRate: Number(r.voice_rate ?? 1),
    speechLanguage: r.speech_language || "en-US", updatedAt: r.updated_at,
  };
}
function mapMemory(r: any): UserMemory {
  return { id:r.id, uid:r.user_id, title:r.title, content:r.content, category:r.category,
    createdAt:r.created_at, updatedAt:r.updated_at };
}
function mapSkill(r: any): UserSkill {
  return { id:r.id, uid:r.user_id, name:r.name, description:r.description || "",
    triggerPhrase:r.trigger_phrase || "", actionType:(r.action_type || "prompt") as SkillActionType,
    enabled:!!r.enabled, createdAt:r.created_at, updatedAt:r.updated_at };
}
function mapFaq(r: any): AppFaqItem {
  return { id:r.id, question:r.question, answer:r.answer, category:r.category,
    order:r.order_index, createdAt:r.created_at, updatedAt:r.updated_at };
}
function mapReview(r: any): AppReview {
  return { id:r.id, authorUid:r.author_uid, authorName:r.author_name,
    platformLabel:r.platform_label, rating:r.rating, quote:r.quote, status:r.status,
    createdAt:r.created_at, updatedAt:r.updated_at };
}
function mapProof(r: any): PurchaseProofDoc {
  return { id:r.id, submitterUid:r.submitter_uid, payerName:r.payer_name,
    whatsappNumber:r.whatsapp_number, transactionReference:r.transaction_reference,
    amountPaid:r.amount_paid, planName:r.plan_name, status:r.status, ownerNote:r.owner_note,
    createdAt:r.created_at, updatedAt:r.updated_at };
}
function mapTicket(r: any): SupportTicketDoc {
  return { id:r.id, submitterUid:r.submitter_uid, senderName:r.sender_name,
    senderEmail:r.sender_email, subject:r.subject, message:r.message, status:r.status,
    adminReply:r.admin_reply || "", createdAt:r.created_at, updatedAt:r.updated_at };
}

export async function fetchPublicConfig(): Promise<AppPublicConfig> {
  const {data,error}=await db().from("app_public_config").select("*").eq("id",1).maybeSingle();
  fail(error); if(!data) return DEFAULT_APP_PUBLIC_CONFIG;
  return {brandName:data.brand_name,supportEmail:data.support_email,whatsappNumber:data.whatsapp_number,
    allowPublicRegistration:data.allow_public_registration,freeReleaseActive:data.free_release_active,
    lifetimePriceLabel:data.lifetime_price_label,githubOwner:data.github_owner,githubRepo:data.github_repo,
    installerAssetName:data.installer_asset_name,appVersion:data.app_version,
    announcementBanner:data.announcement_banner,updateNotes:data.update_notes,cloudAiEnabled:data.cloud_ai_enabled,
    updatedAt:data.updated_at};
}
export async function savePublicConfig(c: AppPublicConfig): Promise<void> {
  const {error}=await db().from("app_public_config").upsert({id:1,brand_name:clip(c.brandName,80),
    support_email:clip(c.supportEmail,160),whatsapp_number:clip(c.whatsappNumber,40),
    allow_public_registration:!!c.allowPublicRegistration,free_release_active:!!c.freeReleaseActive,
    lifetime_price_label:clip(c.lifetimePriceLabel,40),github_owner:clip(c.githubOwner,80),
    github_repo:clip(c.githubRepo,120),installer_asset_name:clip(c.installerAssetName,120),
    app_version:clip(c.appVersion,32),announcement_banner:clip(c.announcementBanner,240),
    update_notes:clip(c.updateNotes,1000),cloud_ai_enabled:!!c.cloudAiEnabled,updated_at:new Date().toISOString()});
  fail(error);
}
export async function fetchUserProfile(uid:string):Promise<UserProfile|null>{
  const {data,error}=await db().from("profiles").select("*").eq("user_id",uid).maybeSingle();fail(error);
  return data?mapProfile(data):null;
}
export async function upsertUserProfile(uid:string,input:{
  displayName:string;onboardingCompleted:boolean;primaryGoal?:string;preferredGreeting?:string;
  selectedCharacter:CharacterId;customCharacterName?:string;customCharacterPersona?:string;
  selectedVoiceGender:VoiceGender;pushToTalkKey?:string;
},_isNew:boolean):Promise<void>{
  const {error}=await db().from("profiles").upsert({user_id:uid,display_name:clip(input.displayName,80),
    onboarding_completed:!!input.onboardingCompleted,primary_goal:clip(input.primaryGoal,160),
    preferred_greeting:clip(input.preferredGreeting || "Hey",80),selected_character:input.selectedCharacter,
    custom_character_name:clip(input.customCharacterName || "Nova",60),
    custom_character_persona:clip(input.customCharacterPersona,500),
    selected_voice_gender:input.selectedVoiceGender,push_to_talk_key:clip(input.pushToTalkKey || "Backquote",32),
    updated_at:new Date().toISOString()},{onConflict:"user_id"});fail(error);
}
export async function fetchUserPrivateSettings(uid:string):Promise<UserPrivateSettings|null>{
  const {data,error}=await db().from("user_settings").select("*").eq("user_id",uid).maybeSingle();fail(error);
  if(!data)return null;
  const {data:userData}=await db().auth.getUser();
  return mapSettings({...data,email:userData.user?.email || ""});
}
export async function saveUserPrivateSettings(uid:string,input:Omit<UserPrivateSettings,"uid"|"updatedAt">):Promise<void>{
  const {error}=await db().from("user_settings").upsert({user_id:uid,language:input.speechLanguage?.slice(0,24)||"ur",
    voice_gender:"both",ai_provider:input.aiProvider,custom_endpoint_url:clip(input.customEndpointUrl,300),
    custom_model_name:clip(input.customModelName,80),voice_pitch:Math.min(2,Math.max(.5,Number(input.voicePitch)||1)),
    voice_rate:Math.min(2,Math.max(.5,Number(input.voiceRate)||1)),speech_language:clip(input.speechLanguage || "en-US",24),
    updated_at:new Date().toISOString()},{onConflict:"user_id"});fail(error);
}
export async function listUserMemories(uid:string):Promise<UserMemory[]>{
  const {data,error}=await db().from("user_memories").select("*").eq("user_id",uid).order("updated_at",{ascending:false}).limit(50);
  fail(error);return (data||[]).map(mapMemory);
}
export async function createUserMemory(uid:string,input:{title:string;content:string;category:MemoryCategory}):Promise<string>{
  const {data,error}=await db().from("user_memories").insert({user_id:uid,title:clip(input.title,120),
    content:clip(input.content,1000),category:input.category}).select("id").single();fail(error);return requireData(data,"Supabase did not return the created record.").id;
}
export async function deleteUserMemory(uid:string,id:string):Promise<void>{
  const {error}=await db().from("user_memories").delete().eq("id",id).eq("user_id",uid);fail(error);
}
export async function listUserSkills(uid:string):Promise<UserSkill[]>{
  const {data,error}=await db().from("user_skills").select("*").eq("user_id",uid).order("created_at",{ascending:true}).limit(100);
  fail(error);return (data||[]).map(mapSkill);
}
export async function createUserSkill(uid:string,input:{name:string;description:string;triggerPhrase:string;actionType:SkillActionType;enabled:boolean}):Promise<string>{
  const {data,error}=await db().from("user_skills").insert({user_id:uid,name:clip(input.name,80),
    description:clip(input.description,280),trigger_phrase:clip(input.triggerPhrase,80),
    action_type:input.actionType,enabled:!!input.enabled}).select("id").single();fail(error);return requireData(data,"Supabase did not return the created record.").id;
}
export async function toggleUserSkill(uid:string,id:string,enabled:boolean):Promise<void>{
  const {error}=await db().from("user_skills").update({enabled,updated_at:new Date().toISOString()}).eq("id",id).eq("user_id",uid);fail(error);
}
export async function deleteUserSkill(uid:string,id:string):Promise<void>{
  const {error}=await db().from("user_skills").delete().eq("id",id).eq("user_id",uid);fail(error);
}
export async function seedStarterSkills(uid:string):Promise<void>{
  const defaults:[string,string,string,SkillActionType][]=[
    ["Daily Picks & Priorities","Organizes your top 3 priorities and key memories.","daily picks","prompt"],
    ["25m Focus Timer","Starts a 25-minute focus session.","start focus","focus-timer"],
    ["Instant Memory Capture","Saves important details to cloud memory.","remember that","quick-note"],
    ["PC Companion Helper","Suggests Windows productivity workflows.","pc help","system-tip"],
  ];
  const existing=await listUserSkills(uid);
  for(const [name,description,triggerPhrase,actionType] of defaults){
    if(!existing.some(s=>s.name===name)) await createUserSkill(uid,{name,description,triggerPhrase,actionType,enabled:true});
  }
}
export async function listConversationMessages(uid:string):Promise<ConversationMessage[]>{
  const {data,error}=await db().from("messages").select("id,user_id,role,content,character_id,voice_gender,created_at,conversations!inner(user_id)")
    .eq("user_id",uid).order("created_at",{ascending:true}).limit(40);fail(error);
  return (data||[]).map((r:any)=>({id:r.id,uid:r.user_id,role:r.role,text:r.content,
    characterId:r.character_id||"assistant",voiceGender:r.voice_gender||"female",createdAt:r.created_at}));
}
export async function appendConversationMessage(uid:string,input:{role:"user"|"assistant";text:string;characterId:string;voiceGender:VoiceGender}):Promise<string>{
  let {data:conv,error:convErr}=await db().from("conversations").select("id").eq("user_id",uid).order("updated_at",{ascending:false}).limit(1).maybeSingle();
  fail(convErr);
  if(!conv){const created=await db().from("conversations").insert({user_id:uid,title:clip(input.text,60)||"New conversation"}).select("id").single();fail(created.error);conv=requireData(created.data,"Could not create a conversation.");}
  if(!conv) throw new Error("Could not find or create a conversation.");
  const {data,error}=await db().from("messages").insert({conversation_id:conv.id,user_id:uid,role:input.role,
    content:clip(input.text,4000),character_id:clip(input.characterId,32),voice_gender:input.voiceGender}).select("id").single();
  fail(error);await db().from("conversations").update({updated_at:new Date().toISOString()}).eq("id",conv.id).eq("user_id",uid);
  return requireData(data,"Supabase did not return the saved message.").id;
}
export async function listDynamicFaqs():Promise<AppFaqItem[]>{
  const {data,error}=await db().from("faq_items").select("*").order("order_index",{ascending:true}).limit(40);fail(error);return (data||[]).map(mapFaq);
}
export async function upsertFaqItem(input:{id?:string;question:string;answer:string;category:string;order:number}):Promise<string>{
  const row={question:clip(input.question,240),answer:clip(input.answer,2000),category:clip(input.category||"General",64),
    order_index:Math.trunc(input.order),updated_at:new Date().toISOString()};
  if(input.id){const {error}=await db().from("faq_items").update(row).eq("id",input.id);fail(error);return input.id;}
  const {data,error}=await db().from("faq_items").insert(row).select("id").single();fail(error);return requireData(data,"Supabase did not return the created record.").id;
}
export async function deleteFaqItem(id:string):Promise<void>{const {error}=await db().from("faq_items").delete().eq("id",id);fail(error);}
export async function listApprovedReviews():Promise<AppReview[]>{
  const {data,error}=await db().from("reviews").select("*").eq("status","approved").order("created_at",{ascending:false}).limit(20);fail(error);return (data||[]).map(mapReview);
}
export async function listAllReviewsAdmin():Promise<AppReview[]>{
  const {data,error}=await db().from("reviews").select("*").order("created_at",{ascending:false}).limit(50);fail(error);return (data||[]).map(mapReview);
}
export async function submitReview(uid:string,input:{authorName:string;platformLabel:string;rating:number;quote:string}):Promise<string>{
  const {data,error}=await db().from("reviews").insert({author_uid:uid,author_name:clip(input.authorName,80),
    platform_label:clip(input.platformLabel||"Windows · Zavi AI",60),rating:Math.min(5,Math.max(1,Math.round(input.rating))),
    quote:clip(input.quote,600),status:"pending"}).select("id").single();fail(error);return requireData(data,"Supabase did not return the created record.").id;
}
export async function moderateReview(id:string,status:"pending"|"approved"|"rejected"):Promise<void>{
  const {error}=await db().from("reviews").update({status,updated_at:new Date().toISOString()}).eq("id",id);fail(error);
}
export async function submitPurchaseProof(uid:string,input:{payerName:string;whatsappNumber:string;transactionReference:string;amountPaid:string;planName:string}):Promise<string>{
  const {data,error}=await db().from("purchase_proofs").insert({submitter_uid:uid,payer_name:clip(input.payerName||"Zavi AI User",80),
    whatsapp_number:clip(input.whatsappNumber,40),transaction_reference:clip(input.transactionReference,120),
    amount_paid:clip(input.amountPaid,60),plan_name:clip(input.planName,60),status:"pending",owner_note:""}).select("id").single();fail(error);return requireData(data,"Supabase did not return the created record.").id;
}
export async function listPurchaseProofsAdmin():Promise<PurchaseProofDoc[]>{
  const {data,error}=await db().from("purchase_proofs").select("*").order("created_at",{ascending:false}).limit(50);fail(error);return (data||[]).map(mapProof);
}
export async function moderatePurchaseProof(id:string,status:"pending"|"approved"|"rejected",ownerNote:string):Promise<void>{
  const {error}=await db().from("purchase_proofs").update({status,owner_note:clip(ownerNote,400),updated_at:new Date().toISOString()}).eq("id",id);fail(error);
}
export async function submitSupportTicket(uid:string,input:{senderName:string;senderEmail:string;subject:string;message:string}):Promise<string>{
  const {data,error}=await db().from("support_tickets").insert({submitter_uid:uid,sender_name:clip(input.senderName,80),
    sender_email:clip(input.senderEmail,160),subject:clip(input.subject,140),message:clip(input.message,2000),
    status:"open",admin_reply:""}).select("id").single();fail(error);return requireData(data,"Supabase did not return the created record.").id;
}
export async function listMySupportTickets(uid:string):Promise<SupportTicketDoc[]>{
  const {data,error}=await db().from("support_tickets").select("*").eq("submitter_uid",uid).order("created_at",{ascending:false}).limit(20);fail(error);return (data||[]).map(mapTicket);
}
export async function listSupportTicketsAdmin():Promise<SupportTicketDoc[]>{
  const {data,error}=await db().from("support_tickets").select("*").order("created_at",{ascending:false}).limit(50);fail(error);return (data||[]).map(mapTicket);
}
export async function updateSupportTicketAdmin(id:string,status:"open"|"in_progress"|"resolved",adminReply:string):Promise<void>{
  const {error}=await db().from("support_tickets").update({status,admin_reply:clip(adminReply,1000),updated_at:new Date().toISOString()}).eq("id",id);fail(error);
}
export async function checkIsUserAdmin(_uid:string,email?:string|null):Promise<boolean>{
  if(email?.trim().toLowerCase()===OFFICIAL_BOOTSTRAPPED_OWNER_EMAIL)return true;
  const {data,error}=await db().rpc("is_zavi_admin");fail(error);return !!data;
}
export async function listUsersAdmin():Promise<UserProfile[]>{
  const {data,error}=await db().from("profiles").select("*").order("created_at",{ascending:false}).limit(100);fail(error);return (data||[]).map(mapProfile);
}
export async function listAdmins():Promise<AdminRecord[]>{
  const {data,error}=await db().from("user_roles").select("*").order("created_at",{ascending:true}).limit(50);fail(error);
  return (data||[]).map((r:any)=>({uid:r.user_id,email:r.email,role:r.role,grantedBy:r.granted_by||"",createdAt:r.created_at}));
}
export async function grantAdminRole(targetUid:string,targetEmail:string,role:"owner"|"admin",_grantedByUid:string):Promise<void>{
  const {error}=await db().rpc("grant_zavi_admin",{target_user_id:targetUid,target_email:clip(targetEmail,160),target_role:role});fail(error);
}
export async function revokeAdminRole(targetUid:string):Promise<void>{
  const {error}=await db().rpc("revoke_zavi_admin",{target_user_id:targetUid});fail(error);
}
