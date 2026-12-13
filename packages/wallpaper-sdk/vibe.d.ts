declare const Vibe: {
 onReady(cb:()=>void):()=>void;
 onFrame(cb:(ms:number)=>void):()=>void;
 onPause(cb:()=>void):()=>void;
 onResume(cb:()=>void):()=>void;
 onResize(cb:(size:{width:number;height:number})=>void):()=>void;
 onSettingsChanged(cb:(settings:{fps:number;paused:boolean;muted:boolean})=>void):()=>void;
};