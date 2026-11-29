"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Float, Sky, Sparkles } from "@react-three/drei";
import { Suspense, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { VictoryPanel, useGameCompletion } from "@/components/games/game-shell";

const lights=[[-6,-5],[7,-8],[3,8],[-9,6]] as const;
const treePositions = Array.from({length:18},(_,i)=>[-15+(i%6)*5.8,-13+Math.floor(i/6)*12] as [number,number]);
const houseCollisionBoxes = [
  {x:-10,z:-8,halfX:1.85,halfZ:1.65},
  {x:4,z:-13,halfX:1.85,halfZ:1.65},
  {x:-12,z:10,halfX:1.85,halfZ:1.65},
] as const;

function collidesWithWorld(x:number,z:number) {
  if(treePositions.some(([treeX,treeZ])=>Math.hypot(x-treeX,z-treeZ)<1.2))return true;
  if(houseCollisionBoxes.some((house)=>Math.abs(x-house.x)<house.halfX&&Math.abs(z-house.z)<house.halfZ))return true;
  return Math.hypot(x,z-1)<1.25;
}
type PlayerNode = { position: { x:number; y:number; z:number }; rotation: { x:number; y:number; z:number } };
type OrbNode = { rotation: { y:number } };
type JumpState = { requested:boolean; velocity:number; grounded:boolean };

function Tree({p,scale=1}:{p:[number,number,number];scale?:number}) {
  return <group position={p} scale={scale}>
    <mesh position={[0,1,0]} castShadow><cylinderGeometry args={[.16,.24,2,7]}/><meshStandardMaterial color="#795039"/></mesh>
    <mesh position={[0,2.2,0]} castShadow><coneGeometry args={[1.05,2.2,8]}/><meshStandardMaterial color="#26794d"/></mesh>
    <mesh position={[.35,2.15,0]}><sphereGeometry args={[.5,8,8]}/><meshStandardMaterial color="#3e9b5b"/></mesh>
  </group>;
}
function House({p,color}:{p:[number,number,number];color:string}) {
  return <group position={p}>
    <mesh position={[0,1,0]} castShadow><boxGeometry args={[2.8,2,2.5]}/><meshStandardMaterial color={color}/></mesh>
    <mesh position={[0,2.3,0]} castShadow><coneGeometry args={[2.1,1.1,4]}/><meshStandardMaterial color="#8b5139"/></mesh>
    <mesh position={[0,.7,1.27]}><boxGeometry args={[.6,1.35,.08]}/><meshStandardMaterial color="#513728"/></mesh>
  </group>;
}

function Avatar({keys,pad,jump,onNear,player}:{keys:React.MutableRefObject<Set<string>>;pad:React.MutableRefObject<[number,number]>;jump:React.MutableRefObject<JumpState>;onNear:(v:boolean)=>void;player:React.RefObject<PlayerNode | null>}) {
  const root=player;
  const body=useRef<PlayerNode | null>(null);
  const leftArm=useRef<PlayerNode | null>(null);
  const rightArm=useRef<PlayerNode | null>(null);
  const leftLeg=useRef<PlayerNode | null>(null);
  const rightLeg=useRef<PlayerNode | null>(null);
  const {camera}=useThree();
  const moveVector=useRef(new THREE.Vector2());
  const cameraTarget=useRef(new THREE.Vector3());
  const near=useRef(false);

  useFrame((state,dt)=>{
    if(!root.current)return;
    const frameDelta=Math.min(dt,0.05);
    const k=keys.current;
    const z=(k.has("w")||k.has("arrowup")?1:0)-(k.has("s")||k.has("arrowdown")?1:0)+pad.current[1];
    const x=(k.has("d")||k.has("arrowright")?1:0)-(k.has("a")||k.has("arrowleft")?1:0)+pad.current[0];
    const direction=moveVector.current.set(x,z);
    const moving=direction.lengthSq()>.01;
    if(moving){
      direction.normalize();
      const nextX=THREE.MathUtils.clamp(root.current.position.x+direction.x*frameDelta*5,-16,16);
      const nextZ=THREE.MathUtils.clamp(root.current.position.z+direction.y*frameDelta*5,-16,16);
      if(!collidesWithWorld(nextX,root.current.position.z))root.current.position.x=nextX;
      if(!collidesWithWorld(root.current.position.x,nextZ))root.current.position.z=nextZ;
      root.current.rotation.y=Math.atan2(direction.x,direction.y);
    }
    if(k.has(" ") || jump.current.requested){
      if(jump.current.grounded){jump.current.velocity=7;jump.current.grounded=false;}
      jump.current.requested=false;
    }
    if(!jump.current.grounded){
      jump.current.velocity-=18*frameDelta;
      root.current.position.y=Math.max(0,root.current.position.y+jump.current.velocity*frameDelta);
      if(root.current.position.y===0){jump.current.velocity=0;jump.current.grounded=true;}
    }
    const swing=moving&&jump.current.grounded?Math.sin(state.clock.elapsedTime*11)*.62:0;
    if(body.current)body.current.position.y=jump.current.grounded&&moving?Math.abs(swing)*.08:0;
    if(leftArm.current)leftArm.current.rotation.x=swing;
    if(rightArm.current)rightArm.current.rotation.x=-swing;
    if(leftLeg.current)leftLeg.current.rotation.x=-swing;
    if(rightLeg.current)rightLeg.current.rotation.x=swing;
    camera.position.lerp(cameraTarget.current.set(root.current.position.x,6.5+root.current.position.y,root.current.position.z+10),1-Math.pow(.001,frameDelta));
    camera.lookAt(root.current.position.x,1.1+root.current.position.y,root.current.position.z-1);
    const isNear=Math.hypot(root.current.position.x,root.current.position.z-1)<3.5;
    if(isNear!==near.current){near.current=isNear;queueMicrotask(()=>onNear(isNear));}
  });

  return <group ref={(node:PlayerNode|null)=>{root.current=node;}} position={[0,0,9]}>
    <group ref={body}>
      <mesh position={[0,1.03,0]} castShadow><capsuleGeometry args={[.32,.65,4,10]}/><meshStandardMaterial color="#8d6bd8" roughness={.72}/></mesh>
      <mesh position={[0,1.78,0]} castShadow><sphereGeometry args={[.39,20,16]}/><meshStandardMaterial color="#c98e68" roughness={.85}/></mesh>
      <mesh position={[0,2.02,-.035]} castShadow><sphereGeometry args={[.39,16,12]}/><meshStandardMaterial color="#4a3027" roughness={1}/></mesh>
      <mesh position={[0,1.83,.345]}><sphereGeometry args={[.045,8,8]}/><meshBasicMaterial color="#20202a"/></mesh>
      <mesh position={[.15,1.83,.315]}><sphereGeometry args={[.045,8,8]}/><meshBasicMaterial color="#20202a"/></mesh>
      <mesh position={[0,.72,.02]}><boxGeometry args={[.43,.12,.37]}/><meshStandardMaterial color="#f0c86b"/></mesh>
      <group ref={leftArm} position={[-.39,1.31,0]}><mesh position={[0,-.23,0]} castShadow><capsuleGeometry args={[.115,.4,4,8]}/><meshStandardMaterial color="#c98e68"/></mesh><mesh position={[0,-.49,.015]}><sphereGeometry args={[.12,10,8]}/><meshStandardMaterial color="#c98e68"/></mesh></group>
      <group ref={rightArm} position={[.39,1.31,0]}><mesh position={[0,-.23,0]} castShadow><capsuleGeometry args={[.115,.4,4,8]}/><meshStandardMaterial color="#c98e68"/></mesh><mesh position={[0,-.49,.015]}><sphereGeometry args={[.12,10,8]}/><meshStandardMaterial color="#c98e68"/></mesh></group>
      <group ref={leftLeg} position={[-.18,.48,0]}><mesh position={[0,-.2,0]} castShadow><capsuleGeometry args={[.14,.36,4,8]}/><meshStandardMaterial color="#315c86"/></mesh><mesh position={[0,-.44,.1]}><boxGeometry args={[.28,.15,.42]}/><meshStandardMaterial color="#f2d9a1"/></mesh></group>
      <group ref={rightLeg} position={[.18,.48,0]}><mesh position={[0,-.2,0]} castShadow><capsuleGeometry args={[.14,.36,4,8]}/><meshStandardMaterial color="#315c86"/></mesh><mesh position={[0,-.44,.1]}><boxGeometry args={[.28,.15,.42]}/><meshStandardMaterial color="#f2d9a1"/></mesh></group>
    </group>
  </group>;
}

function Scene({keys,pad,jump,collected,collect,onNear}:{keys:React.MutableRefObject<Set<string>>;pad:React.MutableRefObject<[number,number]>;jump:React.MutableRefObject<JumpState>;collected:number[];collect:(n:number)=>void;onNear:(v:boolean)=>void}) {
  const player=useRef<PlayerNode|null>(null);
  const orb=useRef<Array<OrbNode|null>>([]);
  const pending=useRef(new Set<number>());
  useEffect(()=>{if(collected.length===0)pending.current.clear();},[collected.length]);
  useFrame((_,delta)=>{
    const p=player.current?.position;if(!p)return;
    lights.forEach(([x,z],i)=>{
      if(collected.includes(i)){pending.current.delete(i);}
      else if(Math.hypot(p.x-x,p.z-z)<1.4&&!pending.current.has(i)){
        pending.current.add(i);
        queueMicrotask(()=>collect(i));
      }
      if(orb.current[i])orb.current[i]!.rotation.y+=delta*1.2;
    });
  });
  return <>
    <color attach="background" args={["#9ad8e8"]}/><fog attach="fog" args={["#b6e4d7",24,58]}/><Sky sunPosition={[70,35,15]}/>
    <ambientLight intensity={1.2}/><directionalLight position={[12,20,8]} intensity={2} castShadow/>
    <mesh rotation={[-Math.PI/2,0,0]} receiveShadow><planeGeometry args={[100,100]}/><meshStandardMaterial color="#79b96e"/></mesh>
    <mesh position={[0,.04,-2]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[7,42]}/><meshStandardMaterial color="#d8c28e"/></mesh>
    <mesh position={[10,.08,-1]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[5,42]}/><meshStandardMaterial color="#4caec1" roughness={.2}/></mesh>
    {treePositions.map(([x,z],i)=><Tree key={i} p={[x,0,z]} scale={.8+(i%3)*.15}/>)}
    <House p={[-10,0,-8]} color="#e8c68d"/><House p={[4,0,-13]} color="#d7a66f"/><House p={[-12,0,10]} color="#e5d4a8"/>
    <group position={[0,0,1]}><mesh position={[0,1.2,0]}><cylinderGeometry args={[.2,.3,2.4,10]}/><meshStandardMaterial color="#80603b"/></mesh><mesh position={[0,2.8,0]}><sphereGeometry args={[.95,16,12]}/><meshStandardMaterial color="#3b9654"/></mesh><mesh position={[0,3.2,0]}><sphereGeometry args={[.4,12,10]}/><meshStandardMaterial color="#f4d36e" emissive="#b47a16"/></mesh></group>
    {lights.map(([x,z],i)=>!collected.includes(i)&&<Float key={i} speed={1.8}><mesh ref={(e:OrbNode|null)=>{orb.current[i]=e;}} position={[x,.8,z]}><icosahedronGeometry args={[.42,1]}/><meshStandardMaterial color="#fff0a1" emissive="#ffc94f" emissiveIntensity={1.4}/></mesh></Float>)}
    <Sparkles count={80} scale={[32,7,32]} color="#fff1b0"/>
    <Avatar keys={keys} pad={pad} jump={jump} onNear={onNear} player={player}/>
  </>;
}

export function CreationWorld() {
  const { result, finish, resetCompletion } = useGameCompletion("creation-world");
  const completedRef=useRef(false);
  const keys=useRef(new Set<string>());
  const pad=useRef<[number,number]>([0,0]);
  const jump=useRef<JumpState>({requested:false,velocity:0,grounded:true});
  const [collected,setCollected]=useState<number[]>([]);
  const [restoredComplete,setRestoredComplete]=useState(false);
  const collectedRef=useRef<number[]>([]);
  const [near,setNear]=useState(false);
  const [message,setMessage]=useState("");
  const [started,setStarted]=useState(false);
  useEffect(()=>{
    try{const saved=localStorage.getItem("av-creation-lights");if(saved){const parsed=JSON.parse(saved);if(Array.isArray(parsed)){const valid=[...new Set(parsed.filter((n)=>Number.isInteger(n)&&n>=0&&n<lights.length))];collectedRef.current=valid;completedRef.current=valid.length===lights.length;setRestoredComplete(valid.length===lights.length);setCollected(valid);}}}catch{}
    const down=(e:KeyboardEvent)=>{const key=e.key.toLowerCase();keys.current.add(key);if(["arrowup","arrowdown","arrowleft","arrowright"," "].includes(key))e.preventDefault();};
    const up=(e:KeyboardEvent)=>keys.current.delete(e.key.toLowerCase());
    const clearInput=()=>{keys.current.clear();pad.current=[0,0];jump.current.requested=false;};
    const visibility=()=>{if(document.visibilityState!=="visible")clearInput();};
    window.addEventListener("keydown",down);window.addEventListener("keyup",up);
    window.addEventListener("blur",clearInput);document.addEventListener("visibilitychange",visibility);
    return()=>{window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);window.removeEventListener("blur",clearInput);document.removeEventListener("visibilitychange",visibility);};
  },[]);
  useEffect(()=>{
    if(collected.length!==lights.length||completedRef.current)return;
    completedRef.current=true;
    finish({points:400,xp:120});
  },[collected.length,finish]);
  const collect=(i:number)=>{
    if(collectedRef.current.includes(i))return;
    const next=[...collectedRef.current,i];
    collectedRef.current=next;
    setCollected(next);
    try{localStorage.setItem("av-creation-lights",JSON.stringify(next));}catch{}
    setMessage("¡Encontraste una luz de la creación!");
  };
  const resetMission=()=>{
    completedRef.current=false;setRestoredComplete(false);resetCompletion();collectedRef.current=[];setCollected([]);
    try{localStorage.removeItem("av-creation-lights");}catch{}
    setMessage("La misión está lista para comenzar de nuevo. ¡Busca las cuatro luces!");
  };
  const interact=()=>{
    if(!started){setStarted(true);setMessage("Guardián: ¡Bienvenido al jardín! Reúne las cuatro luces doradas que se dispersaron por el valle.");}
    else setMessage(collected.length===4?"¡Misión completada! Has reunido las cuatro luces. Cuida la creación y trata con bondad a todos.":`Guardián: explora el valle. Llevas ${collected.length} de 4 luces.`);
  };
  const setPad=(x:number,z:number)=>{pad.current=[x,z];};
  if(result)return <VictoryPanel title="¡Jardín de la creación completado!" description="Reuniste las cuatro luces y exploraste el valle. ¡Gracias por cuidar la creación!" result={result} points={400} xp={120} onPlayAgain={resetMission} actionLabel="Volver a explorar"/>;
  if(restoredComplete)return <section role="status" className="mx-auto mt-6 max-w-2xl rounded-3xl border border-emerald-200/20 bg-[#082632] p-8 text-center text-white shadow-2xl"><span className="text-5xl" aria-hidden="true">🌟</span><h2 className="mt-4 text-2xl font-black">Ya reuniste las cuatro luces</h2><p className="mt-2 text-sm leading-6 text-white/75">Tu misión anterior quedó guardada en este dispositivo. Puedes comenzar una nueva exploración cuando quieras.</p><button type="button" onClick={resetMission} className="mt-6 rounded-xl bg-amber-300 px-5 py-3 text-sm font-black text-[#25331e]">Comenzar nueva exploración</button></section>;
  return <section className="overflow-hidden rounded-3xl border border-white/10 bg-[#082632] shadow-2xl">
    <div className="av-landscape-stage relative h-[min(72vh,680px)] min-h-[470px]"><div className="av-rotate-hint pointer-events-none absolute left-1/2 top-3 z-40 -translate-x-1/2 items-center gap-2 rounded-full border border-white/50 bg-slate-950/80 px-3 py-2 text-center text-[11px] font-black text-white shadow-lg">↔ Gira el dispositivo para explorar el mundo 3D con más espacio</div>
      <Canvas shadows camera={{position:[0,7,19],fov:48}} dpr={[1,1.5]}><Suspense fallback={null}><Scene keys={keys} pad={pad} jump={jump} collected={collected} collect={collect} onNear={setNear}/></Suspense></Canvas>
      <div className="pointer-events-none absolute left-4 top-4 rounded-2xl border border-white/15 bg-[#06232dcc] p-3 text-white">
        <p className="text-[10px] font-black uppercase tracking-widest text-amber-200">Mundo 1 · Jardín de la creación</p><p className="text-sm font-bold">Reúne las luces del valle</p>
        <div className="mt-2 h-2 w-48 overflow-hidden rounded-full bg-white/15"><div className="h-full bg-amber-300" style={{width:(collected.length/4*100)+"%"}}/></div>
        <p className="text-xs text-white/70">{collected.length}/4 encontradas</p>
      </div>
      <div className="absolute right-4 top-4 hidden rounded-xl bg-[#06232dcc] p-3 text-xs text-white lg:block"><b>W A S D</b> mover<br/><b>Espacio</b> saltar</div>
      {near&&<button onClick={interact} className="absolute bottom-24 left-1/2 -translate-x-1/2 rounded-full bg-amber-300 px-5 py-3 text-sm font-black text-[#25331e]">Hablar con el guardián</button>}
      <div className="absolute bottom-4 left-4 flex items-end gap-3 lg:hidden" style={{touchAction:"none"}}>
        <div className="grid grid-cols-3 gap-1">
          <span/><button aria-label="Mover hacia arriba" className="h-11 w-11 rounded-lg bg-white/20 text-white" onPointerDown={()=>setPad(0,1)} onPointerUp={()=>setPad(0,0)} onPointerLeave={()=>setPad(0,0)} onPointerCancel={()=>setPad(0,0)}>↑</button><span/>
          <button aria-label="Mover a la izquierda" className="h-11 w-11 rounded-lg bg-white/20 text-white" onPointerDown={()=>setPad(-1,0)} onPointerUp={()=>setPad(0,0)} onPointerLeave={()=>setPad(0,0)} onPointerCancel={()=>setPad(0,0)}>←</button>
          <button aria-label="Mover hacia abajo" className="h-11 w-11 rounded-lg bg-white/20 text-white" onPointerDown={()=>setPad(0,-1)} onPointerUp={()=>setPad(0,0)} onPointerLeave={()=>setPad(0,0)} onPointerCancel={()=>setPad(0,0)}>↓</button>
          <button aria-label="Mover a la derecha" className="h-11 w-11 rounded-lg bg-white/20 text-white" onPointerDown={()=>setPad(1,0)} onPointerUp={()=>setPad(0,0)} onPointerLeave={()=>setPad(0,0)} onPointerCancel={()=>setPad(0,0)}>→</button>
        </div>
        <button aria-label="Saltar" className="mb-1 h-14 rounded-full bg-amber-300 px-4 text-sm font-black text-[#25331e]" onPointerDown={()=>{jump.current.requested=true;}} onPointerCancel={()=>{jump.current.requested=false;}}>Saltar</button>
      </div>
      {message&&<div role="status" className="absolute bottom-32 left-4 right-4 rounded-2xl border border-amber-200/40 bg-[#082b2bef] p-3 text-sm text-amber-50 sm:bottom-4">{message}<button onClick={()=>setMessage("")} className="ml-3 underline">Cerrar</button></div>}
    </div>
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#061e29] px-4 py-3 text-xs text-white/70"><span>Avatar 3D · teclado y controles táctiles · progreso local</span><button type="button" onClick={resetMission} className="rounded-lg border border-white/15 bg-white/10 px-3 py-2 font-bold text-white hover:bg-white/15">Reiniciar misión</button></div>
  </section>;
}
