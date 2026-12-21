import {
  createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode,
} from "react";
import type { User } from "@supabase/supabase-js";
import { requireSupabase } from "../lib/supabase";
import {
  checkIsUserAdmin, DEFAULT_APP_PUBLIC_CONFIG, fetchPublicConfig,
  fetchUserPrivateSettings, fetchUserProfile, listUserSkills,
  saveUserPrivateSettings, seedStarterSkills, upsertUserProfile,
} from "../lib/dataService";
import { OFFICIAL_BOOTSTRAPPED_OWNER_EMAIL } from "../config/brand";
import type { AppPublicConfig, UserPrivateSettings, UserProfile } from "../types/ecosystem";

type AuthModalMode = "signin" | "signup";
type AppAuthUser = User & { uid: string; emailVerified: boolean; displayName: string | null; photoURL: string | null };
const toAppUser = (u: User | null): AppAuthUser | null => u ? ({ ...u, uid: u.id, emailVerified: !!u.email_confirmed_at || u.app_metadata?.provider === "google", displayName: (u.user_metadata?.full_name || u.user_metadata?.name || null) as string | null, photoURL: (u.user_metadata?.avatar_url || null) as string | null }) : null;
interface SupabaseAuthContextValue {
  authReady:boolean; user:AppAuthUser|null; profile:UserProfile|null;
  privateSettings:UserPrivateSettings|null; publicConfig:AppPublicConfig;
  isAdminUser:boolean; isBootstrappedOwner:boolean; isVerified:boolean;
  isAuthModalOpen:boolean; authModalMode:AuthModalMode;
  openAuthModal:(mode?:AuthModalMode)=>void; closeAuthModal:()=>void;
  signInWithGoogle:()=>Promise<void>; signInWithEmail:(email:string,password:string)=>Promise<void>;
  signUpWithEmail:(name:string,email:string,password:string)=>Promise<void>;
  resendVerificationEmail:(email?:string)=>Promise<void>; refreshUserState:()=>Promise<void>;
  logout:()=>Promise<void>; reloadPublicConfig:()=>Promise<void>;
}
const AuthContext=createContext<SupabaseAuthContextValue|null>(null);

export function SupabaseProvider({children}:{children:ReactNode}){
  const [authReady,setAuthReady]=useState(false);
  const [user,setUser]=useState<AppAuthUser|null>(null);
  const [profile,setProfile]=useState<UserProfile|null>(null);
  const [privateSettings,setPrivateSettings]=useState<UserPrivateSettings|null>(null);
  const [publicConfig,setPublicConfig]=useState<AppPublicConfig>(DEFAULT_APP_PUBLIC_CONFIG);
  const [isAdminUser,setIsAdminUser]=useState(false);
  const [isAuthModalOpen,setIsAuthModalOpen]=useState(false);
  const [authModalMode,setAuthModalMode]=useState<AuthModalMode>("signin");

  const reloadPublicConfig=useCallback(async()=>{
    try{setPublicConfig(await fetchPublicConfig());}catch(error){console.error("Supabase public config:",error);}
  },[]);

  const hydrateUserRecords=useCallback(async(current:User|null)=>{
    if(!current){setProfile(null);setPrivateSettings(null);setIsAdminUser(false);return;}
    const verified=!!current.email_confirmed_at || current.app_metadata?.provider==="google";
    try{
      const admin=await checkIsUserAdmin(current.id,current.email);
      setIsAdminUser(admin);
      let p=await fetchUserProfile(current.id);
      if(!p){
        await upsertUserProfile(current.id,{
          displayName:current.user_metadata?.full_name || current.user_metadata?.name || current.email?.split("@")[0] || "Zavi User",
          onboardingCompleted:false,primaryGoal:"Daily companion & desktop productivity",
          preferredGreeting:"Hey",selectedCharacter:"assistant",customCharacterName:"Nova",
          customCharacterPersona:"",selectedVoiceGender:"female",pushToTalkKey:"Backquote",
        },true);
        p=await fetchUserProfile(current.id);
      }
      setProfile(p);
      let settings=await fetchUserPrivateSettings(current.id);
      if(!settings){
        await saveUserPrivateSettings(current.id,{
          email:current.email||"",aiProvider:"faizan-cloud",customEndpointUrl:"",
          customModelName:"gpt-4o-mini",voicePitch:1,voiceRate:1,speechLanguage:"en-US",
        });
        settings=await fetchUserPrivateSettings(current.id);
      }
      setPrivateSettings(settings);
      if(verified){
        const skills=await listUserSkills(current.id);
        if(skills.length===0) await seedStarterSkills(current.id);
      }
    }catch(error){console.error("Supabase account data hydration failed:",error);}
  },[]);

  useEffect(()=>{
    let alive=true;
    void reloadPublicConfig();
    const client=requireSupabase();
    client.auth.getSession().then(({data,error})=>{
      if(error) console.error("Supabase session:",error);
      if(!alive)return;
      setUser(toAppUser(data.session?.user??null));
      void hydrateUserRecords(data.session?.user??null).finally(()=>{if(alive)setAuthReady(true);});
    }).catch(error=>{console.error(error);if(alive)setAuthReady(true);});
    const {data:{subscription}}=client.auth.onAuthStateChange((_event,session)=>{
      const next=session?.user??null;
      setUser(toAppUser(next));
      void Promise.resolve().then(()=>hydrateUserRecords(next)).finally(()=>{if(alive)setAuthReady(true);});
    });
    return ()=>{alive=false;subscription.unsubscribe();};
  },[hydrateUserRecords,reloadPublicConfig]);

  const signInWithGoogle=useCallback(async()=>{
    const redirectTo=import.meta.env.VITE_AUTH_REDIRECT_URL || "https://faizanservice.online/#app";
    const {error}=await requireSupabase().auth.signInWithOAuth({
      provider:"google",options:{redirectTo,queryParams:{prompt:"select_account"}},
    });
    if(error)throw error;
  },[]);
  const signInWithEmail=useCallback(async(email:string,password:string)=>{
    const {data,error}=await requireSupabase().auth.signInWithPassword({email:email.trim(),password});
    if(error)throw error;
    await hydrateUserRecords(data.user);
    setIsAuthModalOpen(false);
  },[hydrateUserRecords]);
  const signUpWithEmail=useCallback(async(name:string,email:string,password:string)=>{
    const redirectTo=import.meta.env.VITE_AUTH_REDIRECT_URL || "https://faizanservice.online/#app";
    const {data,error}=await requireSupabase().auth.signUp({
      email:email.trim(),password,
      options:{data:{full_name:name.trim()},emailRedirectTo:redirectTo},
    });
    if(error)throw error;
    if(data.user)await hydrateUserRecords(data.user);
    setIsAuthModalOpen(false);
  },[hydrateUserRecords]);
  const resendVerificationEmail=useCallback(async(targetEmail?:string)=>{
    const email=(targetEmail || user?.email || "").trim();
    if(!email)throw new Error("Enter your account email address first.");
    const {error}=await requireSupabase().auth.resend({type:"signup",email});
    if(error)throw error;
  },[user]);
  const refreshUserState=useCallback(async()=>{
    const {data,error}=await requireSupabase().auth.getUser();
    if(error)throw error;
    setUser(toAppUser(data.user));
    await hydrateUserRecords(data.user);
  },[hydrateUserRecords]);
  const logout=useCallback(async()=>{
    const {error}=await requireSupabase().auth.signOut();
    if(error)throw error;
    setUser(null);setProfile(null);setPrivateSettings(null);setIsAdminUser(false);
  },[]);
  const openAuthModal=useCallback((mode:AuthModalMode="signin")=>{setAuthModalMode(mode);setIsAuthModalOpen(true);},[]);
  const closeAuthModal=useCallback(()=>setIsAuthModalOpen(false),[]);
  const isVerified=!!user?.emailVerified;
  const isBootstrappedOwner=!!isVerified && user?.email?.trim().toLowerCase()===OFFICIAL_BOOTSTRAPPED_OWNER_EMAIL;
  const value=useMemo<SupabaseAuthContextValue>(()=>({
    authReady,user,profile,privateSettings,publicConfig,
    isAdminUser:isAdminUser||isBootstrappedOwner,isBootstrappedOwner,isVerified,
    isAuthModalOpen,authModalMode,openAuthModal,closeAuthModal,
    signInWithGoogle,signInWithEmail,signUpWithEmail,resendVerificationEmail,
    refreshUserState,logout,reloadPublicConfig,
  }),[authReady,user,profile,privateSettings,publicConfig,isAdminUser,isBootstrappedOwner,isVerified,
    isAuthModalOpen,authModalMode,openAuthModal,closeAuthModal,signInWithGoogle,signInWithEmail,
    signUpWithEmail,resendVerificationEmail,refreshUserState,logout,reloadPublicConfig]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useSupabaseAuth():SupabaseAuthContextValue{
  const ctx=useContext(AuthContext);
  if(!ctx)throw new Error("useSupabaseAuth must be used inside SupabaseProvider");
  return ctx;
}
