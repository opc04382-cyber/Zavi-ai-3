export function youtubeId(value:string):string|null{
 try{const url=new URL(value.trim());if(url.protocol!=="https:"||url.username||url.password||url.port)return null;
 const host=url.hostname.toLowerCase();let id:string|null=null;
 if(host==="youtu.be")id=url.pathname.slice(1);
 else if(["youtube.com","www.youtube.com","m.youtube.com"].includes(host)){if(url.pathname==="/watch")id=url.searchParams.get("v");else if(url.pathname.startsWith("/shorts/"))id=url.pathname.slice(8)}
 return id&&/^[A-Za-z0-9_-]{11}$/.test(id)?id:null;
 }catch{return null}
}
