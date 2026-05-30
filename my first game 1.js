// ============================================================
//  XP HUNTER - GAME ENGINE
//  Open World with Character Powers & Cyberpunk City
// ============================================================
(function(){
'use strict';

// ---- GLOBALS ----
let scene, camera, renderer, clock;
let playerVelocity = new THREE.Vector3();
let isGrounded = true;
let moveF=false, moveB=false, moveL=false, moveR=false, isSprinting=false;
let yaw=0, pitch=0, isPointerLocked=false;
let flashlight, flashlightOn=false;

// Time
let gameTime = 21.5; // Start at night for cyberpunk vibes
let timeSpeed = 0.005;
let sunLight, ambientLight, hemiLight, moonLight;
let skyDome, skyMat;

// Weather
let currentWeather='clear', weatherTypes=['clear','cloudy','rain','thunderstorm','fog'], weatherIdx=0;
let rainSystem, rainGeo, rainCount=10000;
let thunderTimer=0, lightningFlash;
let puddles = [];

// Wind
let windStr=0.5, windDir=new THREE.Vector3(1,0,0.3), windTime=0;

// World
const WS=2000;
let npcs=[], vehicles=[], waterBodies=[], interiorGroups=[];
let currentInterior=null;
let terrainMesh;

// Biomes
const BIOMES = {
    CITY:     { center: new THREE.Vector3(0,0,0),        radius:300 },
    FOREST:   { center: new THREE.Vector3(-500,0,-400),  radius:350 },
    VILLAGE:  { center: new THREE.Vector3(500,0,-300),   radius:200 },
    MOUNTAIN: { center: new THREE.Vector3(0,0,-700),     radius:350 },
    BEACH:    { center: new THREE.Vector3(400,0,500),    radius:300 },
    FACTORY:  { center: new THREE.Vector3(-500,0,300),   radius:200 }
};

// Character
let character, characterGroup;
let leftHand, rightHand, energyBall, energyBallMat;
let xpAura, xpParticles, xpParticleGeo;
let suitGlowLines = [];
let isCharging=false, chargeLevel=0;
let powerMode=false;

// XP System
let totalXP=0, playerLevel=1, xpToNext=100;
let blastCooldown=0;

// VFX System
let worldObjects=[];
let currentWeapon='energy'; // 'gun','energy','sword'
let screenShake={intensity:0,duration:0,offsetX:0,offsetY:0};
let slowMotion={active:false,factor:1,duration:0,cooldown:0};
let activeEffects=[];
let gunAmmo=30, gunMaxAmmo=30, gunReloadTimer=0;
let beamActive=false, beamMesh=null, beamLight=null, beamParticles=null;
let swordSwinging=false, swordSwingTime=0;
let slashTrailMesh=null, slashTrailGeo=null;
let shieldMesh=null, shieldActive=false, shieldTimer=0;
let transformationActive=false, transformationTimer=0;
let muzzleFlashTimer=0;
let hologramReticle=null;
let vfxParticlePool=[];
let impactLightPool=[];
let trailLinePool=[];
let gunModel=null, swordModel=null, energyWeaponModel=null;
let weaponMeshGroup=null;
let recoilOffset=0;
let lastFireTime=0;
let slashPoints=[];
let dustSystems=[];
let fireSystems=[];
let glassShards=[];
let waterSplashes=[];

// Weapon Arsenal System
const WEAPON_ARSENAL={
    energy:{id:'energy',name:'XP BLASTER',icon:'🔮',rarity:'common',unlockLevel:1,
        maxLevel:10,level:1,xpCost:[0,50,150,300,500,800,1200,1800,2500,3500],
        skins:[{name:'Default',colors:{primary:'#4444ff',emissive:'#4422ff',accent:'#6644ff'},rarity:'common'},
               {name:'Neon Storm',colors:{primary:'#00ccff',emissive:'#0088ff',accent:'#44aaff'},rarity:'rare'},
               {name:'Void Purple',colors:{primary:'#8800ff',emissive:'#4400aa',accent:'#aa44ff'},rarity:'epic'},
               {name:'Celestial Gold',colors:{primary:'#ffaa00',emissive:'#ff6600',accent:'#ffcc44'},rarity:'legendary'}],
        currentSkin:0,
        stats:{damage:2,speed:0.3,range:3,blastRadius:0,ammo:Infinity},
        statPerLevel:{damage:0.5,speed:-0.02,range:0.2,blastRadius:0.5}
    },
    gun:{id:'gun',name:'PULSE RIFLE',icon:'🔫',rarity:'rare',unlockLevel:3,
        maxLevel:10,level:1,xpCost:[0,80,200,400,700,1100,1600,2200,3000,4000],
        skins:[{name:'Standard',colors:{primary:'#1a1a2e',emissive:'#4444ff',accent:'#ff8800'},rarity:'common'},
               {name:'Carbon Black',colors:{primary:'#0a0a0a',emissive:'#2222ff',accent:'#ff4400'},rarity:'rare'},
               {name:'Blood Red',colors:{primary:'#2a0a0a',emissive:'#ff2200',accent:'#ff6644'},rarity:'epic'},
               {name:'Phoenix Fire',colors:{primary:'#1a0800',emissive:'#ff6600',accent:'#ffaa44'},rarity:'legendary'}],
        currentSkin:0,
        stats:{damage:5,speed:0.12,range:2,blastRadius:0,ammo:30},
        statPerLevel:{damage:1,speed:-0.01,range:0.1,blastRadius:0.3}
    },
    sword:{id:'sword',name:'XP BLADE',icon:'⚔️',rarity:'epic',unlockLevel:5,
        maxLevel:10,level:1,xpCost:[0,100,250,500,800,1200,1700,2300,3100,4200],
        skins:[{name:'Default',colors:{primary:'#aa44ff',emissive:'#6622ff',accent:'#cc88ff'},rarity:'common'},
               {name:'Ice Edge',colors:{primary:'#44aaff',emissive:'#2266ff',accent:'#88ccff'},rarity:'rare'},
               {name:'Dark Matter',colors:{primary:'#220044',emissive:'#4400ff',accent:'#8800ff'},rarity:'epic'},
               {name:'Dragon Soul',colors:{primary:'#ff4400',emissive:'#ff0000',accent:'#ffaa00'},rarity:'legendary'}],
        currentSkin:0,
        stats:{damage:8,speed:0.4,range:1,blastRadius:0,ammo:Infinity},
        statPerLevel:{damage:1.5,speed:-0.03,range:0.15,blastRadius:0.4}
    }
};

let comboCount=0, comboTimer=0, comboDecayRate=2;
let killStreak=0, killStreakTimer=0;
let lastKillTime=0;
let showcaseMode=false, showcaseAngle=0, showcaseTimer=0;
let dailyRewardTimer=0, lastDailyReward=0;
let weaponInspectMode=false;
let finisherReady=false, finisherCooldown=0;
let equippedSkinColors=null;

// FPS
let frameCount=0, lastFpsTime=0, currentFps=60;

// Loading
const loadBar=document.getElementById('loadBar');
const loadText=document.getElementById('loadText');
function setLoad(p,t){if(loadBar)loadBar.style.width=p+'%';if(loadText)loadText.textContent=t;}

// ============================================================
//  INIT
// ============================================================
function init(){
    setLoad(5,'Creating renderer...');

    renderer=new THREE.WebGLRenderer({canvas:document.getElementById('gameCanvas'),antialias:true,powerPreference:'high-performance'});
    renderer.setSize(window.innerWidth,window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.2;
    renderer.outputEncoding=THREE.sRGBEncoding;
    renderer.physicallyCorrectLights=true;

    scene=new THREE.Scene();
    scene.fog=new THREE.FogExp2('#0a0a1a',0.0015);

    camera=new THREE.PerspectiveCamera(65,window.innerWidth/window.innerHeight,0.1,5000);
    camera.position.set(0,5,10);

    clock=new THREE.Clock();

    setLoad(10,'Creating sky...');
    createSky();
    createLighting();
    setLoad(15,'Generating terrain...');
    createTerrain();
    setLoad(20,'Filling oceans...');
    createWater();
    setLoad(30,'Building city...');
    createCity();
    setLoad(45,'Growing forest...');
    createForest();
    setLoad(55,'Building village...');
    createVillage();
    setLoad(60,'Constructing factory...');
    createFactory();
    setLoad(70,'Raising mountains...');
    createMountains();
    setLoad(75,'Sculpting beach...');
    createBeach();
    setLoad(80,'Initializing weather...');
    createWeatherSystems();
    setLoad(85,'Spawning character...');
    createCharacter();
    setLoad(88,'Populating world...');
    createNPCs();
    createVehicles();
    setLoad(92,'Furnishing interiors...');
    createInteriors();
    setLoad(95,'Planting details...');
    createGrassAndDetails();
    createVFXSystem();
    createWeaponModels();
    switchWeapon('energy'); // Set initial weapon
    initWeaponSystem();
    setupAudio();
    setupControls();
    setLoad(100,'Ready!');

    setTimeout(()=>{
        document.getElementById('loadingScreen').classList.add('hidden');
        document.getElementById('hud').classList.add('active');
        animate();
    },1200);
}

// ============================================================
//  SKY
// ============================================================
function createSky(){
    const geo=new THREE.SphereGeometry(2500,32,32);
    skyMat=new THREE.ShaderMaterial({
        uniforms:{
            sunPos:{value:new THREE.Vector3(0,100,0)},
            moonPos:{value:new THREE.Vector3(0,-100,0)},
            fogCol:{value:new THREE.Color('#0a0a1a')}
        },
        vertexShader:`
            varying vec3 vWP;
            void main(){
                vWP=(modelMatrix*vec4(position,1.0)).xyz;
                gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
            }`,
        fragmentShader:`
            uniform vec3 sunPos,moonPos,fogCol;
            varying vec3 vWP;
            void main(){
                vec3 d=normalize(vWP);
                float sa=max(dot(d,normalize(sunPos)),0.0);
                float ma=max(dot(d,normalize(moonPos)),0.0);
                float dayF=smoothstep(-0.1,0.2,sunPos.y);
                vec3 dayT=vec3(0.15,0.4,1.0); vec3 dayB=vec3(0.5,0.7,1.0);
                vec3 dayC=mix(dayB,dayT,max(d.y,0.0));
                float sf=smoothstep(0.0,0.3,sa)*(1.0-smoothstep(0.3,1.0,sa));
                vec3 sunC=vec3(1.0,0.4,0.1)*pow(sf,1.5)*3.0;
                float sd=pow(sa,500.0)*5.0;
                vec3 sunD=vec3(1.0,0.9,0.7)*sd;
                float md=pow(ma,500.0)*2.0;
                vec3 moonD=vec3(0.7,0.8,1.0)*md;
                vec3 nT=vec3(0.01,0.01,0.06); vec3 nB=vec3(0.02,0.02,0.1);
                vec3 nC=mix(nB,nT,max(d.y,0.0));
                float stars=step(0.998,fract(sin(dot(d.xz*100.0,vec2(12.9898,78.233)))*43758.5453));
                nC+=vec3(stars)*max(-sunPos.y,0.0)*1.5;
                vec3 c=mix(nC,dayC,dayF);
                c+=sunC*dayF; c+=sunD*dayF; c+=moonD*(1.0-dayF);
                // Cyberpunk purple haze
                c=mix(c,vec3(0.05,0.0,0.15),0.15*(1.0-dayF));
                float fb=1.0-max(d.y,0.0);
                c=mix(c,fogCol,fb*0.3);
                gl_FragColor=vec4(c,1.0);
            }`,
        side:THREE.BackSide, depthWrite:false
    });
    skyDome=new THREE.Mesh(geo,skyMat);
    scene.add(skyDome);
    createClouds();
}

function createClouds(){
    const g=new THREE.Group(); g.name='clouds';
    for(let i=0;i<60;i++){
        const c=new THREE.Mesh(
            new THREE.PlaneGeometry(80+Math.random()*200,40+Math.random()*80),
            new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:0.2+Math.random()*0.15,side:THREE.DoubleSide,depthWrite:false,fog:true})
        );
        c.position.set((Math.random()-0.5)*3000,200+Math.random()*150,(Math.random()-0.5)*3000);
        c.rotation.x=-Math.PI/2; c.rotation.z=Math.random()*Math.PI;
        c.userData.spd=0.5+Math.random()*1.5;
        g.add(c);
    }
    scene.add(g);
}

// ============================================================
//  LIGHTING
// ============================================================
function createLighting(){
    ambientLight=new THREE.AmbientLight('#1a1a3a',0.3);
    scene.add(ambientLight);
    hemiLight=new THREE.HemisphereLight('#2244aa','#1a0a00',0.3);
    scene.add(hemiLight);
    sunLight=new THREE.DirectionalLight('#fffaf0',1.5);
    sunLight.position.set(100,200,100);
    sunLight.castShadow=true;
    sunLight.shadow.mapSize.set(2048,2048);
    sunLight.shadow.camera.near=0.5; sunLight.shadow.camera.far=800;
    sunLight.shadow.camera.left=-300; sunLight.shadow.camera.right=300;
    sunLight.shadow.camera.top=300; sunLight.shadow.camera.bottom=-300;
    sunLight.shadow.bias=-0.001;
    scene.add(sunLight);
    moonLight=new THREE.DirectionalLight('#6677cc',0.15);
    moonLight.position.set(-100,150,-100);
    scene.add(moonLight);
    flashlight=new THREE.SpotLight('#eeeeff',0,50,Math.PI/6,0.5,1.5);
    flashlight.castShadow=true;
    camera.add(flashlight);
    flashlight.position.set(0,-0.3,-1);
    flashlight.target.position.set(0,-0.3,-10);
    camera.add(flashlight.target);
    scene.add(camera);
}

// ============================================================
//  TERRAIN
// ============================================================
function getH(x,z){
    let h=0;
    h+=Math.sin(x*0.005)*Math.cos(z*0.005)*5;
    h+=Math.sin(x*0.01+1)*Math.cos(z*0.015)*3;
    const md=Math.sqrt(x*x+(z+700)*(z+700));
    if(md<400){const f=1-md/400;h+=f*f*80;h+=Math.sin(x*0.03)*Math.cos(z*0.02)*f*20;h+=Math.sin(x*0.08+z*0.06)*f*8;}
    const cd=Math.sqrt(x*x+z*z);
    if(cd<320){const f=Math.max(0,1-cd/320);h*=(1-f*0.95);}
    const bd=Math.sqrt((x-400)*(x-400)+(z-500)*(z-500));
    if(bd<320){const f=Math.max(0,1-bd/320);h*=(1-f*0.9);h=Math.max(h,-1);}
    const vd=Math.sqrt((x-500)*(x-500)+(z+300)*(z+300));
    if(vd<200){const f=Math.max(0,1-vd/200);h*=(1-f*0.85);}
    const fd=Math.sqrt((x+500)*(x+500)+(z-300)*(z-300));
    if(fd<200){const f=Math.max(0,1-fd/200);h*=(1-f*0.85);}
    return h;
}

function createTerrain(){
    const seg=200;
    const geo=new THREE.PlaneGeometry(WS,WS,seg,seg);
    geo.rotateX(-Math.PI/2);
    const v=geo.attributes.position.array;
    for(let i=0;i<v.length;i+=3) v[i+1]=getH(v[i],v[i+2]);
    geo.computeVertexNormals();
    const mat=new THREE.ShaderMaterial({
        uniforms:{
            grassC:{value:new THREE.Color('#3a7d32')},dirtC:{value:new THREE.Color('#8b6914')},
            rockC:{value:new THREE.Color('#6b6b6b')},snowC:{value:new THREE.Color('#f0f0f0')},
            sandC:{value:new THREE.Color('#d4a76a')},sunDir:{value:new THREE.Vector3(0.5,1,0.3)},
            fogC:{value:new THREE.Color('#0a0a1a')},fogD:{value:0.0015}
        },
        vertexShader:`
            varying vec3 vP,vN; varying vec2 vU;
            void main(){vP=(modelMatrix*vec4(position,1.0)).xyz;vN=normalMatrix*normal;vU=uv;
            gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
        fragmentShader:`
            uniform vec3 grassC,dirtC,rockC,snowC,sandC,sunDir,fogC; uniform float fogD;
            varying vec3 vP,vN; varying vec2 vU;
            void main(){
                float h=vP.y,sl=1.0-max(dot(vN,vec3(0,1,0)),0.0);
                vec3 c=grassC;
                float bd=length(vP.xz-vec2(400.0,500.0));
                if(bd<300.0)c=mix(c,sandC,smoothstep(300.0,100.0,bd));
                if(h>20.0)c=mix(c,rockC,smoothstep(20.0,40.0,h));
                if(h>50.0)c=mix(c,snowC,smoothstep(50.0,70.0,h));
                if(sl>0.3)c=mix(c,rockC,smoothstep(0.3,0.6,sl));
                float ctd=length(vP.xz);
                if(ctd<300.0)c=mix(c,vec3(0.2,0.2,0.25),smoothstep(300.0,100.0,ctd));
                float diff=max(dot(vN,normalize(sunDir)),0.0);
                c*=(0.35+diff*0.65);
                float dist=length(vP-cameraPosition);
                float ff=1.0-exp(-fogD*dist);
                c=mix(c,fogC,clamp(ff,0.0,1.0));
                gl_FragColor=vec4(c,1.0);
            }`
    });
    terrainMesh=new THREE.Mesh(geo,mat);
    terrainMesh.receiveShadow=true;
    scene.add(terrainMesh);
}

// ============================================================
//  WATER
// ============================================================
function createWater(){
    // Ocean
    const oGeo=new THREE.PlaneGeometry(1200,1200,100,100);
    const oMat=new THREE.ShaderMaterial({
        uniforms:{time:{value:0},sunDir:{value:new THREE.Vector3(0.5,1,0.3)},
            wCol:{value:new THREE.Color('#004466')},wCol2:{value:new THREE.Color('#002233')},
            fogC:{value:new THREE.Color('#0a0a1a')},fogD:{value:0.0015}},
        vertexShader:`
            uniform float time; varying vec3 vP,vN; varying vec2 vU;
            void main(){vU=uv;vec3 p=position;
            p.y+=sin(p.x*0.05+time*2.0)*0.8+sin(p.y*0.03+time*1.5)*0.6+sin((p.x+p.y)*0.08+time*3.0)*0.3;
            vP=p;vN=normalize(vec3(-0.05*cos(p.x*0.05+time*2.0),1.0,-0.05*cos(p.y*0.03+time*1.5)));
            gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}`,
        fragmentShader:`
            uniform float time; uniform vec3 sunDir,wCol,wCol2,fogC; uniform float fogD;
            varying vec3 vP,vN; varying vec2 vU;
            void main(){
                vec3 c=mix(wCol2,wCol,vU.y);
                vec3 vd=normalize(cameraPosition-vP);
                vec3 rd=reflect(-normalize(sunDir),vN);
                float sp=pow(max(dot(vd,rd),0.0),128.0);
                c+=vec3(1.0,0.95,0.8)*sp*0.8;
                float fr=pow(1.0-max(dot(vd,vN),0.0),3.0);
                c=mix(c,fogC,fr*0.4);
                float fm=smoothstep(0.85,1.0,vU.y);
                fm+=smoothstep(0.6,0.62,fract(vU.y*30.0-time*0.5))*0.3;
                c=mix(c,vec3(0.9,0.95,1.0),fm*0.5);
                float dist=length(vP-cameraPosition);
                float ff=1.0-exp(-fogD*dist);
                c=mix(c,fogC,clamp(ff,0.0,1.0));
                gl_FragColor=vec4(c,0.85);
            }`,
        transparent:true,side:THREE.DoubleSide
    });
    const ocean=new THREE.Mesh(oGeo,oMat);
    ocean.rotation.x=-Math.PI/2;ocean.position.set(400,-1,500);
    ocean.name='ocean';scene.add(ocean);waterBodies.push(ocean);
    // River
    createRiver(-500,-400);
    // Waterfall
    createWaterfall(-550,-500,15);
}

function createRiver(cx,cz){
    const curve=new THREE.CatmullRomCurve3([
        new THREE.Vector3(cx-200,0.3,cz-100),new THREE.Vector3(cx-50,0.2,cz),
        new THREE.Vector3(cx+50,0.15,cz+50),new THREE.Vector3(cx+150,0.3,cz+200)
    ]);
    const r=new THREE.Mesh(new THREE.TubeGeometry(curve,50,8,8,false),
        new THREE.MeshPhongMaterial({color:'#1a4b6a',transparent:true,opacity:0.7,shininess:100,specular:'#ffffff'}));
    r.position.y=-0.5;scene.add(r);
}

function createWaterfall(x,z,h){
    const fMat=new THREE.ShaderMaterial({
        uniforms:{time:{value:0}},
        vertexShader:`uniform float time;varying vec2 vU;void main(){vU=uv;vec3 p=position;p.x+=sin(p.y*2.0+time*5.0)*0.3;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}`,
        fragmentShader:`varying vec2 vU;void main(){vec3 c=mix(vec3(0.6,0.85,1.0),vec3(0.9,0.95,1.0),vU.y);float f=smoothstep(0.8,1.0,vU.y);c=mix(c,vec3(1.0),f*0.6);gl_FragColor=vec4(c,0.7);}`,
        transparent:true,side:THREE.DoubleSide,depthWrite:false
    });
    const wf=new THREE.Mesh(new THREE.PlaneGeometry(6,h,1,20),fMat);
    wf.position.set(x,h/2+5,z);wf.name='waterfall';scene.add(wf);
}

// ============================================================
//  CITY BIOME (CYBERPUNK)
// ============================================================
function createCity(){
    const g=new THREE.Group(); g.name='city';
    createCityRoads(g);
    // Buildings
    const bTypes=[
        {w:[8,15],h:[40,100],d:[8,15],c:'#1a1a2e'},
        {w:[10,20],h:[25,60],d:[10,20],c:'#1a1a33'},
        {w:[12,25],h:[10,30],d:[10,20],c:'#222233'},
        {w:[6,10],h:[5,15],d:[6,10],c:'#2a2a3a'}
    ];
    for(let i=0;i<130;i++){
        const t=bTypes[Math.floor(Math.random()*bTypes.length)];
        const w=t.w[0]+Math.random()*(t.w[1]-t.w[0]);
        const h=t.h[0]+Math.random()*(t.h[1]-t.h[0]);
        const d=t.d[0]+Math.random()*(t.d[1]-t.d[0]);
        const bx=(Math.random()-0.5)*560, bz=(Math.random()-0.5)*560;
        if(Math.abs(bx)<10||Math.abs(bz)<10)continue;
        const b=createBuilding(w,h,d,t.c);b.position.set(bx,h/2,bz);
        b.castShadow=true;b.receiveShadow=true;g.add(b);
    }
    // Neon signs
    for(let i=0;i<50;i++){
        const n=createNeonSign();n.position.set((Math.random()-0.5)*400,5+Math.random()*25,(Math.random()-0.5)*400);
        g.add(n);
    }
    // Street lights
    for(let i=-250;i<260;i+=25)for(let s of[-1,1]){
        const l=createStreetLight();l.position.set(s*7,0,i);g.add(l);
    }
    // Highway
    createHighway(g);
    // Bridge
    createBridge(g);
    scene.add(g);
}

function createBuilding(w,h,d,baseColor){
    const g=new THREE.Group();
    const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),
        new THREE.MeshStandardMaterial({color:baseColor,roughness:0.6,metalness:0.4}));
    m.castShadow=true;m.receiveShadow=true;g.add(m);
    // Windows
    const rows=Math.floor(h/3),cols=Math.floor(w/3);
    for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
        if(Math.random()>0.6)continue;
        const lit=Math.random()>0.35;
        const wMat=new THREE.MeshStandardMaterial({
            color:lit?'#ffffcc':'#111122',
            emissive:lit?(Math.random()>0.7?'#aaccff':'#ffddaa'):'#000000',
            emissiveIntensity:lit?0.6:0,roughness:0.1,metalness:0.8
        });
        const wx=(c-cols/2+0.5)*3,wy=(r-rows/2+0.5)*3;
        const f=new THREE.Mesh(new THREE.PlaneGeometry(1.5,2),wMat);
        f.position.set(wx,wy,d/2+0.05);g.add(f);
        const b=f.clone();b.position.z=-d/2-0.05;b.rotation.y=Math.PI;g.add(b);
    }
    // Neon accent strips on tall buildings
    if(h>40){
        const nColors=['#ff0066','#00ffcc','#ff6600','#cc00ff','#00aaff'];
        for(let i=0;i<3;i++){
            const nc=nColors[Math.floor(Math.random()*nColors.length)];
            const strip=new THREE.Mesh(new THREE.BoxGeometry(w+0.2,0.3,0.1),
                new THREE.MeshStandardMaterial({color:'#111',emissive:nc,emissiveIntensity:2,roughness:0.3,metalness:0.7}));
            strip.position.set(0,(Math.random()-0.5)*h*0.8,d/2+0.1);g.add(strip);
            const sl=new THREE.PointLight(nc,0.8,15);
            sl.position.set(0,strip.position.y,d/2+2);g.add(sl);
        }
    }
    // Rooftop
    if(h>30){
        for(let i=0;i<3;i++){
            const bx=new THREE.Mesh(new THREE.BoxGeometry(2,1.5,2),
                new THREE.MeshStandardMaterial({color:'#444',roughness:0.8}));
            bx.position.set((Math.random()-0.5)*(w-4),h/2+0.75,(Math.random()-0.5)*(d-4));
            bx.castShadow=true;g.add(bx);
        }
        const ant=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.1,5),
            new THREE.MeshStandardMaterial({color:'#888',metalness:0.9}));
        ant.position.set(0,h/2+2.5,0);g.add(ant);
        // Red aircraft light
        const al=new THREE.PointLight('#ff0000',0.5,10);
        al.position.set(0,h/2+5,0);g.add(al);
    }
    return g;
}

function createNeonSign(){
    const g=new THREE.Group();
    const colors=['#ff0066','#00ffcc','#ff6600','#cc00ff','#00aaff','#ffaa00'];
    const c=colors[Math.floor(Math.random()*colors.length)];
    const s=new THREE.Mesh(new THREE.BoxGeometry(4+Math.random()*3,1.5,0.2),
        new THREE.MeshStandardMaterial({color:'#111',emissive:c,emissiveIntensity:2.5,roughness:0.3,metalness:0.7}));
    g.add(s);
    const l=new THREE.PointLight(c,2.5,25);l.position.set(0,0,2);g.add(l);
    const p=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.1,2),
        new THREE.MeshStandardMaterial({color:'#444',metalness:0.8}));
    p.position.y=-1;g.add(p);
    return g;
}

function createStreetLight(){
    const g=new THREE.Group();
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(0.15,0.2,7,8),
        new THREE.MeshStandardMaterial({color:'#222',roughness:0.6,metalness:0.7}));
    pole.position.y=3.5;pole.castShadow=true;g.add(pole);
    const arm=new THREE.Mesh(new THREE.BoxGeometry(2,0.1,0.1),
        new THREE.MeshStandardMaterial({color:'#222',metalness:0.7}));
    arm.position.set(1,7,0);g.add(arm);
    const lamp=new THREE.Mesh(new THREE.SphereGeometry(0.3,8,8),
        new THREE.MeshStandardMaterial({color:'#fffaf0',emissive:'#ffcc88',emissiveIntensity:1}));
    lamp.position.set(2,6.8,0);g.add(lamp);
    const l=new THREE.PointLight('#ffcc88',1,30);l.position.set(2,6.5,0);l.castShadow=false;g.add(l);
    return g;
}

function createCityRoads(g){
    const rMat=new THREE.MeshStandardMaterial({color:'#1a1a1a',roughness:0.9,metalness:0.1});
    const roads=[[0,0.05,0,12,0.1,600],[0,0.05,0,600,0.1,12],[100,0.05,0,8,0.1,400],[-100,0.05,0,8,0.1,400],[0,0.05,80,400,0.1,8],[0,0.05,-80,400,0.1,8]];
    roads.forEach(r=>{
        const rd=new THREE.Mesh(new THREE.BoxGeometry(r[3],r[4],r[5]),rMat);
        rd.position.set(r[0],r[1],r[2]);rd.receiveShadow=true;g.add(rd);
        // Yellow center line
        const ln=new THREE.Mesh(new THREE.PlaneGeometry(r[3]*0.04,r[5]*0.8),
            new THREE.MeshBasicMaterial({color:'#ffaa00'}));
        ln.rotation.x=-Math.PI/2;ln.position.set(r[0],0.12,r[2]);g.add(ln);
    });
    // Sidewalks
    const swM=new THREE.MeshStandardMaterial({color:'#333',roughness:0.8});
    for(let s of[-1,1]){
        const s1=new THREE.Mesh(new THREE.BoxGeometry(3,0.2,600),swM);s1.position.set(s*7.5,0.1,0);s1.receiveShadow=true;g.add(s1);
        const s2=new THREE.Mesh(new THREE.BoxGeometry(600,0.2,3),swM);s2.position.set(0,0.1,s*7.5);s2.receiveShadow=true;g.add(s2);
    }
    // Wet road reflections (rain effect planes)
    for(let i=0;i<15;i++){
        const rp=new THREE.Mesh(new THREE.PlaneGeometry(20,20),
            new THREE.MeshStandardMaterial({color:'#111122',roughness:0.02,metalness:0.95,transparent:true,opacity:0}));
        rp.rotation.x=-Math.PI/2;rp.position.set((Math.random()-0.5)*300,0.07,(Math.random()-0.5)*300);
        rp.name='puddle';g.add(rp);puddles.push(rp);
    }
}

function createHighway(g){
    const rMat=new THREE.MeshStandardMaterial({color:'#222',roughness:0.9});
    const hw=new THREE.Mesh(new THREE.BoxGeometry(600,0.5,14),rMat);
    hw.position.set(0,10,-200);hw.castShadow=true;hw.receiveShadow=true;g.add(hw);
    for(let s of[-1,1]){
        const b=new THREE.Mesh(new THREE.BoxGeometry(600,1,0.5),
            new THREE.MeshStandardMaterial({color:'#aaa',roughness:0.5}));
        b.position.set(0,10.75,-200+s*6.5);g.add(b);
    }
    for(let x=-280;x<300;x+=40){
        const p=new THREE.Mesh(new THREE.CylinderGeometry(0.8,1,10,8),
            new THREE.MeshStandardMaterial({color:'#444',roughness:0.7}));
        p.position.set(x,5,-200);p.castShadow=true;g.add(p);
    }
    // Neon barrier lights on highway
    for(let x=-250;x<260;x+=30){
        const nl=new THREE.PointLight('#ff0066',0.3,8);
        nl.position.set(x,10.5,-200+7);g.add(nl);
    }
}

function createBridge(g){
    const bM=new THREE.MeshStandardMaterial({color:'#555',roughness:0.6,metalness:0.4});
    const d=new THREE.Mesh(new THREE.BoxGeometry(60,0.8,14),bM);
    d.position.set(0,5,200);d.castShadow=true;d.receiveShadow=true;g.add(d);
    for(let s of[-1,1]){
        const r=new THREE.Mesh(new THREE.BoxGeometry(60,1.2,0.3),
            new THREE.MeshStandardMaterial({color:'#777',metalness:0.6}));
        r.position.set(0,6,200+s*6.5);g.add(r);
    }
    for(let s of[-1,1]){
        const t=new THREE.Mesh(new THREE.BoxGeometry(2,15,2),bM);
        t.position.set(s*25,7.5,200);t.castShadow=true;g.add(t);
    }
}

// ============================================================
//  FOREST
// ============================================================
function createForest(){
    const g=new THREE.Group();g.name='forest';
    const cx=-500,cz=-400;
    for(let i=0;i<300;i++){
        const tx=cx+(Math.random()-0.5)*600,tz=cz+(Math.random()-0.5)*600;
        const tree=createTree(Math.random());
        tree.position.set(tx,getH(tx,tz),tz);tree.castShadow=true;g.add(tree);
    }
    for(let i=0;i<50;i++){
        const rx=cx+(Math.random()-0.5)*500,rz=cz+(Math.random()-0.5)*500;
        const rock=createRock();rock.position.set(rx,getH(rx,rz),rz);g.add(rock);
    }
    createCave(g,cx-100,cz-150);
    createWildlife(g,cx,cz);
    scene.add(g);
}

function createTree(type){
    const g=new THREE.Group();
    if(type<0.4){
        const th=4+Math.random()*3;
        g.add(Object.assign(new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.4,th,6),
            new THREE.MeshStandardMaterial({color:'#4a3728',roughness:0.9})),{position:new THREE.Vector3(0,th/2,0)}));
        for(let l=0;l<4;l++){
            const c=new THREE.Mesh(new THREE.ConeGeometry(3-l*0.6,3,8),
                new THREE.MeshStandardMaterial({color:new THREE.Color().setHSL(0.28+Math.random()*0.05,0.6,0.25+Math.random()*0.1),roughness:0.8}));
            c.position.y=th+l*1.8;c.castShadow=true;g.add(c);
        }
    }else if(type<0.8){
        const th=3+Math.random()*4;
        g.add(Object.assign(new THREE.Mesh(new THREE.CylinderGeometry(0.25,0.5,th,6),
            new THREE.MeshStandardMaterial({color:'#5a3d2b',roughness:0.9})),{position:new THREE.Vector3(0,th/2,0)}));
        for(let i=0;i<5;i++){
            const c=new THREE.Mesh(new THREE.SphereGeometry(2+Math.random()*1.5,8,6),
                new THREE.MeshStandardMaterial({color:new THREE.Color().setHSL(0.28+Math.random()*0.08,0.5+Math.random()*0.2,0.2+Math.random()*0.15),roughness:0.8}));
            c.position.set((Math.random()-0.5)*2,th+1+Math.random()*2,(Math.random()-0.5)*2);
            c.castShadow=true;g.add(c);
        }
    }else{
        const th=5+Math.random()*5;
        g.add(Object.assign(new THREE.Mesh(new THREE.CylinderGeometry(0.15,0.5,th,5),
            new THREE.MeshStandardMaterial({color:'#3a2a1a',roughness:0.9})),{position:new THREE.Vector3(0,th/2,0)}));
    }
    g.userData.isTree=true;g.userData.windPhase=Math.random()*Math.PI*2;
    return g;
}

function createRock(){
    const s=1+Math.random()*3;
    const geo=new THREE.DodecahedronGeometry(s,1);
    const p=geo.attributes.position.array;
    for(let i=0;i<p.length;i+=3){p[i]*=0.7+Math.random()*0.6;p[i+1]*=0.5+Math.random()*0.5;p[i+2]*=0.7+Math.random()*0.6;}
    geo.computeVertexNormals();
    const r=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:new THREE.Color().setHSL(0,0,0.3+Math.random()*0.2),roughness:0.9}));
    r.rotation.y=Math.random()*Math.PI;r.castShadow=true;r.receiveShadow=true;return r;
}

function createCave(g,x,z){
    const arch=new THREE.Mesh(new THREE.TorusGeometry(5,1.5,8,12,Math.PI),
        new THREE.MeshStandardMaterial({color:'#3a3a3a',roughness:0.95}));
    arch.position.set(x,2.5,z);arch.rotation.y=Math.PI/4;g.add(arch);
    const int=new THREE.Mesh(new THREE.BoxGeometry(10,5,15),
        new THREE.MeshStandardMaterial({color:'#1a1a1a',roughness:1,side:THREE.BackSide}));
    int.position.set(x,2.5,z+7);g.add(int);
    for(let i=0;i<5;i++){
        const cr=new THREE.Mesh(new THREE.OctahedronGeometry(0.3+Math.random()*0.3),
            new THREE.MeshStandardMaterial({color:'#44aaff',emissive:'#2266ff',emissiveIntensity:1.5,transparent:true,opacity:0.8}));
        cr.position.set(x+(Math.random()-0.5)*6,0.5+Math.random()*2,z+3+Math.random()*8);g.add(cr);
    }
}

function createWildlife(g,cx,cz){
    for(let i=0;i<8;i++){
        const d=createDeer();d.position.set(cx+(Math.random()-0.5)*400,0,cz+(Math.random()-0.5)*400);
        d.userData.type='deer';d.userData.wanderCenter=d.position.clone();d.userData.wanderRadius=30;
        d.userData.wanderAngle=Math.random()*Math.PI*2;d.userData.speed=0.5+Math.random()*0.5;
        npcs.push(d);g.add(d);
    }
    for(let i=0;i<15;i++){
        const b=createBird();b.position.set(cx+(Math.random()-0.5)*500,20+Math.random()*30,cz+(Math.random()-0.5)*500);
        b.userData.type='bird';b.userData.flyRadius=50+Math.random()*50;
        b.userData.flyAngle=Math.random()*Math.PI*2;b.userData.flySpeed=0.5+Math.random();
        b.userData.flyCenter=b.position.clone();npcs.push(b);g.add(b);
    }
}

function createDeer(){
    const g=new THREE.Group();
    g.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(1.2,0.8,0.6),
        new THREE.MeshStandardMaterial({color:'#8B6914'})),{position:new THREE.Vector3(0,1,0)}));
    g.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(0.4,0.5,0.4),
        new THREE.MeshStandardMaterial({color:'#8B6914'})),{position:new THREE.Vector3(0.7,1.4,0)}));
    const lM=new THREE.MeshStandardMaterial({color:'#7a5c12'});
    const lG=new THREE.CylinderGeometry(0.08,0.06,0.8,4);
    [[-0.4,0.4,0.2],[-0.4,0.4,-0.2],[0.4,0.4,0.2],[0.4,0.4,-0.2]].forEach(p=>{
        g.add(Object.assign(new THREE.Mesh(lG,lM),{position:new THREE.Vector3(...p)}));
    });
    return g;
}

function createBird(){
    const g=new THREE.Group();
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.15,6,4),new THREE.MeshStandardMaterial({color:'#222'})));
    const wG=new THREE.PlaneGeometry(0.6,0.2);const wM=new THREE.MeshStandardMaterial({color:'#333',side:THREE.DoubleSide});
    for(let s of[-1,1]){const w=new THREE.Mesh(wG,wM);w.position.set(0,0.05,s*0.3);w.rotation.x=s*0.3;g.add(w);}
    return g;
}

// ============================================================
//  VILLAGE
// ============================================================
function createVillage(){
    const g=new THREE.Group();g.name='village';const cx=500,cz=-300;
    for(let i=0;i<20;i++){
        const h=createVillageHouse();
        const a=(i/20)*Math.PI*2,r=30+Math.random()*80;
        h.position.set(cx+Math.cos(a)*r,getH(cx+Math.cos(a)*r,cz+Math.sin(a)*r),cz+Math.sin(a)*r);
        h.rotation.y=a+Math.PI/2;h.castShadow=true;g.add(h);
    }
    const wM=new THREE.MeshStandardMaterial({color:'#8b7355',roughness:1});
    for(let i=0;i<6;i++){const p=new THREE.Mesh(new THREE.PlaneGeometry(3,60),wM);
        p.rotation.x=-Math.PI/2;p.rotation.z=(i/6)*Math.PI;p.position.set(cx,0.1,cz);g.add(p);}
    for(let i=0;i<30;i++){const t=createTree(Math.random()*0.8);
        t.position.set(cx+(Math.random()-0.5)*300,0,cz+(Math.random()-0.5)*300);g.add(t);}
    scene.add(g);
}

function createVillageHouse(){
    const g=new THREE.Group();
    const w=5+Math.random()*3,h=3+Math.random()*2,d=5+Math.random()*3;
    const wc=['#d4b896','#c4a882','#b89870'][Math.floor(Math.random()*3)];
    g.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(w,h,d),
        new THREE.MeshStandardMaterial({color:wc,roughness:0.9})),{position:new THREE.Vector3(0,h/2,0),castShadow:true,receiveShadow:true}));
    // Roof
    const rs=new THREE.Shape();rs.moveTo(-w/2-0.5,0);rs.lineTo(0,h*0.5);rs.lineTo(w/2+0.5,0);
    const roof=new THREE.Mesh(new THREE.ExtrudeGeometry(rs,{depth:d+1,bevelEnabled:false}),
        new THREE.MeshStandardMaterial({color:'#8b4513',roughness:0.8}));
    roof.position.set(0,h,-d/2-0.5);roof.castShadow=true;g.add(roof);
    // Door
    g.add(Object.assign(new THREE.Mesh(new THREE.PlaneGeometry(1.2,2.2),
        new THREE.MeshStandardMaterial({color:'#5a3a1a'})),{position:new THREE.Vector3(0,1.1,d/2+0.05)}));
    // Windows
    const wM=new THREE.MeshStandardMaterial({color:'#aaddff',emissive:'#ffddaa',emissiveIntensity:0.3,roughness:0.1,metalness:0.5});
    for(let s of[-1,1])g.add(Object.assign(new THREE.Mesh(new THREE.PlaneGeometry(0.8,0.8),wM),
        {position:new THREE.Vector3(s*1.5,h*0.6,d/2+0.05)}));
    // Chimney
    g.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(0.8,2,0.8),
        new THREE.MeshStandardMaterial({color:'#664433'})),{position:new THREE.Vector3(w/4,h+h*0.25,0)}));
    return g;
}

// ============================================================
//  FACTORY
// ============================================================
function createFactory(){
    const g=new THREE.Group();g.name='factory';const cx=-500,cz=300;
    g.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(60,15,40),
        new THREE.MeshStandardMaterial({color:'#2a2a2a',roughness:0.85,metalness:0.4})),
        {position:new THREE.Vector3(cx,7.5,cz),castShadow:true,receiveShadow:true}));
    for(let i=0;i<3;i++){
        g.add(Object.assign(new THREE.Mesh(new THREE.CylinderGeometry(1.5,2,25,12),
            new THREE.MeshStandardMaterial({color:'#333',roughness:0.7,metalness:0.5})),
            {position:new THREE.Vector3(cx-20+i*15,12.5,cz+15),castShadow:true}));
        // Smoke
        const sG=new THREE.BufferGeometry();const sP=new Float32Array(150);
        for(let j=0;j<50;j++){sP[j*3]=(Math.random()-0.5)*3;sP[j*3+1]=Math.random()*15;sP[j*3+2]=(Math.random()-0.5)*3;}
        sG.setAttribute('position',new THREE.BufferAttribute(sP,3));
        const sm=new THREE.Points(sG,new THREE.PointsMaterial({color:'#888',size:2,transparent:true,opacity:0.3,depthWrite:false}));
        sm.position.set(cx-20+i*15,25,cz+15);sm.name='smoke';g.add(sm);
    }
    for(let i=0;i<4;i++){
        g.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(20,8,15),
            new THREE.MeshStandardMaterial({color:'#3a3a2a',roughness:0.85,metalness:0.3})),
            {position:new THREE.Vector3(cx+(Math.random()-0.5)*120,4,cz+40+(Math.random()-0.5)*100),castShadow:true}));
    }
    for(let i=0;i<8;i++){
        const pipe=new THREE.Mesh(new THREE.CylinderGeometry(0.3,0.3,30,8),
            new THREE.MeshStandardMaterial({color:'#886644',roughness:0.5,metalness:0.7}));
        pipe.position.set(cx+(Math.random()-0.5)*50,3+Math.random()*8,cz+(Math.random()-0.5)*30);
        pipe.rotation.z=Math.PI/2;g.add(pipe);
    }
    for(let i=0;i<3;i++){const c=createRustyCar();c.position.set(cx+40+Math.random()*30,0,cz+(Math.random()-0.5)*60);
        c.rotation.y=Math.random()*Math.PI;g.add(c);}
    scene.add(g);
}

function createRustyCar(){
    const g=new THREE.Group();const rc='#7a4422';
    g.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(4,1.2,2),
        new THREE.MeshStandardMaterial({color:rc,roughness:0.95,metalness:0.3})),{position:new THREE.Vector3(0,0.8,0)}));
    g.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(2,1,1.8),
        new THREE.MeshStandardMaterial({color:'#5a3311',roughness:0.95})),{position:new THREE.Vector3(-0.3,1.8,0)}));
    return g;
}

// ============================================================
//  MOUNTAINS
// ============================================================
function createMountains(){
    const g=new THREE.Group();g.name='mountains';const cx=0,cz=-700;
    for(let i=0;i<8;i++){
        const pk=createMountainPeak();
        const a=(i/8)*Math.PI*2,r=50+Math.random()*150;
        pk.position.set(cx+Math.cos(a)*r,getH(cx+Math.cos(a)*r,cz+Math.sin(a)*r),cz+Math.sin(a)*r);
        pk.castShadow=true;g.add(pk);
    }
    // Snow
    const sG=new THREE.BufferGeometry();const sP=new Float32Array(9000);
    for(let i=0;i<3000;i++){sP[i*3]=cx+(Math.random()-0.5)*600;sP[i*3+1]=20+Math.random()*80;sP[i*3+2]=cz+(Math.random()-0.5)*600;}
    sG.setAttribute('position',new THREE.BufferAttribute(sP,3));
    g.add(new THREE.Points(sG,new THREE.PointsMaterial({color:'#fff',size:0.5,transparent:true,opacity:0.6,depthWrite:false})));
    // Secret area
    const sg=new THREE.Group();
    sg.add(Object.assign(new THREE.Mesh(new THREE.TorusGeometry(4,1,8,12,Math.PI),
        new THREE.MeshStandardMaterial({color:'#2a2a2a',roughness:0.95})),{position:new THREE.Vector3(cx-80,8,cz-100),rotation:new THREE.Euler(0,Math.PI/6,0)}));
    sg.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(1.5,1,1),
        new THREE.MeshStandardMaterial({color:'#8B6914',emissive:'#ffaa00',emissiveIntensity:0.5,roughness:0.5,metalness:0.6})),
        {position:new THREE.Vector3(cx-80,0.5,cz-88)}));
    const rune=new THREE.Mesh(new THREE.RingGeometry(1.5,2,16),
        new THREE.MeshStandardMaterial({color:'#ff4400',emissive:'#ff2200',emissiveIntensity:2,transparent:true,opacity:0.7,side:THREE.DoubleSide}));
    rune.rotation.x=-Math.PI/2;rune.position.set(cx-80,0.1,cz-88);sg.add(rune);
    g.add(sg);
    // Trees
    for(let i=0;i<60;i++){const t=createTree(0.1);
        const tx=cx+(Math.random()-0.5)*400,tz=cz+(Math.random()-0.5)*400;
        const ty=getH(tx,tz);if(ty>40)continue;t.position.set(tx,ty,tz);g.add(t);}
    scene.add(g);
}

function createMountainPeak(){
    const h=30+Math.random()*50,r=20+Math.random()*30;
    const g=new THREE.Group();
    const pk=new THREE.Mesh(new THREE.ConeGeometry(r,h,6+Math.floor(Math.random()*4)),
        new THREE.MeshStandardMaterial({color:'#889999',roughness:0.8,flatShading:true}));
    pk.position.y=h/2;pk.castShadow=true;g.add(pk);
    const sc=new THREE.Mesh(new THREE.ConeGeometry(r*0.4,h*0.3,6),
        new THREE.MeshStandardMaterial({color:'#f0f0f0',roughness:0.6,flatShading:true}));
    sc.position.y=h*0.35;g.add(sc);
    return g;
}

// ============================================================
//  BEACH
// ============================================================
function createBeach(){
    const g=new THREE.Group();g.name='beach';const cx=400,cz=500;
    for(let i=0;i<25;i++){const p=createPalmTree();
        p.position.set(cx+(Math.random()-0.5)*200,getH(cx+(Math.random()-0.5)*200,cz-100+Math.random()*100),cz-100+Math.random()*100);g.add(p);}
    for(let i=0;i<10;i++){const u=createBeachUmbrella();
        u.position.set(cx+(Math.random()-0.5)*150,0,cz-50+Math.random()*60);g.add(u);}
    // Wet sand
    g.add(Object.assign(new THREE.Mesh(new THREE.PlaneGeometry(200,30),
        new THREE.MeshStandardMaterial({color:'#9a8255',roughness:0.02,metalness:0.5})),
        {rotation:new THREE.Euler(-Math.PI/2,0,0),position:new THREE.Vector3(cx,0.05,cz-10)}));
    scene.add(g);
}

function createPalmTree(){
    const g=new THREE.Group();
    const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,0),new THREE.Vector3(0.5,3,0),new THREE.Vector3(1,6,0),new THREE.Vector3(0.5,9,0)]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve,12,0.3,8,false),new THREE.MeshStandardMaterial({color:'#6b4226',roughness:0.9})));
    for(let i=0;i<7;i++){const a=(i/7)*Math.PI*2;
        const fC=new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,0),new THREE.Vector3(2,-1,0),new THREE.Vector3(5,-3,0)]);
        const f=new THREE.Mesh(new THREE.TubeGeometry(fC,8,0.15,4,false),new THREE.MeshStandardMaterial({color:'#228B22',roughness:0.7,side:THREE.DoubleSide}));
        f.position.set(0.5,9,0);f.rotation.y=a;g.add(f);}
    g.userData.isTree=true;g.userData.windPhase=Math.random()*Math.PI*2;return g;
}

function createBeachUmbrella(){
    const g=new THREE.Group();const c=['#ff4444','#4444ff','#ffaa00','#44aa44'][Math.floor(Math.random()*4)];
    g.add(Object.assign(new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,3,6),
        new THREE.MeshStandardMaterial({color:'#aaa',metalness:0.8})),{position:new THREE.Vector3(0,1.5,0)}));
    g.add(Object.assign(new THREE.Mesh(new THREE.ConeGeometry(2,1,16,1,true),
        new THREE.MeshStandardMaterial({color:c,side:THREE.DoubleSide,roughness:0.7})),{position:new THREE.Vector3(0,3,0)}));
    return g;
}

// ============================================================
//  CHARACTER
// ============================================================
function createCharacter(){
    characterGroup=new THREE.Group();
    characterGroup.name='playerCharacter';

    // ---- BODY ----
    // Torso - futuristic combat suit
    const suitMat=new THREE.MeshStandardMaterial({color:'#1a1a2e',roughness:0.4,metalness:0.6});
    const torso=new THREE.Mesh(new THREE.BoxGeometry(0.9,1.0,0.5),suitMat);
    torso.position.y=1.35;characterGroup.add(torso);

    // Chest armor plate
    const chestPlate=new THREE.Mesh(new THREE.BoxGeometry(0.7,0.5,0.15),
        new THREE.MeshStandardMaterial({color:'#2a2a4a',roughness:0.3,metalness:0.7}));
    chestPlate.position.set(0,1.5,0.3);characterGroup.add(chestPlate);

    // Head
    const head=new THREE.Mesh(new THREE.SphereGeometry(0.22,12,10),
        new THREE.MeshStandardMaterial({color:'#d4a882',roughness:0.7}));
    head.position.y=2.1;characterGroup.add(head);

    // Hair
    const hair=new THREE.Mesh(new THREE.SphereGeometry(0.24,12,10,0,Math.PI*2,0,Math.PI*0.55),
        new THREE.MeshStandardMaterial({color:'#1a1a1a',roughness:0.9}));
    hair.position.y=2.15;characterGroup.add(hair);

    // Spiky hair strands
    for(let i=0;i<8;i++){
        const strand=new THREE.Mesh(new THREE.ConeGeometry(0.06,0.25+Math.random()*0.15,4),
            new THREE.MeshStandardMaterial({color:'#1a1a1a',roughness:0.9}));
        const a=(i/8)*Math.PI*2;
        strand.position.set(Math.cos(a)*0.15,2.3+Math.random()*0.1,Math.sin(a)*0.15);
        strand.rotation.x=Math.cos(a)*0.4;strand.rotation.z=Math.sin(a)*0.4;
        characterGroup.add(strand);
    }

    // Eyes
    for(let s of[-0.08,0.08]){
        const eye=new THREE.Mesh(new THREE.SphereGeometry(0.04,6,6),
            new THREE.MeshStandardMaterial({color:'#ffffff',emissive:'#aaddff',emissiveIntensity:0.3}));
        eye.position.set(s,2.12,0.2);characterGroup.add(eye);
        const pupil=new THREE.Mesh(new THREE.SphereGeometry(0.02,6,6),
            new THREE.MeshStandardMaterial({color:'#2244aa'}));
        pupil.position.set(s,2.12,0.23);characterGroup.add(pupil);
    }

    // Jacket (open over suit)
    const jacketMat=new THREE.MeshStandardMaterial({color:'#1a0a2e',roughness:0.6,metalness:0.3});
    for(let s of[-1,1]){
        const panel=new THREE.Mesh(new THREE.BoxGeometry(0.15,0.9,0.45),jacketMat);
        panel.position.set(s*0.5,1.35,0);characterGroup.add(panel);
    }
    // Jacket collar
    const collar=new THREE.Mesh(new THREE.BoxGeometry(0.95,0.15,0.48),jacketMat);
    collar.position.set(0,1.85,0.02);characterGroup.add(collar);

    // Arms
    const armMat=new THREE.MeshStandardMaterial({color:'#1a1a2e',roughness:0.4,metalness:0.6});
    const gloveMat=new THREE.MeshStandardMaterial({color:'#222',roughness:0.5,metalness:0.7});
    for(let s of[-1,1]){
        // Upper arm
        const upper=new THREE.Mesh(new THREE.BoxGeometry(0.18,0.45,0.18),armMat);
        upper.position.set(s*0.55,1.55,0);characterGroup.add(upper);
        // Tactical glove
        const glove=new THREE.Mesh(new THREE.BoxGeometry(0.16,0.2,0.16),gloveMat);
        glove.position.set(s*0.55,1.0,0);characterGroup.add(glove);
        // Tech bracelet on wrist
        const brac=new THREE.Mesh(new THREE.BoxGeometry(0.18,0.06,0.18),
            new THREE.MeshStandardMaterial({color:'#444',emissive:'#4444ff',emissiveIntensity:1,roughness:0.2,metalness:0.8}));
        brac.position.set(s*0.55,1.12,0);characterGroup.add(brac);
    }

    // Left hand reference (for energy effects)
    leftHand=new THREE.Object3D();
    leftHand.position.set(-0.55,1.0,0);characterGroup.add(leftHand);

    // Right hand reference (for energy ball)
    rightHand=new THREE.Object3D();
    rightHand.position.set(0.55,1.0,0);characterGroup.add(rightHand);

    // Legs
    const legMat=new THREE.MeshStandardMaterial({color:'#15152a',roughness:0.5,metalness:0.5});
    for(let s of[-1,1]){
        const leg=new THREE.Mesh(new THREE.BoxGeometry(0.22,0.55,0.22),legMat);
        leg.position.set(s*0.2,0.7,0);characterGroup.add(leg);
        // Armored boots
        const boot=new THREE.Mesh(new THREE.BoxGeometry(0.24,0.3,0.3),
            new THREE.MeshStandardMaterial({color:'#222',roughness:0.4,metalness:0.7}));
        boot.position.set(s*0.2,0.28,0.03);characterGroup.add(boot);
        // Boot accent
        const ba=new THREE.Mesh(new THREE.BoxGeometry(0.25,0.05,0.31),
            new THREE.MeshStandardMaterial({emissive:'#6644ff',emissiveIntensity:1,color:'#111'}));
        ba.position.set(s*0.2,0.15,0.03);characterGroup.add(ba);
    }

    // ---- GLOWING SUIT LINES ----
    const lineColor='#6644ff';
    const lineMat=new THREE.MeshStandardMaterial({color:lineColor,emissive:lineColor,emissiveIntensity:2,roughness:0.1,metalness:0.9});
    // Chest V-line
    const vl1=new THREE.Mesh(new THREE.BoxGeometry(0.04,0.5,0.02),lineMat);
    vl1.position.set(-0.15,1.5,0.31);vl1.rotation.z=0.3;characterGroup.add(vl1);
    suitGlowLines.push(vl1);
    const vl2=new THREE.Mesh(new THREE.BoxGeometry(0.04,0.5,0.02),lineMat);
    vl2.position.set(0.15,1.5,0.31);vl2.rotation.z=-0.3;characterGroup.add(vl2);
    suitGlowLines.push(vl2);
    // Side lines
    for(let s of[-1,1]){
        const sl=new THREE.Mesh(new THREE.BoxGeometry(0.02,0.9,0.02),lineMat.clone());
        sl.position.set(s*0.46,1.35,0);characterGroup.add(sl);
        suitGlowLines.push(sl);
    }
    // Arm lines
    for(let s of[-1,1]){
        const al=new THREE.Mesh(new THREE.BoxGeometry(0.02,0.4,0.02),lineMat.clone());
        al.position.set(s*0.55,1.35,0);characterGroup.add(al);
        suitGlowLines.push(al);
    }

    // ---- ENERGY BALL (right hand) ----
    energyBallMat=new THREE.MeshStandardMaterial({
        color:'#4444ff',emissive:'#4422ff',emissiveIntensity:3,
        transparent:true,opacity:0.8,roughness:0.0,metalness:1.0
    });
    energyBall=new THREE.Mesh(new THREE.SphereGeometry(0.15,16,16),energyBallMat);
    energyBall.position.set(0.55,1.0,0.3);
    characterGroup.add(energyBall);

    // Energy ball point light
    const ebl=new THREE.PointLight('#6644ff',0,8);
    ebl.position.set(0.55,1.0,0.5);ebl.name='energyBallLight';
    characterGroup.add(ebl);

    // ---- XP AURA ----
    xpParticleGeo=new THREE.BufferGeometry();
    const xpCount=500;
    const xpPos=new Float32Array(xpCount*3);
    const xpCol=new Float32Array(xpCount*3);
    for(let i=0;i<xpCount;i++){
        const a=Math.random()*Math.PI*2,r=0.5+Math.random()*1.5;
        xpPos[i*3]=Math.cos(a)*r;xpPos[i*3+1]=Math.random()*3;xpPos[i*3+2]=Math.sin(a)*r;
        // Blue-purple gradient
        const t=Math.random();
        xpCol[i*3]=0.2+t*0.4;xpCol[i*3+1]=0.1+t*0.2;xpCol[i*3+2]=0.8+t*0.2;
    }
    xpParticleGeo.setAttribute('position',new THREE.BufferAttribute(xpPos,3));
    xpParticleGeo.setAttribute('color',new THREE.BufferAttribute(xpCol,3));
    xpParticles=new THREE.Points(xpParticleGeo,new THREE.PointsMaterial({
        size:0.08,vertexColors:true,transparent:true,opacity:0,depthWrite:false,
        blending:THREE.AdditiveBlending
    }));
    characterGroup.add(xpParticles);

    // ---- FLOATING XP SYMBOLS ----
    const xpSymbolGroup=new THREE.Group();xpSymbolGroup.name='xpSymbols';
    const xpTexts=['XP','+','⚡','★','✦'];
    for(let i=0;i<8;i++){
        const canvas=document.createElement('canvas');canvas.width=64;canvas.height=64;
        const ctx=canvas.getContext('2d');
        ctx.fillStyle='#aa66ff';ctx.font='bold 40px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.fillText(xpTexts[i%xpTexts.length],32,32);
        const tex=new THREE.CanvasTexture(canvas);
        const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,opacity:0,blending:THREE.AdditiveBlending}));
        sprite.position.set((Math.random()-0.5)*2,1+Math.random()*2,(Math.random()-0.5)*2);
        sprite.scale.set(0.3,0.3,1);sprite.userData.floatSpeed=0.5+Math.random();
        sprite.userData.floatOffset=Math.random()*Math.PI*2;
        xpSymbolGroup.add(sprite);
    }
    characterGroup.add(xpSymbolGroup);

    // Position character in front of camera
    characterGroup.position.set(0,0,-3);
    camera.add(characterGroup);

    character=characterGroup;
}

// ============================================================
//  WEATHER
// ============================================================
function createWeatherSystems(){
    rainGeo=new THREE.BufferGeometry();
    const rp=new Float32Array(rainCount*3);
    for(let i=0;i<rainCount;i++){rp[i*3]=(Math.random()-0.5)*400;rp[i*3+1]=Math.random()*100;rp[i*3+2]=(Math.random()-0.5)*400;}
    rainGeo.setAttribute('position',new THREE.BufferAttribute(rp,3));
    rainSystem=new THREE.Points(rainGeo,new THREE.PointsMaterial({color:'#aabbdd',size:0.12,transparent:true,opacity:0.6,depthWrite:false}));
    rainSystem.visible=false;scene.add(rainSystem);
    lightningFlash=new THREE.Mesh(new THREE.PlaneGeometry(2,100),
        new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false}));
    lightningFlash.visible=false;scene.add(lightningFlash);
}

// ============================================================
//  NPCs
// ============================================================
function createNPCs(){
    // City pedestrians
    for(let i=0;i<30;i++){
        const n=createHumanNPC();n.position.set((Math.random()-0.5)*400,0,(Math.random()-0.5)*400);
        n.userData.type='pedestrian';n.userData.wanderCenter=n.position.clone();
        n.userData.wanderRadius=20+Math.random()*30;n.userData.wanderAngle=Math.random()*Math.PI*2;
        n.userData.speed=1+Math.random()*1.5;npcs.push(n);scene.add(n);
    }
    // Villagers
    for(let i=0;i<10;i++){const n=createHumanNPC('#c4946a');
        n.position.set(500+(Math.random()-0.5)*150,0,-300+(Math.random()-0.5)*150);
        n.userData.type='villager';n.userData.wanderCenter=n.position.clone();
        n.userData.wanderRadius=15;n.userData.wanderAngle=Math.random()*Math.PI*2;
        n.userData.speed=0.5+Math.random()*0.5;npcs.push(n);scene.add(n);}
}

function createHumanNPC(skin='#d4a882'){
    const g=new THREE.Group();
    const sc=['#cc3333','#3333cc','#33cc33','#cccc33','#cc33cc','#33cccc','#fff','#222'][Math.floor(Math.random()*8)];
    g.add(Object.assign(new THREE.Mesh(new THREE.SphereGeometry(0.2,8,6),
        new THREE.MeshStandardMaterial({color:skin})),{position:new THREE.Vector3(0,1.65,0)}));
    g.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(0.4,0.5,0.25),
        new THREE.MeshStandardMaterial({color:sc})),{position:new THREE.Vector3(0,1.25,0)}));
    const aM=new THREE.MeshStandardMaterial({color:skin});
    for(let s of[-1,1])g.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(0.12,0.45,0.12),aM),
        {position:new THREE.Vector3(s*0.26,1.2,0)}));
    const lM=new THREE.MeshStandardMaterial({color:'#2a2a3a'});
    for(let s of[-1,1])g.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(0.14,0.5,0.14),lM),
        {position:new THREE.Vector3(s*0.1,0.75,0)}));
    return g;
}

// ============================================================
//  VEHICLES
// ============================================================
function createVehicles(){
    for(let i=0;i<15;i++){
        const c=createCar();const lane=Math.random()>0.5?1:-1;
        const road=Math.floor(Math.random()*2);
        if(road===0){c.position.set(lane*4,0,(Math.random()-0.5)*500);c.rotation.y=lane>0?0:Math.PI;}
        else{c.position.set((Math.random()-0.5)*500,0,lane*4);c.rotation.y=lane>0?Math.PI/2:-Math.PI/2;}
        c.userData.type='car';c.userData.speed=3+Math.random()*5;c.userData.road=road;
        c.userData.lane=lane;c.userData.direction=lane>0?1:-1;
        vehicles.push(c);scene.add(c);
    }
    for(let i=0;i<8;i++){
        const c=createCar(true);const lane=Math.random()>0.5?1:-1;
        c.position.set((Math.random()-0.5)*500,10,-200+lane*4);c.rotation.y=Math.PI/2;
        c.userData.type='highwayCar';c.userData.speed=8+Math.random()*6;c.userData.direction=lane>0?1:-1;
        vehicles.push(c);scene.add(c);
    }
}

function createCar(highway=false){
    const g=new THREE.Group();
    const cc=['#cc0000','#0000cc','#cccc00','#00cc00','#fff','#222','#ff6600','#660066'][Math.floor(Math.random()*8)];
    const bl=highway?5:3.5+Math.random()*1.5;
    g.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(bl,1,1.8),
        new THREE.MeshStandardMaterial({color:cc,roughness:0.3,metalness:0.7})),{position:new THREE.Vector3(0,0.6,0),castShadow:true}));
    g.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(bl*0.5,0.8,1.6),
        new THREE.MeshStandardMaterial({color:'#88aacc',roughness:0.1,metalness:0.9,transparent:true,opacity:0.6})),
        {position:new THREE.Vector3(-0.2,1.4,0)}));
    const wG=new THREE.CylinderGeometry(0.35,0.35,0.25,10);const wM=new THREE.MeshStandardMaterial({color:'#1a1a1a'});
    [[bl*0.3,0.35,1],[bl*0.3,0.35,-1],[-bl*0.3,0.35,1],[-bl*0.3,0.35,-1]].forEach(p=>{
        const w=new THREE.Mesh(wG,wM);w.position.set(p[0],p[1],p[2]);w.rotation.x=Math.PI/2;g.add(w);});
    // Headlights
    for(let s of[-0.6,0.6])g.add(Object.assign(new THREE.Mesh(new THREE.CircleGeometry(0.15,8),
        new THREE.MeshStandardMaterial({color:'#ffffcc',emissive:'#ffffaa',emissiveIntensity:0.5})),
        {position:new THREE.Vector3(bl/2,0.6,s),rotation:new THREE.Euler(0,Math.PI/2,0)}));
    // Taillights
    for(let s of[-0.6,0.6])g.add(Object.assign(new THREE.Mesh(new THREE.CircleGeometry(0.12,8),
        new THREE.MeshStandardMaterial({color:'#ff0000',emissive:'#ff0000',emissiveIntensity:0.3})),
        {position:new THREE.Vector3(-bl/2,0.6,s),rotation:new THREE.Euler(0,-Math.PI/2,0)}));
    return g;
}

// ============================================================
//  INTERIORS
// ============================================================
function createInteriors(){
    window.interiorTemplates={
        house:createHouseInterior,
        mall:createMallInterior,
        lab:createLabInterior,
        warehouse:createWarehouseInterior
    };
}

function createHouseInterior(){
    const g=new THREE.Group();g.name='interior_house';
    g.add(Object.assign(new THREE.Mesh(new THREE.PlaneGeometry(8,8),
        new THREE.MeshStandardMaterial({color:'#8B7355',roughness:0.8})),{rotation:new THREE.Euler(-Math.PI/2,0,0)}));
    g.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(8,4,8),
        new THREE.MeshStandardMaterial({color:'#d4c8a8',roughness:0.9,side:THREE.BackSide})),{position:new THREE.Vector3(0,2,0)}));
    g.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(3,0.8,1),
        new THREE.MeshStandardMaterial({color:'#8B0000'})),{position:new THREE.Vector3(0,0.4,-3)}));
    g.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(2,1.2,0.1),
        new THREE.MeshStandardMaterial({color:'#111',emissive:'#001122',emissiveIntensity:0.5,roughness:0.1,metalness:0.8})),
        {position:new THREE.Vector3(0,1.8,3.9)}));
    g.add(Object.assign(new THREE.PointLight('#ffddaa',0.8,10),{position:new THREE.Vector3(3,3,-3)}));
    return g;
}

function createMallInterior(){
    const g=new THREE.Group();g.name='interior_mall';
    g.add(Object.assign(new THREE.Mesh(new THREE.PlaneGeometry(40,40),
        new THREE.MeshStandardMaterial({color:'#ccc',roughness:0.3,metalness:0.1})),{rotation:new THREE.Euler(-Math.PI/2,0,0)}));
    g.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(40,6,40),
        new THREE.MeshStandardMaterial({color:'#e8e0d0',roughness:0.9,side:THREE.BackSide})),{position:new THREE.Vector3(0,3,0)}));
    for(let x=-18;x<19;x+=6)g.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(5,4,0.3),
        new THREE.MeshStandardMaterial({color:'#fff',emissive:'#ffffcc',emissiveIntensity:0.3,transparent:true,opacity:0.7})),
        {position:new THREE.Vector3(x,2,-19.5)}));
    for(let x=-15;x<16;x+=10)for(let z=-15;z<16;z+=10)
        g.add(Object.assign(new THREE.PointLight('#ffffff',0.5,15),{position:new THREE.Vector3(x,5.5,z)}));
    return g;
}

function createLabInterior(){
    const g=new THREE.Group();g.name='interior_lab';
    g.add(Object.assign(new THREE.Mesh(new THREE.PlaneGeometry(20,20),
        new THREE.MeshStandardMaterial({color:'#2a2a2a',roughness:0.5,metalness:0.3})),{rotation:new THREE.Euler(-Math.PI/2,0,0)}));
    g.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(20,4,20),
        new THREE.MeshStandardMaterial({color:'#3a3a4a',roughness:0.8,side:THREE.BackSide})),{position:new THREE.Vector3(0,2,0)}));
    for(let i=0;i<3;i++)g.add(Object.assign(new THREE.Mesh(new THREE.CylinderGeometry(0.3,0.3,3,8),
        new THREE.MeshStandardMaterial({color:'#00ff88',emissive:'#00ff44',emissiveIntensity:1.5,transparent:true,opacity:0.7})),
        {position:new THREE.Vector3(8,1.5,-6+i*3)}));
    for(let x=-8;x<=8;x+=4)g.add(Object.assign(new THREE.PointLight('#aaddff',0.8,12),{position:new THREE.Vector3(x,3.8,0)}));
    return g;
}

function createWarehouseInterior(){
    const g=new THREE.Group();g.name='interior_warehouse';
    g.add(Object.assign(new THREE.Mesh(new THREE.PlaneGeometry(25,30),
        new THREE.MeshStandardMaterial({color:'#444',roughness:0.9})),{rotation:new THREE.Euler(-Math.PI/2,0,0)}));
    g.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(25,6,30),
        new THREE.MeshStandardMaterial({color:'#555544',roughness:0.95,side:THREE.BackSide})),{position:new THREE.Vector3(0,3,0)}));
    for(let i=0;i<10;i++)g.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(1+Math.random(),1+Math.random(),1+Math.random()),
        new THREE.MeshStandardMaterial({color:'#8B6914',roughness:0.9})),
        {position:new THREE.Vector3((Math.random()-0.5)*8,0.5+Math.random(),(Math.random()-0.5)*20)}));
    for(let z=-10;z<=10;z+=10)g.add(Object.assign(new THREE.PointLight('#ffddaa',0.6,15),{position:new THREE.Vector3(0,5.5,z)}));
    return g;
}

// ============================================================
//  GRASS & DETAILS
// ============================================================
function createGrassAndDetails(){
    const positions=[];
    for(let i=0;i<5000;i++){
        const x=(Math.random()-0.5)*WS*0.9,z=(Math.random()-0.5)*WS*0.9,h=getH(x,z);
        if(Math.sqrt(x*x+z*z)<100||Math.sqrt((x-400)**2+(z-500)**2)<80||h>40||h<-1)continue;
        positions.push({x,y:h,z});
    }
    const gGeo=new THREE.PlaneGeometry(0.3,1);
    const gMat=new THREE.MeshStandardMaterial({color:'#3a8a32',side:THREE.DoubleSide,roughness:0.9,alphaTest:0.5});
    const gInst=new THREE.InstancedMesh(gGeo,gMat,positions.length);
    const d=new THREE.Object3D();
    positions.forEach((p,i)=>{d.position.set(p.x,p.y+0.5,p.z);d.rotation.y=Math.random()*Math.PI;d.scale.set(1,0.8+Math.random()*0.4,1);d.updateMatrix();gInst.setMatrixAt(i,d.matrix);});
    gInst.instanceMatrix.needsUpdate=true;scene.add(gInst);
    // Flowers
    for(let i=0;i<200;i++){
        const x=(Math.random()-0.5)*WS*0.7,z=(Math.random()-0.5)*WS*0.7,h=getH(x,z);
        if(h>20||h<0)continue;
        scene.add(Object.assign(new THREE.Mesh(new THREE.SphereGeometry(0.15,4,4),
            new THREE.MeshStandardMaterial({color:new THREE.Color().setHSL(Math.random(),0.8,0.6)})),
            {position:new THREE.Vector3(x,h+0.3,z)}));
    }
}

// ============================================================
//  AUDIO
// ============================================================
function setupAudio(){
    try{
        const AC=window.AudioContext||window.webkitAudioContext;
        window.audioCtx=new AC();
        window.ambientNodes={};
        // City hum
        const o=window.audioCtx.createOscillator();const gn=window.audioCtx.createGain();
        o.type='sine';o.frequency.value=80;gn.gain.value=0;
        o.connect(gn);gn.connect(window.audioCtx.destination);o.start();
        window.ambientNodes.cityHum={osc:o,gain:gn};
    }catch(e){}
}

function updateAudio(){
    if(!window.audioCtx||!window.ambientNodes.cityHum)return;
    try{
        const cd=camera.position.distanceTo(BIOMES.CITY.center);
        const v=Math.max(0,1-cd/300)*0.05;
        window.ambientNodes.cityHum.gain.gain.value+=(v-window.ambientNodes.cityHum.gain.gain.value)*0.01;
    }catch(e){}
}

// ============================================================
//  CONTROLS
// ============================================================
function setupControls(){
    const canvas=document.getElementById('gameCanvas');
    canvas.addEventListener('click',()=>canvas.requestPointerLock());
    document.addEventListener('pointerlockchange',()=>{
        isPointerLocked=document.pointerLockElement===canvas;
        document.getElementById('controls').style.opacity=isPointerLocked?'1':'0.5';
    });
    document.addEventListener('mousemove',e=>{
        if(!isPointerLocked)return;
        yaw-=e.movementX*0.002;pitch-=e.movementY*0.002;
        pitch=Math.max(-Math.PI/2.1,Math.min(Math.PI/2.1,pitch));
    });
    let mouseDown=false, rightDown=false;
    document.addEventListener('mousedown',e=>{
        if(!isPointerLocked)return;
        if(e.button===0){mouseDown=true;handleWeaponFire();}
        if(e.button===2){rightDown=true;handleWeaponAltFire();}
    });
    document.addEventListener('mouseup',e=>{
        if(e.button===0){mouseDown=false;handleWeaponFireRelease();}
        if(e.button===2){rightDown=false;handleWeaponAltFireRelease();}
    });
    document.addEventListener('contextmenu',e=>e.preventDefault());
    document.addEventListener('keydown',e=>{
        switch(e.code){
            case'KeyW':moveF=true;break;case'KeyS':moveB=true;break;
            case'KeyA':moveL=true;break;case'KeyD':moveR=true;break;
            case'ShiftLeft':case'ShiftRight':isSprinting=true;break;
            case'Space':if(isGrounded){playerVelocity.y=8;isGrounded=false;}break;
            case'KeyF':flashlightOn=!flashlightOn;flashlight.intensity=flashlightOn?3:0;break;
            case'KeyT':gameTime=(gameTime+2)%24;break;
            case'KeyG':weatherIdx=(weatherIdx+1)%weatherTypes.length;currentWeather=weatherTypes[weatherIdx];break;
            case'KeyV':toggleInterior();break;
            case'KeyQ':fireXPPulse();break;
            case'Digit1':switchWeapon('energy');break;
            case'Digit2':switchWeapon('gun');break;
            case'Digit3':switchWeapon('sword');break;
            case'KeyR':activateShield();break;
            case'KeyH':if(transformationActive)deactivateTransformation();else activateTransformation();break;
            case'KeyX':triggerSlowMotion(0.3,3);break;
            case'KeyU':toggleUpgradePanel();break;
            case'Tab':triggerShowcase(2);e.preventDefault();break;
            case'KeyC':cycleWeaponSkin();break;
        }
    });
    document.addEventListener('keyup',e=>{
        switch(e.code){
            case'KeyW':moveF=false;break;case'KeyS':moveB=false;break;
            case'KeyA':moveL=false;break;case'KeyD':moveR=false;break;
            case'ShiftLeft':case'ShiftRight':isSprinting=false;break;
        }
    });
    window.addEventListener('resize',()=>{
        camera.aspect=window.innerWidth/window.innerHeight;camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth,window.innerHeight);
    });
}

// ============================================================
//  WEAPON FIRE HANDLERS
// ============================================================
function handleWeaponFire(){
    switch(currentWeapon){
        case'energy':fireEnergyBlast();break;
        case'gun':fireGun();break;
        case'sword':swingSword();break;
    }
}

function handleWeaponAltFire(){
    switch(currentWeapon){
        case'energy':isCharging=true;break;
        case'gun':isCharging=true;break; // Charge for powerful shot
        case'sword':isCharging=true;break; // Charge for power slash
    }
}

function handleWeaponFireRelease(){
    // For beam weapon, deactivate beam on release
    if(currentWeapon==='energy'&&beamActive){deactivateBeam();}
}

function handleWeaponAltFireRelease(){
    isCharging=false;
    if(chargeLevel>0.3){
        // Enhanced release based on weapon
        if(currentWeapon==='energy'){releaseCharge();}
        else if(currentWeapon==='gun'){
            // Charged gun shot - slow-mo + powerful bullet
            triggerSlowMotion(0.3,1.5);
            const dir=new THREE.Vector3(0,0,-1);dir.applyQuaternion(camera.quaternion);
            const origin=camera.position.clone().add(dir.clone().multiplyScalar(1.5));
            createMuzzleFlash(origin,dir);
            const bigBullet=new THREE.Mesh(new THREE.SphereGeometry(0.1,8,8),
                new THREE.MeshBasicMaterial({color:'#ff4400',transparent:true,opacity:1,blending:THREE.AdditiveBlending}));
            bigBullet.position.copy(origin);
            bigBullet.userData.velocity=dir.clone().multiplyScalar(80);
            bigBullet.userData.life=3;bigBullet.userData.type='bullet';
            scene.add(bigBullet);worldObjects.push(bigBullet);
            const bl=new THREE.PointLight('#ff4400',5,20);bigBullet.add(bl);
            triggerScreenShake(0.15,0.3);
            recoilOffset=0.2;
            const mo=document.getElementById('muzzleOverlay');mo.style.opacity='0.8';
            setTimeout(()=>mo.style.opacity='0',80);
            addXP(Math.floor(chargeLevel*8));
        }
        else if(currentWeapon==='sword'){
            // Power slash with shockwave
            swingSword();
            createShockwave(camera.position);
            triggerSlowMotion(0.2,1);
            addXP(Math.floor(chargeLevel*12));
        }
        chargeLevel=0;
    }else{chargeLevel=0;}
}

function toggleInterior(){
    if(currentInterior){scene.remove(currentInterior);currentInterior=null;return;}
    const pos=camera.position;
    const ips=[
        {type:'house',pos:new THREE.Vector3(50,0,50)},
        {type:'house',pos:new THREE.Vector3(-30,0,80)},
        {type:'mall',pos:new THREE.Vector3(80,0,-40)},
        {type:'lab',pos:new THREE.Vector3(-500,0,310)},
        {type:'warehouse',pos:new THREE.Vector3(-520,0,330)},
        {type:'house',pos:new THREE.Vector3(500,0,-300)}
    ];
    let near=null,nearD=Infinity;
    ips.forEach(ip=>{const d=pos.distanceTo(ip.pos);if(d<nearD){nearD=d;near=ip;}});
    if(near&&nearD<15&&window.interiorTemplates[near.type]){
        currentInterior=window.interiorTemplates[near.type]();scene.add(currentInterior);
        camera.position.set(0,2,5);
    }
}

// ============================================================
//  VFX SYSTEM INIT
// ============================================================
function createVFXSystem(){
    // Hologram targeting reticle
    const retGeo=new THREE.RingGeometry(0.15,0.22,32);
    const retMat=new THREE.MeshBasicMaterial({color:'#aa44ff',transparent:true,opacity:0.6,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending});
    hologramReticle=new THREE.Mesh(retGeo,retMat);
    hologramReticle.position.set(0,0,-5);
    camera.add(hologramReticle);
    // Inner ring
    const ir=new THREE.Mesh(new THREE.RingGeometry(0.05,0.08,16),retMat.clone());
    ir.position.set(0,0,-5);camera.add(ir);hologramReticle.userData.innerRing=ir;
    // Cross lines
    for(let a of[0,Math.PI/2]){const ln=new THREE.Mesh(new THREE.PlaneGeometry(0.5,0.01),retMat.clone());
        ln.position.set(0,0,-5);ln.rotation.z=a;camera.add(ln);}
}

// ============================================================
//  WEAPON MODELS
// ============================================================
function createWeaponModels(){
    weaponMeshGroup=new THREE.Group();
    weaponMeshGroup.name='weaponGroup';

    // Gun model - futuristic pistol
    gunModel=new THREE.Group();gunModel.name='gun';
    const gunBody=new THREE.Mesh(new THREE.BoxGeometry(0.08,0.12,0.35),
        new THREE.MeshStandardMaterial({color:'#1a1a2e',roughness:0.3,metalness:0.8}));
    gunBody.position.set(0,0,0);gunModel.add(gunBody);
    const gunBarrel=new THREE.Mesh(new THREE.CylinderGeometry(0.025,0.03,0.25,8),
        new THREE.MeshStandardMaterial({color:'#333',roughness:0.2,metalness:0.9}));
    gunBarrel.rotation.x=Math.PI/2;gunBarrel.position.set(0,0.02,-0.25);gunModel.add(gunBarrel);
    // Gun muzzle glow point
    const muzzleGlow=new THREE.Mesh(new THREE.SphereGeometry(0.04,8,8),
        new THREE.MeshStandardMaterial({color:'#ff8800',emissive:'#ff4400',emissiveIntensity:0,transparent:true,opacity:0}));
    muzzleGlow.position.set(0,0.02,-0.38);muzzleGlow.name='muzzleGlow';gunModel.add(muzzleGlow);
    // Gun grip
    const grip=new THREE.Mesh(new THREE.BoxGeometry(0.06,0.15,0.08),
        new THREE.MeshStandardMaterial({color:'#222',roughness:0.7}));
    grip.position.set(0,-0.08,0.05);gunModel.add(grip);
    // Gun side accents
    for(let s of[-1,1]){const acc=new THREE.Mesh(new THREE.BoxGeometry(0.01,0.04,0.15),
        new THREE.MeshStandardMaterial({color:'#4444ff',emissive:'#4422ff',emissiveIntensity:1.5,roughness:0.1,metalness:0.9}));
        acc.position.set(s*0.04,0.04,-0.08);gunModel.add(acc);}
    gunModel.position.set(0.55,1.1,-0.5);gunModel.visible=false;

    // Energy weapon model - arm-mounted emitter
    energyWeaponModel=new THREE.Group();energyWeaponModel.name='energyWeapon';
    const emitter=new THREE.Mesh(new THREE.TorusGeometry(0.08,0.02,8,16),
        new THREE.MeshStandardMaterial({color:'#6644ff',emissive:'#4422ff',emissiveIntensity:2,roughness:0.1,metalness:1,transparent:true,opacity:0.8}));
    emitter.position.set(0,0,0);energyWeaponModel.add(emitter);
    // Focusing lens
    const lens=new THREE.Mesh(new THREE.SphereGeometry(0.05,8,8),
        new THREE.MeshStandardMaterial({color:'#8866ff',emissive:'#4444ff',emissiveIntensity:3,transparent:true,opacity:0.6,roughness:0,metalness:1}));
    lens.position.set(0,0,-0.05);energyWeaponModel.add(lens);
    // Electric arcs (decorative)
    for(let i=0;i<4;i++){const arc=new THREE.Mesh(new THREE.CylinderGeometry(0.005,0.005,0.1,4),
        new THREE.MeshStandardMaterial({color:'#4488ff',emissive:'#2244ff',emissiveIntensity:4,transparent:true,opacity:0.5}));
        const a=(i/4)*Math.PI*2;arc.position.set(Math.cos(a)*0.1,0,Math.sin(a)*0.1);
        arc.rotation.z=(Math.random()-0.5)*0.5;arc.rotation.x=(Math.random()-0.5)*0.5;
        energyWeaponModel.add(arc);}
    energyWeaponModel.position.set(0.55,1.15,-0.3);

    // Sword model - neon energy blade
    swordModel=new THREE.Group();swordModel.name='sword';
    // Handle
    const handle=new THREE.Mesh(new THREE.CylinderGeometry(0.02,0.025,0.25,8),
        new THREE.MeshStandardMaterial({color:'#222',roughness:0.5,metalness:0.8}));
    handle.position.y=0.12;swordModel.add(handle);
    // Blade - glowing energy
    const bladeGeo=new THREE.BoxGeometry(0.03,0.8,0.01);
    const bladeMat=new THREE.MeshStandardMaterial({color:'#aa44ff',emissive:'#6622ff',emissiveIntensity:4,transparent:true,opacity:0.9,roughness:0,metalness:1});
    const blade=new THREE.Mesh(bladeGeo,bladeMat);
    blade.position.y=0.55;swordModel.add(blade);swordModel.userData.blade=blade;swordModel.userData.bladeMat=bladeMat;
    // Blade edge glow
    const edgeGlow=new THREE.Mesh(new THREE.BoxGeometry(0.05,0.82,0.005),
        new THREE.MeshBasicMaterial({color:'#cc88ff',transparent:true,opacity:0.4,depthWrite:false,blending:THREE.AdditiveBlending}));
    edgeGlow.position.y=0.56;swordModel.add(edgeGlow);
    // Guard
    const guard=new THREE.Mesh(new THREE.BoxGeometry(0.15,0.03,0.06),
        new THREE.MeshStandardMaterial({color:'#444',metalness:0.9,roughness:0.2}));
    guard.position.y=0.25;swordModel.add(guard);
    // Blade tip light
    const tipLight=new THREE.PointLight('#aa44ff',0,8);
    tipLight.position.y=0.95;tipLight.name='swordTipLight';swordModel.add(tipLight);
    swordModel.position.set(-0.3,1.2,-0.4);swordModel.rotation.x=-0.3;swordModel.visible=false;

    weaponMeshGroup.add(gunModel);weaponMeshGroup.add(energyWeaponModel);weaponMeshGroup.add(swordModel);
    characterGroup.add(weaponMeshGroup);

    // Slash trail geometry
    slashTrailGeo=new THREE.BufferGeometry();
    const maxSlashPts=60;
    const slashPos=new Float32Array(maxSlashPts*3);
    const slashCol=new Float32Array(maxSlashPts*3);
    slashTrailGeo.setAttribute('position',new THREE.BufferAttribute(slashPos,3));
    slashTrailGeo.setAttribute('color',new THREE.BufferAttribute(slashCol,3));
    slashTrailGeo.setDrawRange(0,0);
    slashTrailMesh=new THREE.Line(slashTrailGeo,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:0.8,depthWrite:false,blending:THREE.AdditiveBlending}));
    scene.add(slashTrailMesh);
}

// ============================================================
//  WEAPON SWITCHING
// ============================================================
function switchWeapon(w){
    if(currentWeapon===w)return;
    // Hide all
    gunModel.visible=false;swordModel.visible=false;energyWeaponModel.visible=false;
    // Deactivate beam
    if(beamActive){deactivateBeam();}
    // Show selected
    currentWeapon=w;
    const names={gun:'GUN',energy:'ENERGY BLAST',sword:'ENERGY SWORD'};
    const icons={gun:'🔫',energy:'🔮',sword:'⚔️'};
    const ammo={gun:gunAmmo+'/'+gunMaxAmmo,energy:'∞',sword:'∞'};
    document.getElementById('weaponName').textContent=names[w];
    document.getElementById('weaponIcon').textContent=icons[w]; // update icon
    document.getElementById('weaponAmmo').textContent=ammo[w];
    // Update slots
    ['slot1','slot2','slot3'].forEach((s,i)=>{document.getElementById(s).classList.toggle('active',i===(['energy','gun','sword'].indexOf(w)));});
    if(w==='gun')gunModel.visible=true;
    if(w==='energy')energyWeaponModel.visible=true;
    if(w==='sword')swordModel.visible=true;
    // Flash reticle color
    const colors={gun:'#ff8800',energy:'#aa44ff',sword:'#44aaff'};
    hologramReticle.material.color.set(colors[w]);
}

// ============================================================
//  GUN FIRE
// ============================================================
function fireGun(){
    if(gunAmmo<=0){
        if(gunReloadTimer<=0){gunReloadTimer=1.5;playWeaponSound('gun','reload');}
        return;
    }
    if(blastCooldown>0)return;
    blastCooldown=0.12;
    gunAmmo--;
    lastFireTime=clock.getElapsedTime();

    const dir=new THREE.Vector3(0,0,-1);dir.applyQuaternion(camera.quaternion);
    const origin=camera.position.clone().add(dir.clone().multiplyScalar(1.5));

    // --- MUZZLE FLASH ---
    createMuzzleFlash(origin,dir);

    // --- BULLET ---
    const bullet=new THREE.Mesh(new THREE.SphereGeometry(0.04,4,4),
        new THREE.MeshBasicMaterial({color:'#ffcc44',transparent:true,opacity:0.9,blending:THREE.AdditiveBlending}));
    bullet.position.copy(origin);
    bullet.userData.velocity=dir.clone().multiplyScalar(120);
    bullet.userData.life=2;bullet.userData.type='bullet';
    scene.add(bullet);worldObjects.push(bullet);

    // Bullet trail light
    const tLight=new THREE.PointLight('#ffaa44',2,8);
    bullet.add(tLight);bullet.userData.trailLight=tLight;

    // --- TRAIL PARTICLES ---
    createBulletTrailParticles(origin,dir);

    // --- SCREEN SHAKE ---
    triggerScreenShake(0.04,0.08);

    // --- RECOIL ---
    recoilOffset=0.08;

    // --- MUZZLE OVERLAY FLASH ---
    const mo=document.getElementById('muzzleOverlay');
    mo.style.opacity='0.5';
    setTimeout(()=>mo.style.opacity='0',50);

    // Update HUD ammo
    document.getElementById('weaponAmmo').textContent=gunAmmo+'/'+gunMaxAmmo;
    playWeaponSound('gun','fire');
    addXP(1);
}

function createMuzzleFlash(pos,dir){
    // Flash mesh - cone of fire
    const flashGeo=new THREE.ConeGeometry(0.3,0.6,8,1,true);
    const flashMat=new THREE.MeshBasicMaterial({color:'#ff8800',transparent:true,opacity:0.9,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending});
    const flash=new THREE.Mesh(flashGeo,flashMat);
    flash.position.copy(pos);
    flash.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.clone().negate());
    flash.userData.life=0.06;flash.userData.type='muzzleFlash';
    scene.add(flash);worldObjects.push(flash);

    // Core flash sphere
    const core=new THREE.Mesh(new THREE.SphereGeometry(0.15,8,8),
        new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:1,depthWrite:false,blending:THREE.AdditiveBlending}));
    core.position.copy(pos);core.userData.life=0.04;core.userData.type='muzzleFlash';
    scene.add(core);worldObjects.push(core);

    // Bright flash light
    const fLight=new THREE.PointLight('#ff8844',8,15);
    fLight.position.copy(pos);fLight.userData.life=0.05;fLight.userData.type='flashLight';
    scene.add(fLight);worldObjects.push(fLight);

    // Fire sparks (small particles)
    const sparkGeo=new THREE.BufferGeometry();
    const sparkCount=15;
    const sparkPos=new Float32Array(sparkCount*3);
    const sparkVel=[];
    for(let i=0;i<sparkCount;i++){sparkPos[i*3]=pos.x;sparkPos[i*3+1]=pos.y;sparkPos[i*3+2]=pos.z;
        const sv=dir.clone().multiplyScalar(5+Math.random()*10).add(new THREE.Vector3((Math.random()-0.5)*8,(Math.random()-0.5)*8,(Math.random()-0.5)*8));
        sparkVel.push(sv);}
    sparkGeo.setAttribute('position',new THREE.BufferAttribute(sparkPos,3));
    const sparks=new THREE.Points(sparkGeo,new THREE.PointsMaterial({color:'#ff6600',size:0.15,transparent:true,opacity:0.9,depthWrite:false,blending:THREE.AdditiveBlending}));
    sparks.userData.life=0.15;sparks.userData.type='fireSparks';sparks.userData.velocities=sparkVel;
    scene.add(sparks);worldObjects.push(sparks);

    // Smoke puff
    const smokeGeo=new THREE.BufferGeometry();
    const smokeCount=8;
    const smokePos=new Float32Array(smokeCount*3);
    const smokeVel=[];
    for(let i=0;i<smokeCount;i++){smokePos[i*3]=pos.x+(Math.random()-0.5)*0.2;smokePos[i*3+1]=pos.y+(Math.random()-0.5)*0.2;smokePos[i*3+2]=pos.z+(Math.random()-0.5)*0.2;
        smokeVel.push(new THREE.Vector3((Math.random()-0.5)*2,(Math.random())*3,dir.z*2+(Math.random()-0.5)*2));}
    smokeGeo.setAttribute('position',new THREE.BufferAttribute(smokePos,3));
    const smoke=new THREE.Points(smokeGeo,new THREE.PointsMaterial({color:'#888888',size:0.4,transparent:true,opacity:0.3,depthWrite:false}));
    smoke.userData.life=0.4;smoke.userData.type='smoke';smoke.userData.velocities=smokeVel;
    scene.add(smoke);worldObjects.push(smoke);
}

function createBulletTrailParticles(origin,dir){
    // Glowing tracer line from muzzle forward
    const trailGeo=new THREE.BufferGeometry();
    const trailCount=12;
    const trailPos=new Float32Array(trailCount*3);
    for(let i=0;i<trailCount;i++){const f=i/trailCount;
        trailPos[i*3]=origin.x+dir.x*f*3+(Math.random()-0.5)*0.05;
        trailPos[i*3+1]=origin.y+dir.y*f*3+(Math.random()-0.5)*0.05;
        trailPos[i*3+2]=origin.z+dir.z*f*3+(Math.random()-0.5)*0.05;}
    trailGeo.setAttribute('position',new THREE.BufferAttribute(trailPos,3));
    const trail=new THREE.Points(trailGeo,new THREE.PointsMaterial({color:'#ffaa44',size:0.08,transparent:true,opacity:0.6,depthWrite:false,blending:THREE.AdditiveBlending}));
    trail.userData.life=0.2;trail.userData.type='bulletTrail';
    scene.add(trail);worldObjects.push(trail);
}

// ============================================================
//  ENERGY BEAM
// ============================================================
function fireEnergyBeamStart(){
    if(beamActive)return;
    beamActive=true;
    const dir=new THREE.Vector3(0,0,-1);dir.applyQuaternion(camera.quaternion);

    // Beam cylinder
    const beamGeo=new THREE.CylinderGeometry(0.03,0.03,100,8);
    beamGeo.rotateX(Math.PI/2);
    beamMesh=new THREE.Mesh(beamGeo,new THREE.MeshBasicMaterial({color:'#6644ff',transparent:true,opacity:0.7,depthWrite:false,blending:THREE.AdditiveBlending}));
    beamMesh.position.copy(camera.position).add(dir.clone().multiplyScalar(50));
    beamMesh.quaternion.copy(camera.quaternion);
    scene.add(beamMesh);

    // Beam core (brighter inner)
    const coreGeo=new THREE.CylinderGeometry(0.015,0.015,100,8);coreGeo.rotateX(Math.PI/2);
    const beamCore=new THREE.Mesh(coreGeo,new THREE.MeshBasicMaterial({color:'#aaaaff',transparent:true,opacity:0.9,depthWrite:false,blending:THREE.AdditiveBlending}));
    beamCore.position.copy(beamMesh.position);beamCore.quaternion.copy(camera.quaternion);
    beamMesh.userData.core=beamCore;scene.add(beamCore);

    // Beam glow light
    beamLight=new THREE.PointLight('#6644ff',4,30);
    beamLight.position.copy(camera.position).add(dir.clone().multiplyScalar(3));
    scene.add(beamLight);

    // Electric shock particles around weapon
    beamParticles=createElectricShockParticles();

    // Charging glow
    const cg=characterGroup.getObjectByName('muzzleGlow');
    if(cg){cg.material.emissiveIntensity=5;cg.material.opacity=0.8;}

    triggerScreenShake(0.01,0.5); // Continuous subtle shake
    addXP(3);
}

function deactivateBeam(){
    beamActive=false;
    if(beamMesh){scene.remove(beamMesh);if(beamMesh.userData.core)scene.remove(beamMesh.userData.core);beamMesh=null;}
    if(beamLight){scene.remove(beamLight);beamLight=null;}
    if(beamParticles){if(beamParticles.parent)beamParticles.parent.remove(beamParticles);beamParticles=null;}
}

function createElectricShockParticles(){
    const geo=new THREE.BufferGeometry();
    const count=40;
    const pos=new Float32Array(count*3);
    const col=new Float32Array(count*3);
    const vel=[];
    for(let i=0;i<count;i++){pos[i*3]=(Math.random()-0.5)*0.3;pos[i*3+1]=1.15+(Math.random()-0.5)*0.2;pos[i*3+2]=-0.3+(Math.random()-0.5)*0.3;
        col[i*3]=0.3+Math.random()*0.3;col[i*3+1]=0.4+Math.random()*0.3;col[i*3+2]=0.8+Math.random()*0.2;
        vel.push(new THREE.Vector3((Math.random()-0.5)*2,(Math.random()-0.5)*2,(Math.random()-0.5)*2));}
    geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
    geo.setAttribute('color',new THREE.BufferAttribute(col,3));
    const pts=new THREE.Points(geo,new THREE.PointsMaterial({size:0.06,vertexColors:true,transparent:true,opacity:0.8,depthWrite:false,blending:THREE.AdditiveBlending}));
    pts.userData.velocities=vel;pts.userData.life=999;pts.userData.type='electricShock';
    characterGroup.add(pts);
    return pts;
}

// ============================================================
//  SWORD / BLADE
// ============================================================
function swingSword(){
    if(swordSwinging)return;
    swordSwinging=true;swordSwingTime=0;
    slashPoints=[];

    // Sword tip light on
    const tip=swordModel.getObjectByName('swordTipLight');
    if(tip)tip.intensity=3;

    // Slash overlay flash
    const so=document.getElementById('slashOverlay');
    so.style.background='linear-gradient(90deg, transparent 30%, rgba(100,50,255,0.2) 50%, transparent 70%)';
    so.style.opacity='0.6';
    setTimeout(()=>so.style.opacity='0',150);

    triggerScreenShake(0.02,0.1);
    playWeaponSound('sword','fire');
    addXP(3);
}

function updateSwordSwing(dt,t){
    if(!swordSwinging)return;
    swordSwingTime+=dt;
    if(swordSwingTime>0.4){swordSwinging=false;
        const tip=swordModel.getObjectByName('swordTipLight');
        if(tip)tip.intensity=0;
        slashTrailGeo.setDrawRange(0,0);
        return;
    }

    // Animate sword swing arc
    const swingAngle=Math.sin(swordSwingTime/0.4*Math.PI)*1.2;
    swordModel.rotation.z=swingAngle;
    swordModel.rotation.x=-0.3+Math.sin(swordSwingTime*8)*0.1;

    // Blade glow intensity pulse
    const bm=swordModel.userData.bladeMat;
    if(bm){bm.emissiveIntensity=4+Math.sin(swordSwingTime*20)*2;bm.opacity=0.9+Math.sin(swordSwingTime*15)*0.1;}

    // Record slash trail points
    // Get world position of sword tip
    const tipPos=new THREE.Vector3(0,0.95,0);
    swordModel.updateMatrixWorld(true);
    tipPos.applyMatrix4(swordModel.matrixWorld);
    slashPoints.push({pos:tipPos.clone(),time:swordSwingTime});

    // Update trail geometry
    const maxPts=60;
    const posArr=slashTrailGeo.attributes.position.array;
    const colArr=slashTrailGeo.attributes.color.array;
    const count=Math.min(slashPoints.length,maxPts);
    for(let i=0;i<count;i++){const sp=slashPoints[i];const age=swordSwingTime-sp.time;
        posArr[i*3]=sp.pos.x;posArr[i*3+1]=sp.pos.y;posArr[i*3+2]=sp.pos.z;
        const fade=Math.max(0,1-age*3);
        colArr[i*3]=0.4*fade;colArr[i*3+1]=0.2*fade;colArr[i*3+2]=1.0*fade;
    }
    slashTrailGeo.attributes.position.needsUpdate=true;
    slashTrailGeo.attributes.color.needsUpdate=true;
    slashTrailGeo.setDrawRange(0,count);

    // Sparks during swing
    if(Math.random()>0.7){createSwordSparks(tipPos);}
}

function createSwordSparks(pos){
    const geo=new THREE.BufferGeometry();
    const cnt=6;const ps=new Float32Array(cnt*3);const vl=[];
    for(let i=0;i<cnt;i++){ps[i*3]=pos.x;ps[i*3+1]=pos.y;ps[i*3+2]=pos.z;
        vl.push(new THREE.Vector3((Math.random()-0.5)*8,Math.random()*5,(Math.random()-0.5)*8));}
    geo.setAttribute('position',new THREE.BufferAttribute(ps,3));
    const sp=new THREE.Points(geo,new THREE.PointsMaterial({color:'#cc88ff',size:0.1,transparent:true,opacity:0.9,depthWrite:false,blending:THREE.AdditiveBlending}));
    sp.userData.life=0.2;sp.userData.type='sparks';sp.userData.velocities=vl;
    scene.add(sp);worldObjects.push(sp);
}

// ============================================================
//  IMPACT EFFECTS
// ============================================================
function createImpactSparks(pos,normal){
    // Directional sparks bouncing off surface
    const geo=new THREE.BufferGeometry();
    const cnt=25;const ps=new Float32Array(cnt*3);const vl=[];
    for(let i=0;i<cnt;i++){ps[i*3]=pos.x;ps[i*3+1]=pos.y;ps[i*3+2]=pos.z;
        const bounceDir=normal?normal.clone():new THREE.Vector3(0,1,0);
        const spread=new THREE.Vector3((Math.random()-0.5)*10,Math.random()*8,(Math.random()-0.5)*10);
        vl.push(bounceDir.multiplyScalar(3+Math.random()*5).add(spread));}
    geo.setAttribute('position',new THREE.BufferAttribute(ps,3));
    const sp=new THREE.Points(geo,new THREE.PointsMaterial({color:'#ffaa44',size:0.12,transparent:true,opacity:1,depthWrite:false,blending:THREE.AdditiveBlending}));
    sp.userData.life=0.3;sp.userData.type='impactSparks';sp.userData.velocities=vl;
    scene.add(sp);worldObjects.push(sp);

    // Impact flash
    const flash=new THREE.PointLight('#ff8844',5,10);
    flash.position.copy(pos);flash.userData.life=0.1;flash.userData.type='flashLight';
    scene.add(flash);worldObjects.push(flash);

    // Small crater mark
    const mark=new THREE.Mesh(new THREE.CircleGeometry(0.3,8),
        new THREE.MeshBasicMaterial({color:'#333',transparent:true,opacity:0.5,depthWrite:false}));
    mark.position.copy(pos);if(normal)mark.lookAt(pos.clone().add(normal));
    mark.userData.life=5;mark.userData.type='decal';
    scene.add(mark);worldObjects.push(mark);
}

function createEnergyImpact(pos){
    // Energy explosion - expanding sphere with particles
    const burst=new THREE.Mesh(new THREE.SphereGeometry(0.5,16,16),
        new THREE.MeshBasicMaterial({color:'#8866ff',transparent:true,opacity:0.8,depthWrite:false,blending:THREE.AdditiveBlending}));
    burst.position.copy(pos);
    burst.userData.life=0.3;burst.userData.type='energyImpact';burst.userData.expandSpeed=5;
    scene.add(burst);worldObjects.push(burst);

    // Flash
    const fl=new THREE.PointLight('#aa44ff',8,20);
    fl.position.copy(pos);fl.userData.life=0.15;fl.userData.type='flashLight';
    scene.add(fl);worldObjects.push(fl);

    // Energy particles
    const geo=new THREE.BufferGeometry();
    const cnt=20;const ps=new Float32Array(cnt*3);const vl=[];
    for(let i=0;i<cnt;i++){ps[i*3]=pos.x;ps[i*3+1]=pos.y;ps[i*3+2]=pos.z;
        vl.push(new THREE.Vector3((Math.random()-0.5)*8,Math.random()*6,(Math.random()-0.5)*8));}
    geo.setAttribute('position',new THREE.BufferAttribute(ps,3));
    const ep=new THREE.Points(geo,new THREE.PointsMaterial({color:'#aa44ff',size:0.15,transparent:true,opacity:0.8,depthWrite:false,blending:THREE.AdditiveBlending}));
    ep.userData.life=0.4;ep.userData.type='energyParticles';ep.userData.velocities=vl;
    scene.add(ep);worldObjects.push(ep);
}

// ============================================================
//  SHOCKWAVE
// ============================================================
function createShockwave(pos){
    // Expanding ring on ground
    const ringGeo=new THREE.RingGeometry(0.5,1,32);
    const ringMat=new THREE.MeshBasicMaterial({color:'#aa44ff',transparent:true,opacity:0.6,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending});
    const ring=new THREE.Mesh(ringGeo,ringMat);
    ring.position.copy(pos);ring.position.y=getTerrainHeight(pos.x,pos.z)+0.1;
    ring.rotation.x=-Math.PI/2;
    ring.userData.life=1;ring.userData.type='shockwave';ring.userData.expandSpeed=15;
    scene.add(ring);worldObjects.push(ring);

    // Dust particles kicked up
    createDustEffect(pos,20);

    triggerScreenShake(0.08,0.3);
}

// ============================================================
//  XP SHIELD
// ============================================================
function activateShield(){
    if(shieldActive)return;
    shieldActive=true;shieldTimer=5;

    // Transparent glowing dome
    const shieldGeo=new THREE.SphereGeometry(3,32,16,0,Math.PI*2,0,Math.PI/2);
    const shieldMat=new THREE.MeshBasicMaterial({color:'#6644ff',transparent:true,opacity:0.15,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending});
    shieldMesh=new THREE.Mesh(shieldGeo,shieldMat);
    shieldMesh.position.copy(camera.position);shieldMesh.position.y-=1;
    scene.add(shieldMesh);

    // Shield ring at base
    const ringGeo=new THREE.TorusGeometry(3,0.05,8,64);
    const ringMat=new THREE.MeshBasicMaterial({color:'#aa44ff',transparent:true,opacity:0.6,depthWrite:false,blending:THREE.AdditiveBlending});
    const ring=new THREE.Mesh(ringGeo,ringMat);
    ring.rotation.x=-Math.PI/2;ring.position.copy(camera.position);ring.position.y-=1;
    shieldMesh.userData.ring=ring;scene.add(ring);

    // Shield glow light
    const sl=new THREE.PointLight('#6644ff',2,8);
    sl.position.copy(camera.position);sl.position.y+=1;
    shieldMesh.userData.light=sl;scene.add(sl);

    // Energy symbols floating on shield
    const symGeo=new THREE.BufferGeometry();
    const symCnt=12;const symPs=new Float32Array(symCnt*3);
    for(let i=0;i<symCnt;i++){const a=(i/symCnt)*Math.PI*2;
        symPs[i*3]=Math.cos(a)*3;symPs[i*3+1]=Math.random()*2;symPs[i*3+2]=Math.sin(a)*3;}
    symGeo.setAttribute('position',new THREE.BufferAttribute(symPs,3));
    const syms=new THREE.Points(symGeo,new THREE.PointsMaterial({color:'#aa66ff',size:0.2,transparent:true,opacity:0.5,depthWrite:false,blending:THREE.AdditiveBlending}));
    syms.position.copy(camera.position);syms.position.y-=1;
    shieldMesh.userData.symbols=syms;scene.add(syms);

    addXP(5);
}

function deactivateShield(){
    shieldActive=false;
    if(shieldMesh){if(shieldMesh.userData.ring)scene.remove(shieldMesh.userData.ring);
        if(shieldMesh.userData.light)scene.remove(shieldMesh.userData.light);
        if(shieldMesh.userData.symbols)scene.remove(shieldMesh.userData.symbols);
        scene.remove(shieldMesh);shieldMesh=null;}
}

// ============================================================
//  TRANSFORMATION MODE
// ============================================================
function activateTransformation(){
    if(transformationActive)return;
    transformationActive=true;transformationTimer=8;
    powerMode=true;

    // Screen flash
    const ev=document.getElementById('energyVignette');
    ev.style.background='radial-gradient(ellipse at center, transparent 20%, rgba(100,50,255,0.4) 100%)';
    ev.style.opacity='1';
    setTimeout(()=>ev.style.opacity='0.3',300);

    triggerScreenShake(0.1,0.5);
    triggerSlowMotion(0.3,2); // Brief slow-mo on activation

    // Intensify suit glow lines
    suitGlowLines.forEach(l=>{if(l.material){l.material.emissiveIntensity=8;l.material.emissive.set('#cc88ff');}});

    // Intensify energy ball
    if(energyBallMat){energyBallMat.emissiveIntensity=8;energyBallMat.color.set('#cc88ff');}

    // Intensify eye glow
    characterGroup.traverse(c=>{if(c.material&&c.material.emissive&&c.material.color&&c.material.color.getHex()===0xffffff){
        c.material.emissiveIntensity=3;c.material.emissive.set('#aa44ff');}});

    // Body aura expansion
    if(xpParticles){xpParticles.material.opacity=0.8;xpParticles.material.size=0.15;}

    // Power mode indicator
    document.getElementById('powerMode').classList.add('active');

    addXP(20);
}

function deactivateTransformation(){
    transformationActive=false;powerMode=false;

    // Reset suit glow
    suitGlowLines.forEach(l=>{if(l.material){l.material.emissiveIntensity=2;l.material.emissive.set('#6644ff');}});

    // Reset energy ball
    if(energyBallMat){energyBallMat.emissiveIntensity=3;energyBallMat.color.set('#4444ff');}

    // Reset particles
    if(xpParticles){xpParticles.material.opacity=0.15;xpParticles.material.size=0.08;}

    document.getElementById('powerMode').classList.remove('active');
}

// ============================================================
//  ENVIRONMENT REACTIONS
// ============================================================
function createDustEffect(pos,count=30){
    const geo=new THREE.BufferGeometry();
    const ps=new Float32Array(count*3);const vl=[];
    for(let i=0;i<count;i++){ps[i*3]=pos.x+(Math.random()-0.5)*2;ps[i*3+1]=pos.y+Math.random()*0.5;ps[i*3+2]=pos.z+(Math.random()-0.5)*2;
        vl.push(new THREE.Vector3((Math.random()-0.5)*4,Math.random()*3,(Math.random()-0.5)*4));}
    geo.setAttribute('position',new THREE.BufferAttribute(ps,3));
    const dust=new THREE.Points(geo,new THREE.PointsMaterial({color:'#8b7355',size:0.3,transparent:true,opacity:0.4,depthWrite:false}));
    dust.userData.life=2;dust.userData.type='dust';dust.userData.velocities=vl;
    scene.add(dust);worldObjects.push(dust);dustSystems.push(dust);
}

function createFireEffect(pos){
    // Fire particles rising
    const geo=new THREE.BufferGeometry();
    const cnt=30;const ps=new Float32Array(cnt*3);const vl=[];
    for(let i=0;i<cnt;i++){ps[i*3]=pos.x+(Math.random()-0.5)*1;ps[i*3+1]=pos.y;ps[i*3+2]=pos.z+(Math.random()-0.5)*1;
        vl.push(new THREE.Vector3((Math.random()-0.5)*1,2+Math.random()*3,(Math.random()-0.5)*1));}
    geo.setAttribute('position',new THREE.BufferAttribute(ps,3));
    const fire=new THREE.Points(geo,new THREE.PointsMaterial({color:'#ff4400',size:0.25,transparent:true,opacity:0.7,depthWrite:false,blending:THREE.AdditiveBlending}));
    fire.userData.life=3;fire.userData.type='fire';fire.userData.velocities=vl;
    scene.add(fire);worldObjects.push(fire);fireSystems.push(fire);

    // Fire light
    const fl=new THREE.PointLight('#ff4400',3,15);
    fl.position.copy(pos);fl.position.y+=1;fl.userData.life=3;fl.userData.type='flashLight';
    scene.add(fl);worldObjects.push(fl);

    // Smoke above fire
    const smokeGeo=new THREE.BufferGeometry();
    const sc=15;const sp=new Float32Array(sc*3);const sv=[];
    for(let i=0;i<sc;i++){sp[i*3]=pos.x+(Math.random()-0.5)*2;sp[i*3+1]=pos.y+2+Math.random()*3;sp[i*3+2]=pos.z+(Math.random()-0.5)*2;
        sv.push(new THREE.Vector3((Math.random()-0.5)*0.5,1+Math.random()*2,(Math.random()-0.5)*0.5));}
    smokeGeo.setAttribute('position',new THREE.BufferAttribute(sp,3));
    const smoke=new THREE.Points(smokeGeo,new THREE.PointsMaterial({color:'#444444',size:0.6,transparent:true,opacity:0.2,depthWrite:false}));
    smoke.userData.life=4;smoke.userData.type='smoke';smoke.userData.velocities=sv;
    scene.add(smoke);worldObjects.push(smoke);
}

function createGlassBreak(pos){
    // Glass shards falling
    const cnt=12;
    for(let i=0;i<cnt;i++){const shard=new THREE.Mesh(new THREE.PlaneGeometry(0.2+Math.random()*0.3,0.2+Math.random()*0.3),
        new THREE.MeshStandardMaterial({color:'#88aacc',emissive:'#aaddff',emissiveIntensity:0.5,transparent:true,opacity:0.7,side:THREE.DoubleSide,metalness:0.9,roughness:0.1}));
        shard.position.copy(pos);shard.position.add(new THREE.Vector3((Math.random()-0.5)*2,Math.random()*1,(Math.random()-0.5)*2));
        shard.rotation.set(Math.random()*Math.PI,Math.random()*Math.PI,Math.random()*Math.PI);
        shard.userData.velocity=new THREE.Vector3((Math.random()-0.5)*5,Math.random()*3,(Math.random()-0.5)*5);
        shard.userData.rotSpeed=new THREE.Vector3((Math.random()-0.5)*8,(Math.random()-0.5)*8,(Math.random()-0.5)*8);
        shard.userData.life=2;shard.userData.type='glassShard';
        scene.add(shard);worldObjects.push(shard);glassShards.push(shard);}

    // Sparkle flash
    const fl=new THREE.PointLight('#aaddff',4,10);
    fl.position.copy(pos);fl.userData.life=0.2;fl.userData.type='flashLight';
    scene.add(fl);worldObjects.push(fl);
}

function createWaterSplash(pos){
    // Upward water particles
    const geo=new THREE.BufferGeometry();
    const cnt=25;const ps=new Float32Array(cnt*3);const vl=[];
    for(let i=0;i<cnt;i++){ps[i*3]=pos.x+(Math.random()-0.5)*1;ps[i*3+1]=pos.y;ps[i*3+2]=pos.z+(Math.random()-0.5)*1;
        vl.push(new THREE.Vector3((Math.random()-0.5)*3,3+Math.random()*5,(Math.random()-0.5)*3));}
    geo.setAttribute('position',new THREE.BufferAttribute(ps,3));
    const splash=new THREE.Points(geo,new THREE.PointsMaterial({color:'#4488aa',size:0.15,transparent:true,opacity:0.6,depthWrite:false,blending:THREE.AdditiveBlending}));
    splash.userData.life=0.8;splash.userData.type='waterSplash';splash.userData.velocities=vl;
    scene.add(splash);worldObjects.push(splash);waterSplashes.push(splash);

    // Mist
    const mGeo=new THREE.BufferGeometry();
    const mc=10;const mp=new Float32Array(mc*3);const mv=[];
    for(let i=0;i<mc;i++){mp[i*3]=pos.x+(Math.random()-0.5)*3;mp[i*3+1]=pos.y+0.5;mp[i*3+2]=pos.z+(Math.random()-0.5)*3;
        mv.push(new THREE.Vector3((Math.random()-0.5)*1,Math.random()*1,(Math.random()-0.5)*1));}
    mGeo.setAttribute('position',new THREE.BufferAttribute(mp,3));
    const mist=new THREE.Points(mGeo,new THREE.PointsMaterial({color:'#88bbcc',size:0.5,transparent:true,opacity:0.2,depthWrite:false}));
    mist.userData.life=1.5;mist.userData.type='mist';mist.userData.velocities=mv;
    scene.add(mist);worldObjects.push(mist);
}

// ============================================================
//  SCREEN SHAKE & SLOW MOTION
// ============================================================
function triggerScreenShake(intensity,duration){
    screenShake.intensity=Math.max(screenShake.intensity,intensity);
    screenShake.duration=Math.max(screenShake.duration,duration);
}

function triggerSlowMotion(factor,duration){
    if(slowMotion.cooldown>0)return;
    slowMotion.active=true;slowMotion.factor=factor;slowMotion.duration=duration;
    slowMotion.cooldown=duration+3;
    document.getElementById('slowMoOverlay').style.opacity='0.8';
}

function updateScreenShake(dt){
    if(screenShake.duration>0){screenShake.duration-=dt;
        const decay=screenShake.duration>0?1:0;
        screenShake.offsetX=(Math.random()-0.5)*screenShake.intensity*decay;
        screenShake.offsetY=(Math.random()-0.5)*screenShake.intensity*decay;
        screenShake.intensity*=0.9; // Decay shake
    }else{screenShake.offsetX=0;screenShake.offsetY=0;}
}

function updateSlowMotion(dt){
    if(slowMotion.active){slowMotion.duration-=dt;
        if(slowMotion.duration<=0){slowMotion.active=false;slowMotion.factor=1;
            document.getElementById('slowMoOverlay').style.opacity='0';}
    }
    if(slowMotion.cooldown>0)slowMotion.cooldown-=dt;
}

// ============================================================
//  VFX UPDATE
// ============================================================
function updateVFX(dt,t){
    // Update weapon-specific effects
    updateWeaponVisuals(dt,t);
    updateSwordSwing(dt,t);
    updateBeam(dt,t);
    updateShield(dt,t);
    updateTransformation(dt,t);
    updateGunReload(dt);
    updateRecoil(dt);
    updateReticle(t);

    // Update screen shake
    updateScreenShake(dt);
    updateSlowMotion(dt);
}

function updateWeaponVisuals(dt,t){
    // Gun muzzle glow decay
    if(muzzleFlashTimer>0){muzzleFlashTimer-=dt;
        const mg=gunModel.getObjectByName('muzzleGlow');
        if(mg){mg.material.emissiveIntensity=muzzleFlashTimer*30;mg.material.opacity=muzzleFlashTimer*2;}
    }

    // Energy weapon emitter rotation
    if(currentWeapon==='energy'&&energyWeaponModel.visible){
        energyWeaponModel.children[0].rotation.z=t*3; // Spin ring
        energyWeaponModel.children[1].material.emissiveIntensity=3+Math.sin(t*8)*2;
    }

    // Sword idle glow
    if(currentWeapon==='sword'&&swordModel.visible&&!swordSwinging){
        const bm=swordModel.userData.bladeMat;
        if(bm){bm.emissiveIntensity=4+Math.sin(t*4)*1;}
        swordModel.rotation.z=Math.sin(t*2)*0.05; // Idle sway
    }
}

function updateBeam(dt,t){
    if(!beamActive||!beamMesh)return;
    const dir=new THREE.Vector3(0,0,-1);dir.applyQuaternion(camera.quaternion);
    beamMesh.position.copy(camera.position).add(dir.clone().multiplyScalar(50));
    beamMesh.quaternion.copy(camera.quaternion);
    if(beamMesh.userData.core){beamMesh.userData.core.position.copy(beamMesh.position);beamMesh.userData.core.quaternion.copy(beamMesh.quaternion);}
    if(beamLight){beamLight.position.copy(camera.position).add(dir.clone().multiplyScalar(3));
        beamLight.intensity=4+Math.sin(t*10)*2;}
    // Electric shock particles
    if(beamParticles&&beamParticles.userData.velocities){
        const ps=beamParticles.geometry.attributes.position.array;
        const vl=beamParticles.userData.velocities;
        for(let i=0;i<vl.length;i++){ps[i*3]+=vl[i].x*dt*0.5*(Math.random()-0.5)*2;
            ps[i*3+1]+=vl[i].y*dt*0.5*(Math.random()-0.5)*2;
            ps[i*3+2]+=vl[i].z*dt*0.5*(Math.random()-0.5)*2; // jitter
            // Pull back toward emitter
            const cx=0.55,cy=1.15,cz=-0.3;
            ps[i*3]+=(cx-ps[i*3])*0.1;ps[i*3+1]+=(cy-ps[i*3+1])*0.1;ps[i*3+2]+=(cz-ps[i*3+2])*0.1;}
        beamParticles.geometry.attributes.position.needsUpdate=true;
    }
    // Continuous XP
    addXP(1);
}

function updateShield(dt,t){
    if(!shieldActive||!shieldMesh)return;
    shieldTimer-=dt;
    if(shieldTimer<=0){deactivateShield();return;}
    shieldMesh.position.copy(camera.position);shieldMesh.position.y-=1;
    if(shieldMesh.userData.ring){shieldMesh.userData.ring.position.copy(camera.position);shieldMesh.userData.ring.position.y-=1;
        shieldMesh.userData.ring.rotation.z=t*2;}
    if(shieldMesh.userData.light){shieldMesh.userData.light.position.copy(camera.position);shieldMesh.userData.light.position.y+=1;
        shieldMesh.userData.light.intensity=2+Math.sin(t*5)*1;}
    if(shieldMesh.userData.symbols){shieldMesh.userData.symbols.position.copy(camera.position);shieldMesh.userData.symbols.position.y-=1;
        // Rotate symbols
        const sp=shieldMesh.userData.symbols.geometry.attributes.position.array;
        for(let i=0;i<sp.length;i+=3){const a=Math.atan2(sp[i+2],sp[i])*0.05;
            const r=Math.sqrt(sp[i]*sp[i]+sp[i+2]*sp[i+2]);
            sp[i]=Math.cos(a)*r;sp[i+2]=Math.sin(a)*r;}
        shieldMesh.userData.symbols.geometry.attributes.position.needsUpdate=true;
    }
    shieldMesh.material.opacity=0.15+Math.sin(t*4)*0.05;
}

function updateTransformation(dt,t){
    if(!transformationActive)return;
    transformationTimer-=dt;
    if(transformationTimer<=0){deactivateTransformation();return;}

    // Pulsing aura
    if(xpParticles){xpParticles.material.opacity=0.6+Math.sin(t*6)*0.2;
        xpParticles.material.size=0.12+Math.sin(t*4)*0.03;}

    // Enhanced suit glow pulsing
    suitGlowLines.forEach((l,i)=>{if(l.material){l.material.emissiveIntensity=8+Math.sin(t*5+i)*3;}});

    // Discharge particles
    if(Math.random()>0.9){
        const dp=new THREE.Mesh(new THREE.SphereGeometry(0.05,4,4),
            new THREE.MeshBasicMaterial({color:'#cc88ff',transparent:true,opacity:0.8,depthWrite:false,blending:THREE.AdditiveBlending}));
        const rp=characterGroup.getObjectByName('energyBallLight');
        if(rp){dp.position.copy(rp.position);}
        else{dp.position.set(0.55,1,0);}
        dp.position.add(new THREE.Vector3((Math.random()-0.5)*1,(Math.random()-0.5)*1,(Math.random()-0.5)*1));
        dp.userData.velocity=new THREE.Vector3((Math.random()-0.5)*3,(Math.random())*3,(Math.random()-0.5)*3);
        dp.userData.life=0.5;dp.userData.type='discharge';
        characterGroup.add(dp);worldObjects.push(dp);
    }
}

function updateGunReload(dt){
    if(gunReloadTimer>0){gunReloadTimer-=dt;
        if(gunReloadTimer<=0){gunAmmo=gunMaxAmmo;
            document.getElementById('weaponAmmo').textContent=gunAmmo+'/'+gunMaxAmmo;}
    }
}

function updateRecoil(dt){
    if(recoilOffset>0){recoilOffset-=dt*0.5;
        if(recoilOffset<0)recoilOffset=0;
        if(gunModel.visible){gunModel.position.z=-0.5+recoilOffset;gunModel.rotation.x=-recoilOffset*2;}
    }
}

function updateReticle(t){
    if(hologramReticle){
        hologramReticle.rotation.z=t*0.5;
        hologramReticle.material.opacity=0.5+Math.sin(t*3)*0.2;
        if(hologramReticle.userData.innerRing){hologramReticle.userData.innerRing.rotation.z=-t*1;
            hologramReticle.userData.innerRing.material.opacity=0.4+Math.sin(t*4)*0.2;}
    }
}

// ============================================================
//  ENHANCED PROJECTILE UPDATE
// ============================================================
function updateEnhancedProjectiles(dt){
    for(let i=worldObjects.length-1;i>=0;i--){
        const o=worldObjects[i];
        o.userData.life-=dt;
        if(o.userData.life<=0){
            // Special cleanup
            if(o.userData.type==='flashLight'){/* light auto-removes */}
            if(o.parent)o.parent.remove(o);worldObjects.splice(i,1);continue;
        }

        // Bullets
        if(o.userData.type==='bullet'){o.position.add(o.userData.velocity.clone().multiplyScalar(dt));
            if(o.material)o.material.opacity=Math.max(0,o.userData.life/2);
            // Raycast for impact
            const ray=new THREE.Raycaster(o.position,o.userData.velocity.clone().normalize(),0,2);
            const hits=ray.intersectObjects(scene.children,true);
            if(hits.length>0){
                const hitPos=hits[0].point;const hitNormal=hits[0].face?hits[0].face.normal:new THREE.Vector3(0,1,0);
                createImpactSparks(hitPos,hitNormal);
                createDustEffect(hitPos,10);
                o.userData.life=0; // Destroy bullet on impact
            }
        }

        // Muzzle flash fade
        if(o.userData.type==='muzzleFlash'){o.material.opacity=o.userData.life*15;o.scale.multiplyScalar(1+dt*5);}

        // Burst
        if(o.userData.type==='burst'){o.scale.multiplyScalar(0.95);if(o.material)o.material.opacity*=0.95;}

        // XP pulse
        if(o.userData.type==='xpPulse'){const progress=1-o.userData.life/1.5;
            o.scale.setScalar(1+progress*10);if(o.material)o.material.opacity=0.6*(1-progress);}

        // Blast
        if(o.userData.type==='blast'){o.position.add(o.userData.velocity.clone().multiplyScalar(dt));
            if(o.material)o.material.opacity=Math.max(0,o.userData.life/3);
            // Impact check
            const rp=new THREE.Raycaster(o.position,o.userData.velocity.clone().normalize(),0,2);
            const rh=rp.intersectObjects(scene.children,true);
            if(rh.length>0){createEnergyImpact(rh[0].point);o.userData.life=0;}
        }

        // Impact sparks
        if(o.userData.type==='impactSparks'&&o.userData.velocities){
            const ps=o.geometry.attributes.position.array;
            const vl=o.userData.velocities;
            for(let j=0;j<vl.length;j++){ps[j*3]+=vl[j].x*dt;ps[j*3+1]+=vl[j].y*dt;ps[j*3+2]+=vl[j].z*dt;
                vl[j].y-=15*dt; // gravity on sparks
                vl[j].multiplyScalar(0.98); // drag
            }
            o.geometry.attributes.position.needsUpdate=true;
            o.material.opacity=Math.max(0,o.userData.life*3);
        }

        // Fire sparks (muzzle)
        if(o.userData.type==='fireSparks'&&o.userData.velocities){
            const ps=o.geometry.attributes.position.array;
            const vl=o.userData.velocities;
            for(let j=0;j<vl.length;j++){ps[j*3]+=vl[j].x*dt;ps[j*3+1]+=vl[j].y*dt;ps[j*3+2]+=vl[j].z*dt;
                vl[j].multiplyScalar(0.95);}
            o.geometry.attributes.position.needsUpdate=true;
            o.material.opacity=Math.max(0,o.userData.life*6);
        }

        // Smoke
        if(o.userData.type==='smoke'&&o.userData.velocities){
            const ps=o.geometry.attributes.position.array;
            const vl=o.userData.velocities;
            for(let j=0;j<vl.length;j++){ps[j*3]+=vl[j].x*dt;ps[j*3+1]+=vl[j].y*dt;ps[j*3+2]+=vl[j].z*dt;
                vl[j].multiplyScalar(0.97);}
            o.geometry.attributes.position.needsUpdate=true;
            o.material.opacity=Math.max(0,o.userData.life*0.75);o.material.size+=dt*0.3; // Expand
        }

        // Bullet trail fade
        if(o.userData.type==='bulletTrail'){o.material.opacity=Math.max(0,o.userData.life*3);}

        // Energy impact
        if(o.userData.type==='energyImpact'){o.scale.addScalar(dt*o.userData.expandSpeed);
            o.material.opacity=Math.max(0,o.userData.life*2.5);}

        // Energy particles
        if(o.userData.type==='energyParticles'&&o.userData.velocities){
            const ps=o.geometry.attributes.position.array;
            const vl=o.userData.velocities;
            for(let j=0;j<vl.length;j++){ps[j*3]+=vl[j].x*dt;ps[j*3+1]+=vl[j].y*dt;ps[j*3+2]+=vl[j].z*dt;
                vl[j].y-=10*dt;}
            o.geometry.attributes.position.needsUpdate=true;
            o.material.opacity=Math.max(0,o.userData.life*2);
        }

        // Shockwave
        if(o.userData.type==='shockwave'){const expand=dt*o.userData.expandSpeed;
            const s=o.scale.x+expand;o.scale.set(s,s,1);
            o.material.opacity=Math.max(0,o.userData.life*0.6);}

        // Dust
        if(o.userData.type==='dust'&&o.userData.velocities){
            const ps=o.geometry.attributes.position.array;
            const vl=o.userData.velocities;
            for(let j=0;j<vl.length;j++){ps[j*3]+=vl[j].x*dt;ps[j*3+1]+=vl[j].y*dt;ps[j*3+2]+=vl[j].z*dt;
                vl[j].y-=5*dt;vl[j].multiplyScalar(0.97);}
            o.geometry.attributes.position.needsUpdate=true;
            o.material.opacity=Math.max(0,o.userData.life*0.2);o.material.size+=dt*0.1;
        }

        // Fire
        if(o.userData.type==='fire'&&o.userData.velocities){
            const ps=o.geometry.attributes.position.array;
            const vl=o.userData.velocities;
            for(let j=0;j<vl.length;j++){ps[j*3]+=vl[j].x*dt;ps[j*3+1]+=vl[j].y*dt;ps[j*3+2]+=vl[j].z*dt;
                vl[j].multiplyScalar(0.96);}
            o.geometry.attributes.position.needsUpdate=true;
            o.material.opacity=Math.max(0,o.userData.life*0.23);o.material.size+=dt*0.05;
        }

        // Glass shard
        if(o.userData.type==='glassShard'){if(o.userData.velocity){o.position.add(o.userData.velocity.clone().multiplyScalar(dt));
                o.userData.velocity.y-=15*dt;}
            if(o.userData.rotSpeed){o.rotation.x+=o.userData.rotSpeed.x*dt;o.rotation.y+=o.userData.rotSpeed.y*dt;o.rotation.z+=o.userData.rotSpeed.z*dt;}
            o.material.opacity=Math.max(0,o.userData.life*0.35);
        }

        // Water splash
        if(o.userData.type==='waterSplash'&&o.userData.velocities){
            const ps=o.geometry.attributes.position.array;
            const vl=o.userData.velocities;
            for(let j=0;j<vl.length;j++){ps[j*3]+=vl[j].x*dt;ps[j*3+1]+=vl[j].y*dt;ps[j*3+2]+=vl[j].z*dt;
                vl[j].y-=12*dt;}
            o.geometry.attributes.position.needsUpdate=true;
            o.material.opacity=Math.max(0,o.userData.life*0.75);
        }

        // Mist
        if(o.userData.type==='mist'&&o.userData.velocities){
            const ps=o.geometry.attributes.position.array;
            const vl=o.userData.velocities;
            for(let j=0;j<vl.length;j++){ps[j*3]+=vl[j].x*dt;ps[j*3+1]+=vl[j].y*dt;ps[j*3+2]+=vl[j].z*dt;}
            o.geometry.attributes.position.needsUpdate=true;
            o.material.opacity=Math.max(0,o.userData.life*0.13);o.material.size+=dt*0.2;
        }

        // Discharge particles
        if(o.userData.type==='discharge'){if(o.userData.velocity)o.position.add(o.userData.velocity.clone().multiplyScalar(dt));
            o.material.opacity=Math.max(0,o.userData.life*1.6);o.scale.multiplyScalar(0.95);}

        // Sparks (sword)
        if(o.userData.type==='sparks'&&o.userData.velocities){
            const ps=o.geometry.attributes.position.array;
            const vl=o.userData.velocities;
            for(let j=0;j<vl.length;j++){ps[j*3]+=vl[j].x*dt;ps[j*3+1]+=vl[j].y*dt;ps[j*3+2]+=vl[j].z*dt;
                vl[j].y-=10*dt;}
            o.geometry.attributes.position.needsUpdate=true;
            o.material.opacity=Math.max(0,o.userData.life*4);
        }

        // Flash light decay
        if(o.userData.type==='flashLight'){o.intensity*=0.85;}

        // Decal
        if(o.userData.type==='decal'){o.material.opacity=Math.max(0,0.5*(o.userData.life/5));}
    }
}

function addXP(amount){
    totalXP+=amount;
    while(totalXP>=xpToNext){
        totalXP-=xpToNext;
        playerLevel++;
        xpToNext=Math.floor(xpToNext*1.5);
    }
    document.getElementById('xpFill').style.width=(totalXP/xpToNext*100)+'%';
    document.getElementById('xpText').textContent=totalXP+' / '+xpToNext+' XP';
    document.getElementById('levelBadge').textContent='LV '+playerLevel;
    document.getElementById('xpVal').textContent=totalXP;
}

// ============================================================
//  CORE POWERS (Enhanced)
// ============================================================
function fireEnergyBlast(){
    if(blastCooldown>0)return;
    blastCooldown=0.3;
    const dir=new THREE.Vector3(0,0,-1);dir.applyQuaternion(camera.quaternion);
    const origin=camera.position.clone().add(dir.clone().multiplyScalar(2));

    // Enhanced projectile with glow
    const proj=new THREE.Mesh(new THREE.SphereGeometry(0.2,8,8),
        new THREE.MeshStandardMaterial({color:'#4444ff',emissive:'#4422ff',emissiveIntensity:6,transparent:true,opacity:0.9}));
    proj.position.copy(origin);
    scene.add(proj);

    const projLight=new THREE.PointLight('#6644ff',3,15);
    proj.add(projLight);

    // Trail particles (energy glow)
    const tGeo=new THREE.BufferGeometry();
    const tP=new Float32Array(60);
    for(let i=0;i<20;i++){tP[i*3]=(Math.random()-0.5)*0.5;tP[i*3+1]=(Math.random()-0.5)*0.5;tP[i*3+2]=(Math.random()-0.5)*0.5;}
    tGeo.setAttribute('position',new THREE.BufferAttribute(tP,3));
    const trail=new THREE.Points(tGeo,new THREE.PointsMaterial({color:'#aa44ff',size:0.15,transparent:true,opacity:0.7,depthWrite:false,blending:THREE.AdditiveBlending}));
    proj.add(trail);

    proj.userData.velocity=dir.multiplyScalar(60);
    proj.userData.life=3;proj.userData.type='blast';
    worldObjects.push(proj);

    // Muzzle-like flash on hand
    const handFlash=new THREE.PointLight('#6644ff',4,8);
    handFlash.position.set(0.55,1,0.3);characterGroup.add(handFlash);
    handFlash.userData.life=0.1;handFlash.userData.type='flashLight';
    worldObjects.push(handFlash);

    triggerScreenShake(0.02,0.08);
    playWeaponSound('energy','fire');
    addXP(2);
}

function releaseCharge(){
    if(chargeLevel<0.3)return;
    const dir=new THREE.Vector3(0,0,-1);dir.applyQuaternion(camera.quaternion);
    const size=chargeLevel*2;

    // Big energy burst
    const burst=new THREE.Mesh(new THREE.SphereGeometry(size,16,16),
        new THREE.MeshBasicMaterial({color:'#aa44ff',transparent:true,opacity:0.8,depthWrite:false,blending:THREE.AdditiveBlending}));
    burst.position.copy(camera.position).add(dir.clone().multiplyScalar(3));
    scene.add(burst);
    const bl=new THREE.PointLight('#aa44ff',8,30);burst.add(bl);
    burst.userData.life=0.8;burst.userData.type='burst';
    worldObjects.push(burst);

    // Shockwave on ground
    createShockwave(camera.position);

    // Screen flash
    const ev=document.getElementById('energyVignette');
    ev.style.background=`radial-gradient(ellipse at center, transparent 40%, rgba(${Math.floor(80+chargeLevel*100)},0,${Math.floor(150+chargeLevel*100)},0.4) 100%)`;
    ev.style.opacity='1';
    setTimeout(()=>ev.style.opacity='0',300);

    // Slow-mo for powerful shots
    if(chargeLevel>1)triggerSlowMotion(0.4,1.5);

    triggerScreenShake(chargeLevel*0.1,0.3);
    addXP(Math.floor(chargeLevel*10));
    chargeLevel=0;
}

function fireXPPulse(){
    const pulse=new THREE.Mesh(new THREE.SphereGeometry(0.5,16,16),
        new THREE.MeshBasicMaterial({color:'#aa44ff',transparent:true,opacity:0.6,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
    pulse.position.copy(camera.position);
    scene.add(pulse);
    const pl=new THREE.PointLight('#aa44ff',8,25);pulse.add(pl);
    pulse.userData.life=1.5;pulse.userData.type='xpPulse';pulse.userData.maxR=15;
    worldObjects.push(pulse);

    // XP symbols burst
    const symGeo=new THREE.BufferGeometry();
    const sc=20;const sp=new Float32Array(sc*3);const sv=[];
    for(let i=0;i<sc;i++){sp[i*3]=camera.position.x;sp[i*3+1]=camera.position.y;sp[i*3+2]=camera.position.z;
        sv.push(new THREE.Vector3((Math.random()-0.5)*8,Math.random()*5,(Math.random()-0.5)*8));}
    symGeo.setAttribute('position',new THREE.BufferAttribute(sp,3));
    const syms=new THREE.Points(symGeo,new THREE.PointsMaterial({color:'#aa66ff',size:0.2,transparent:true,opacity:0.6,depthWrite:false,blending:THREE.AdditiveBlending}));
    syms.userData.life=1;syms.userData.type='energyParticles';syms.userData.velocities=sv;
    scene.add(syms);worldObjects.push(syms);

    triggerScreenShake(0.05,0.2);
    addXP(5);
}

// ============================================================
//  WEAPON ARSENAL SYSTEM
// ============================================================
function initWeaponSystem(){
    // Apply initial skin colors
    applyWeaponSkin(currentWeapon);
    updateRarityBadge();
    updateSkinSelector();
    // Check for daily reward
    checkDailyReward();
    // Setup upgrade panel close button
    const closeBtn=document.getElementById('closeUpgrade');
    if(closeBtn)closeBtn.addEventListener('click',()=>{document.getElementById('upgradePanel').classList.remove('active');});
}

function isWeaponUnlocked(wId){
    const w=WEAPON_ARSENAL[wId];
    return playerLevel>=w.unlockLevel;
}

function getWeaponStats(wId){
    const w=WEAPON_ARSENAL[wId];
    const base=w.stats;
    const perLvl=w.statPerLevel;
    const lvl=w.level-1;
    return{
        damage:base.damage+perLvl.damage*lvl,
        speed:Math.max(0.05,base.speed+perLvl.speed*lvl),
        range:base.range+perLvl.range*lvl,
        blastRadius:base.blastRadius+perLvl.blastRadius*lvl,
        ammo:base.ammo===Infinity?Infinity:base.ammo+lvl*2
    };
}

function upgradeWeapon(wId){
    const w=WEAPON_ARSENAL[wId];
    if(!isWeaponUnlocked(wId))return;
    if(w.level>=w.maxLevel)return;
    const cost=w.xpCost[w.level];
    if(totalXP<cost)return;
    totalXP-=cost;
    w.level++;
    // Update HUD
    document.getElementById('xpFill').style.width=(totalXP/xpToNext*100)+'%';
    document.getElementById('xpText').textContent=totalXP+' / '+xpToNext+' XP';
    document.getElementById('xpVal').textContent=totalXP;
    // Update weapon effects based on upgrade
    applyWeaponSkin(wId);
    // Show upgrade flash
    const ev=document.getElementById('energyVignette');
    ev.style.background='radial-gradient(ellipse at center, transparent 30%, rgba(100,50,255,0.5) 100%)';
    ev.style.opacity='1';
    setTimeout(()=>ev.style.opacity='0',400);
    // Showcase the upgraded weapon briefly
    triggerShowcase(2);
    // Re-render upgrade panel if open
    renderUpgradePanel();
}

function changeWeaponSkin(wId,skinIdx){
    const w=WEAPON_ARSENAL[wId];
    if(!isWeaponUnlocked(wId))return;
    if(skinIdx>=w.skins.length)return;
    w.currentSkin=skinIdx;
    applyWeaponSkin(wId);
    updateSkinSelector();
    triggerShowcase(1.5);
}

function applyWeaponSkin(wId){
    const w=WEAPON_ARSENAL[wId];
    const skin=w.skins[w.currentSkin];
    const colors=skin.colors;
    equippedSkinColors=colors;

    // Apply skin colors to weapon models
    if(wId==='energy'){
        // Energy ball color
        if(energyBallMat){energyBallMat.color.set(colors.primary);energyBallMat.emissive.set(colors.emissive);}
        // Suit glow lines
        suitGlowLines.forEach(l=>{if(l.material){l.material.color.set(colors.accent);l.material.emissive.set(colors.accent);}});
        // Weapon model
        if(energyWeaponModel){energyWeaponModel.children.forEach(c=>{if(c.material&&c.material.emissive){c.material.emissive.set(colors.emissive);}});}
    }
    if(wId==='gun'){
        // Gun accent strips
        if(gunModel){gunModel.traverse(c=>{if(c.material&&c.material.emissive&&c.material.emissiveIntensity>0){c.material.emissive.set(colors.emissive);}});}
    }
    if(wId==='sword'){
        // Sword blade
        if(swordModel&&swordModel.userData.bladeMat){swordModel.userData.bladeMat.color.set(colors.primary);swordModel.userData.bladeMat.emissive.set(colors.emissive);}
        // Sword tip light
        const tip=swordModel.getObjectByName('swordTipLight');
        if(tip)tip.color.set(colors.accent);
    }

    // Hologram reticle
    if(hologramReticle)hologramReticle.material.color.set(colors.accent);

    // Enhance visual effects based on weapon level
    const lvl=w.level;
    const intensityBoost=1+lvl*0.3;
    if(energyBallMat)energyBallMat.emissiveIntensity=3*intensityBoost;
    suitGlowLines.forEach(l=>{if(l.material)l.material.emissiveIntensity=2*intensityBoost;});

    // Legendary skin gets extra glow
    if(skin.rarity==='legendary'){
        if(energyBallMat)energyBallMat.emissiveIntensity*=2;
        suitGlowLines.forEach(l=>{if(l.material)l.material.emissiveIntensity*=2;});
    }
}

function updateRarityBadge(){
    const w=WEAPON_ARSENAL[currentWeapon];
    const skin=w.skins[w.currentSkin];
    const badge=document.getElementById('rarityBadge');
    if(!badge)return;
    badge.className='rarity-'+skin.rarity;
    badge.textContent=skin.rarity.toUpperCase();
    // Legendary gets animated glow
    if(skin.rarity==='legendary'){badge.style.animation='legendaryPulse 2s infinite';}
    else{badge.style.animation='';}
}

function updateSkinSelector(){
    const w=WEAPON_ARSENAL[currentWeapon];
    const dots=document.querySelectorAll('.skin-dot');
    dots.forEach((d,i)=>{d.classList.toggle('active',i===w.currentSkin);
        if(i<w.skins.length){d.style.background=w.skins[i].colors.primary;d.style.display='block';}
        else{d.style.display='none';}});
}

function cycleWeaponSkin(){
    const w=WEAPON_ARSENAL[currentWeapon];
    const next=(w.currentSkin+1)%w.skins.length;
    changeWeaponSkin(currentWeapon,next);
    playWeaponSound(currentWeapon,'fire');
}

function renderUpgradePanel(){
    const content=document.getElementById('upgradeContent');
    if(!content)return;
    let html='';
    ['energy','gun','sword'].forEach(wId=>{
        const w=WEAPON_ARSENAL[wId];
        const unlocked=isWeaponUnlocked(wId);
        const skin=w.skins[w.currentSkin];
        const stats=getWeaponStats(wId);
        const isMaxed=w.level>=w.maxLevel;
        const cost=isMaxed?'MAXED':w.xpCost[w.level];
        const rarityClass='rarity-'+skin.rarity;
        const lockedClass=unlocked?'':'locked';
        html+=`<div class="weapon-card ${lockedClass}" data-weapon="${wId}">`;
        html+=`<div class="wc-icon">${w.icon}</div>`;
        html+=`<div class="wc-info">`;
        html+=`<div class="wc-name">${w.name}</div>`;
        html+=`<div class="wc-rarity ${rarityClass}" style="color:${skin.colors.primary}">${skin.rarity.toUpperCase()}</div>`;
        html+=`<div class="wc-level">LV ${w.level}/${w.maxLevel}</div>`;
        if(unlocked){html+=`<div class="wc-stats">`;
            html+=`<div class="wc-stat">DMG <span>${stats.damage.toFixed(1)}</span></div>`;
            html+=`<div class="wc-stat">SPD <span>${stats.speed.toFixed(2)}s</span></div>`;
            html+=`<div class="wc-stat">RNG <span>${stats.range.toFixed(1)}</span></div>`;
            if(stats.blastRadius>0)html+=`<div class="wc-stat">BLAST <span>${stats.blastRadius.toFixed(1)}</span></div>`;
            html+=`</div>`;}
        html+=`</div>`;
        html+=`<div>`;
        if(unlocked&&!isMaxed){html+=`<button class="wc-upgrade-btn" onclick="upgradeWeapon('${wId}')">UPGRADE</button>`;
            html+=`<div class="wc-cost">${cost} XP</div>`;}
        else if(isMaxed){html+=`<button class="wc-upgrade-btn maxed">MAXED</button>`;}
        else{html+=`<button class="wc-upgrade-btn locked">LV ${w.unlockLevel}</button>`;}
        html+=`</div>`;
        html+=`</div>`;
    });
    content.innerHTML=html;
}

function toggleUpgradePanel(){
    const panel=document.getElementById('upgradePanel');
    if(!panel)return;
    if(panel.classList.contains('active')){panel.classList.remove('active');}
    else{panel.classList.add('active');renderUpgradePanel();}
}

// ============================================================
//  COMBO ATTACK SYSTEM
// ============================================================
function registerComboHit(){
    comboCount++;comboTimer=3; // 3 seconds to maintain combo
    // Combo milestones
    const milestones=[3,5,10,15,20];
    const labels=['TRIPLE HIT','PENTA STRIKE','MEGA COMBO','ULTRA COMBO','LEGENDARY COMBO'];
    const idx=milestones.indexOf(comboCount);
    if(idx>=0){
        triggerComboFinisher(comboCount,labels[idx]);
        addXP(comboCount*2);
        triggerScreenShake(0.05+idx*0.03,0.2+idx*0.1);
    }
    updateComboHUD();
}

function triggerComboFinisher(count,label){
    // Big visual flash for combo milestone
    const fo=document.getElementById('finisherOverlay');
    fo.style.opacity='0.8';
    setTimeout(()=>fo.style.opacity='0',200);

    // Burst of energy particles around player
    const geo=new THREE.BufferGeometry();
    const cnt=count*2;const ps=new Float32Array(cnt*3);const vl=[];
    for(let i=0;i<cnt;i++){ps[i*3]=camera.position.x;ps[i*3+1]=camera.position.y;ps[i*3+2]=camera.position.z;
        vl.push(new THREE.Vector3((Math.random()-0.5)*15,Math.random()*10,(Math.random()-0.5)*15));}
    geo.setAttribute('position',new THREE.BufferAttribute(ps,3));
    const burst=new THREE.Points(geo,new THREE.PointsMaterial({color:equippedSkinColors?equippedSkinColors.accent:'#aa44ff',size:0.2,transparent:true,opacity:0.8,depthWrite:false,blending:THREE.AdditiveBlending}));
    burst.userData.life=0.8;burst.userData.type='energyParticles';burst.userData.velocities=vl;
    scene.add(burst);worldObjects.push(burst);

    // Flash text on combo counter
    const cc=document.getElementById('comboCount');
    cc.textContent=count;cc.classList.add('combo-finisher');
    setTimeout(()=>cc.classList.remove('combo-finisher'),300);

    // Slow motion for big combos
    if(count>=10)triggerSlowMotion(0.3,1.5);
    if(count>=5)triggerSlowMotion(0.4,0.8);
}

function updateComboHUD(){
    const counter=document.getElementById('comboCounter');
    const countEl=document.getElementById('comboCount');
    const barFill=document.getElementById('comboBarFill');
    if(!counter)return;
    if(comboCount>=2){counter.style.opacity='1';countEl.textContent=comboCount;
        barFill.style.width=Math.min(100,comboTimer/3*100)+'%';}
    else{counter.style.opacity='0';}
}

function updateComboSystem(dt){
    if(comboCount>0){comboTimer-=dt;
        if(comboTimer<=0){comboCount=0;comboTimer=0;updateComboHUD();}
        else{updateComboHUD();}}
    // Finisher cooldown
    if(finisherCooldown>0)finisherCooldown-=dt;
}

// ============================================================
//  KILL EFFECTS & STREAKS
// ============================================================
function registerKill(){
    killStreak++;killStreakTimer=5;lastKillTime=clock.getElapsedTime();
    registerComboHit();

    // XP burst particles at kill location
    const dir=new THREE.Vector3(0,0,-1);dir.applyQuaternion(camera.quaternion);
    const killPos=camera.position.clone().add(dir.multiplyScalar(10));
    createXPKillBurst(killPos);

    // Kill streak milestones
    const streakMilestones=[3,5,10];
    const streakLabels=['KILL STREAK','DOMINATING','UNSTOPPABLE'];
    const idx=streakMilestones.indexOf(killStreak);
    if(idx>=0){
        showKillStreak(streakLabels[idx],killStreak);
        triggerSlowMotion(0.25,1+idx*0.5);
        triggerScreenShake(0.1+idx*0.05,0.3+idx*0.2);
        addXP(killStreak*5);
    }

    // Slow-motion kill effect for single kills
    triggerSlowMotion(0.5,0.5);
}

function createXPKillBurst(pos){
    // Large XP burst at kill position
    const geo=new THREE.BufferGeometry();
    const cnt=40;const ps=new Float32Array(cnt*3);const vl=[];
    const col=equippedSkinColors?equippedSkinColors.accent:'#aa44ff';
    for(let i=0;i<cnt;i++){ps[i*3]=pos.x+(Math.random()-0.5)*2;ps[i*3+1]=pos.y+(Math.random()-0.5)*2;ps[i*3+2]=pos.z+(Math.random()-0.5)*2;
        vl.push(new THREE.Vector3((Math.random()-0.5)*10,Math.random()*8+2,(Math.random()-0.5)*10));}
    geo.setAttribute('position',new THREE.BufferAttribute(ps,3));
    const burst=new THREE.Points(geo,new THREE.PointsMaterial({color:col,size:0.25,transparent:true,opacity:1,depthWrite:false,blending:THREE.AdditiveBlending}));
    burst.userData.life=1.2;burst.userData.type='energyParticles';burst.userData.velocities=vl;
    scene.add(burst);worldObjects.push(burst);

    // Flash light
    const fl=new THREE.PointLight(col,10,25);fl.position.copy(pos);
    fl.userData.life=0.3;fl.userData.type='flashLight';
    scene.add(fl);worldObjects.push(fl);

    // XP text floating sprites
    const canvas=document.createElement('canvas');canvas.width=128;canvas.height=64;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle=col;ctx.font='bold 36px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText('+'+getWeaponStats(currentWeapon).damage.toFixed(0)+' XP',64,32);
    const tex=new THREE.CanvasTexture(canvas);
    const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,blending:THREE.AdditiveBlending}));
    sprite.position.copy(pos);sprite.position.y+=2;sprite.scale.set(1.5,0.75,1);
    sprite.userData.life=1.5;sprite.userData.type='xpTextSprite';
    scene.add(sprite);worldObjects.push(sprite);
}

function showKillStreak(label,count){
    const ks=document.getElementById('killStreak');
    const st=document.getElementById('streakText');
    const sc=document.getElementById('streakCount');
    if(!ks)return;
    st.textContent=label;sc.textContent='x'+count;
    ks.style.opacity='1';
    setTimeout(()=>ks.style.opacity='0',2000);
}

function updateKillStreakSystem(dt){
    if(killStreak>0){killStreakTimer-=dt;
        if(killStreakTimer<=0){killStreak=0;killStreakTimer=0;}}
}

// ============================================================
//  WEAPON SHOWCASE & EQUIP ANIMATION
// ============================================================
function triggerShowcase(duration=3){
    showcaseMode=true;showcaseTimer=duration;
    const so=document.getElementById('showcaseOverlay');
    so.style.opacity='1';
    setTimeout(()=>so.style.opacity='0',duration*1000);
    // Enhanced weapon glow during showcase
    const w=WEAPON_ARSENAL[currentWeapon];
    const skin=w.skins[w.currentSkin];
    const intensity=skin.rarity==='legendary'?15:skin.rarity==='epic'?10:6;
    if(energyBallMat)energyBallMat.emissiveIntensity=intensity;
    suitGlowLines.forEach(l=>{if(l.material)l.material.emissiveIntensity=intensity;});
}

function updateShowcase(dt,t){
    if(!showcaseMode)return;
    showcaseTimer-=dt;
    if(showcaseTimer<=0){showcaseMode=false;
        // Reset to normal intensity
        applyWeaponSkin(currentWeapon);return;}

    // Weapon showcase rotation animation
    if(weaponMeshGroup){
        showcaseAngle+=dt*2;
        // Slow rotate weapon
        if(gunModel.visible)gunModel.rotation.y=Math.sin(showcaseAngle)*0.3;
        if(energyWeaponModel.visible){energyWeaponModel.children[0].rotation.z=t*5;
            energyWeaponModel.children[1].material.emissiveIntensity=10+Math.sin(t*12)*5;}
        if(swordModel.visible)swordModel.rotation.z=Math.sin(showcaseAngle)*0.5;
    }

    // Extra sparkle particles during showcase
    if(Math.random()>0.8){
        const sp=new THREE.Mesh(new THREE.SphereGeometry(0.03,4,4),
            new THREE.MeshBasicMaterial({color:equippedSkinColors?equippedSkinColors.accent:'#aa44ff',transparent:true,opacity:0.8,depthWrite:false,blending:THREE.AdditiveBlending}));
        sp.position.set(camera.position.x+(Math.random()-0.5)*4,camera.position.y+(Math.random()-0.5)*3,camera.position.z-3+(Math.random()-0.5)*2);
        sp.userData.velocity=new THREE.Vector3((Math.random()-0.5)*2,Math.random()*2,(Math.random()-0.5)*2);
        sp.userData.life=0.5;sp.userData.type='discharge';
        scene.add(sp);worldObjects.push(sp);
    }
}

// ============================================================
//  DAILY REWARD SYSTEM
// ============================================================
function checkDailyReward(){
    const now=Date.now();
    const lastReward=localStorage.getItem('xpHunter_lastDaily')||0;
    const timeSinceLast=now-parseInt(lastReward);
    const oneDay=24*60*60*1000;
    if(timeSinceLast>=oneDay){
        showDailyReward();
        localStorage.setItem('xpHunter_lastDaily',String(now));
    }
}

function showDailyReward(){
    // Random reward
    const rewards=[
        {text:'50 XP BONUS',icon:'💎',xp:50},
        {text:'100 XP BONUS',icon:'⚡',xp:100},
        {text:'200 XP BONUS',icon:'🌟',xp:200},
        {text:'RARE SKIN FRAGMENT',icon:'🎨',xp:0},
        {text:'GUN AMMO REFILL',icon:'🔫',xp:0}
    ];
    const reward=rewards[Math.floor(Math.random()*rewards.length)];
    const dr=document.getElementById('dailyReward');
    const rt=document.getElementById('rewardText');
    dr.classList.add('active');
    rt.textContent=reward.icon+' '+reward.text;
    if(reward.xp>0)addXP(reward.xp);
    if(reward.text==='GUN AMMO REFILL'){gunAmmo=gunMaxAmmo;}
    setTimeout(()=>dr.classList.remove('active'),3000);
    // Level-up style notification flash
    triggerScreenShake(0.03,0.1);
    triggerShowcase(1.5);
}

function updateDailyReward(dt){
    // No per-frame logic needed, rewards are event-based
}

// ============================================================
//  ENHANCED LEVEL UP SYSTEM
// ============================================================
function enhancedAddXP(amount){
    const oldLevel=playerLevel;
    addXP(amount);
    registerComboHit();

    // Check for level up
    if(playerLevel>oldLevel){
        triggerLevelUp(playerLevel);
    }
}

function triggerLevelUp(level){
    const notify=document.getElementById('levelUpNotify');
    const lvText=document.getElementById('lvUpText');
    const lvSub=document.getElementById('lvUpSub');
    const lvUnlock=document.getElementById('lvUpUnlock');

    lvText.textContent='LEVEL '+level;

    // Check for weapon unlocks
    let unlocked='';
    ['energy','gun','sword'].forEach(wId=>{
        const w=WEAPON_ARSENAL[wId];
        if(w.unlockLevel===level){unlocked=w.icon+' '+w.name+' UNLOCKED!';}
    });

    if(unlocked){lvSub.textContent='NEW WEAPON';lvUnlock.textContent=unlocked;}
    else{lvSub.textContent='POWER INCREASED';lvUnlock.textContent='';}

    notify.style.opacity='1';
    setTimeout(()=>notify.style.opacity='0',3000);

    // Epic visual effects
    triggerScreenShake(0.15,0.5);
    triggerSlowMotion(0.2,2);
    triggerShowcase(3);

    // Massive XP burst
    const geo=new THREE.BufferGeometry();
    const cnt=80;const ps=new Float32Array(cnt*3);const vl=[];
    for(let i=0;i<cnt;i++){ps[i*3]=camera.position.x;ps[i*3+1]=camera.position.y;ps[i*3+2]=camera.position.z;
        vl.push(new THREE.Vector3((Math.random()-0.5)*20,Math.random()*15,(Math.random()-0.5)*20));}
    geo.setAttribute('position',new THREE.BufferAttribute(ps,3));
    const burst=new THREE.Points(geo,new THREE.PointsMaterial({color:'#ffaa00',size:0.3,transparent:true,opacity:1,depthWrite:false,blending:THREE.AdditiveBlending}));
    burst.userData.life=2;burst.userData.type='energyParticles';burst.userData.velocities=vl;
    scene.add(burst);worldObjects.push(burst);

    // Level-up flash light
    const fl=new THREE.PointLight('#ffaa00',15,50);fl.position.copy(camera.position);
    fl.userData.life=0.5;fl.userData.type='flashLight';
    scene.add(fl);worldObjects.push(fl);
}

// ============================================================
//  PROCEDURAL WEAPON AUDIO
// ============================================================
function playWeaponSound(wId,action){
    if(!window.audioCtx)return;
    try{
        const ctx=window.audioCtx;
        const now=ctx.currentTime;

        if(action==='fire'){
            // Base impact sound
            const osc=ctx.createOscillator();const gain=ctx.createGain();
            osc.type='sine';gain.gain.setValueAtTime(0.3,now);
            gain.gain.exponentialRampToValueAtTime(0.001,now+0.1);
            osc.connect(gain);gain.connect(ctx.destination);osc.start(now);osc.stop(now+0.1);

            // Noise burst for gun/energy
            if(wId==='gun'){osc.frequency.setValueAtTime(150,now);osc.frequency.exponentialRampToValueAtTime(50,now+0.08);
                // Add a click
                const click=ctx.createOscillator();const cg=ctx.createGain();
                click.type='square';cg.gain.setValueAtTime(0.15,now);
                cg.gain.exponentialRampToValueAtTime(0.001,now+0.03);
                click.frequency.setValueAtTime(800,now);
                click.connect(cg);cg.connect(ctx.destination);click.start(now);click.stop(now+0.03);
            }
            else if(wId==='energy'){osc.frequency.setValueAtTime(400,now);osc.frequency.exponentialRampToValueAtTime(100,now+0.15);
                // Add a shimmer
                const shimmer=ctx.createOscillator();const sg=ctx.createGain();
                shimmer.type='triangle';sg.gain.setValueAtTime(0.1,now);
                sg.gain.exponentialRampToValueAtTime(0.001,now+0.2);
                shimmer.frequency.setValueAtTime(600+Math.random()*400,now);
                shimmer.connect(sg);sg.connect(ctx.destination);shimmer.start(now);shimmer.stop(now+0.2);
            }
            else if(wId==='sword'){osc.frequency.setValueAtTime(300,now);osc.frequency.exponentialRampToValueAtTime(80,now+0.2);
                // Add a swoosh
                const swoosh=ctx.createOscillator();const swg=ctx.createGain();
                swoosh.type='sawtooth';swg.gain.setValueAtTime(0.08,now);
                swg.gain.exponentialRampToValueAtTime(0.001,now+0.3);
                swoosh.frequency.setValueAtTime(200,now);swoosh.frequency.linearRampToValueAtTime(600,now+0.3);
                swoosh.connect(swg);swg.connect(ctx.destination);swoosh.start(now);swoosh.stop(now+0.3);
            }
        }
        else if(action==='reload'){
            const osc=ctx.createOscillator();const gain=ctx.createGain();
            osc.type='square';gain.gain.setValueAtTime(0.05,now);
            gain.gain.exponentialRampToValueAtTime(0.001,now+0.3);
            osc.frequency.setValueAtTime(100,now);
            osc.frequency.linearRampToValueAtTime(200,now+0.15);
            osc.frequency.linearRampToValueAtTime(80,now+0.3);
            osc.connect(gain);gain.connect(ctx.destination);osc.start(now);osc.stop(now+0.3);
        }
        else if(action==='combo'){
            const osc=ctx.createOscillator();const gain=ctx.createGain();
            osc.type='triangle';gain.gain.setValueAtTime(0.2,now);
            gain.gain.exponentialRampToValueAtTime(0.001,now+0.4);
            osc.frequency.setValueAtTime(500+comboCount*50,now);
            osc.frequency.exponentialRampToValueAtTime(200,now+0.4);
            osc.connect(gain);gain.connect(ctx.destination);osc.start(now);osc.stop(now+0.4);
        }
        else if(action==='levelup'){
            // Ascending tone for level up
            for(let i=0;i<3;i++){const osc=ctx.createOscillator();const gain=ctx.createGain();
                osc.type='sine';gain.gain.setValueAtTime(0.15,now+i*0.1);
                gain.gain.exponentialRampToValueAtTime(0.001,now+i*0.1+0.3);
                osc.frequency.setValueAtTime(400+i*200,now+i*0.1);
                osc.connect(gain);gain.connect(ctx.destination);osc.start(now+i*0.1);osc.stop(now+i*0.1+0.3);}
        }
        else if(action==='finisher'){
            // Heavy boom for finisher
            const osc=ctx.createOscillator();const gain=ctx.createGain();
            osc.type='sawtooth';gain.gain.setValueAtTime(0.4,now);
            gain.gain.exponentialRampToValueAtTime(0.001,now+0.5);
            osc.frequency.setValueAtTime(60,now);
            osc.frequency.exponentialRampToValueAtTime(20,now+0.5);
            osc.connect(gain);gain.connect(ctx.destination);osc.start(now);osc.stop(now+0.5);
            // High ping
            const ping=ctx.createOscillator();const pg=ctx.createGain();
            ping.type='sine';pg.gain.setValueAtTime(0.2,now);
            pg.gain.exponentialRampToValueAtTime(0.001,now+0.2);
            ping.frequency.setValueAtTime(1000,now);
            ping.connect(pg);pg.connect(ctx.destination);ping.start(now);ping.stop(now+0.2);
        }
    }catch(e){}
}

// ============================================================
//  WEAPON SYSTEM UPDATE (per-frame)
// ============================================================
function updateWeaponSystem(dt,t){
    updateComboSystem(dt);
    updateKillStreakSystem(dt);
    updateShowcase(dt,t);
    updateDailyReward(dt);

    // Update rarity badge when switching
    updateRarityBadge();
}

// ============================================================
//  GAME LOOP
// ============================================================
function animate(){
    requestAnimationFrame(animate);
    let dt=Math.min(clock.getDelta(),0.05);
    const t=clock.getElapsedTime();

    // Slow motion factor
    const effectiveDt=slowMotion.active?dt*slowMotion.factor:dt;

    gameTime+=timeSpeed*effectiveDt*60;if(gameTime>=24)gameTime-=24;
    updateDayNight();updateWeather(effectiveDt,t);updatePlayer(effectiveDt);updateCharacter(t);
    updateNPCs(effectiveDt,t);updateVehicles(effectiveDt);updateWind(effectiveDt,t);updateWater(t);
    updateClouds(effectiveDt);updateEnhancedProjectiles(effectiveDt);updateHUD();updateAudio();
    updateVFX(effectiveDt,t);updateWeaponSystem(effectiveDt,t);

    // Apply screen shake to camera
    camera.rotation.x+=screenShake.offsetX;
    camera.rotation.y+=screenShake.offsetY;

    // Slow motion overlay pulse
    if(slowMotion.active){document.getElementById('slowMoOverlay').style.opacity=0.4+Math.sin(t*2)*0.2;}

    renderer.render(scene,camera);
    frameCount++;if(t-lastFpsTime>=1){currentFps=frameCount;frameCount=0;lastFpsTime=t;}
}

// ============================================================
//  DAY/NIGHT
// ============================================================
function updateDayNight(){
    const sa=((gameTime-6)/12)*Math.PI;
    const sy=Math.sin(sa)*200,sx=Math.cos(sa)*200;
    sunLight.position.set(sx,Math.max(sy,-50),100);
    const isDay=gameTime>5&&gameTime<20;
    const df=isDay?Math.max(0,Math.min(1,(gameTime-5)/2)):0;
    const nf=isDay?Math.max(0,Math.min(1,(20-gameTime)/2)):0;
    sunLight.intensity=isDay?1.5*Math.min(df,nf):0;
    sunLight.color.setHSL(0.1,gameTime<7||gameTime>18?0.5:0.1,0.9);
    const ma=((gameTime-18)/12)*Math.PI;
    moonLight.position.set(Math.cos(ma)*150,Math.abs(Math.sin(ma))*150,-100);
    moonLight.intensity=isDay?0:0.2;
    ambientLight.intensity=isDay?0.3+df*0.2:0.08;
    hemiLight.intensity=isDay?0.4:0.05;
    if(skyMat){
        skyMat.uniforms.sunPos.value.set(sx,Math.max(sy,0),100);
        skyMat.uniforms.moonPos.value.set(Math.cos(ma)*150,Math.abs(Math.sin(ma))*150,-100);
    }
    const fc=new THREE.Color();
    if(isDay){if(gameTime<7||gameTime>18)fc.setHSL(0.06,0.5,0.4+df*0.3);else fc.set('#4466aa');}
    else fc.set('#0a0a1a');
    scene.fog.color.copy(fc);
    if(skyMat)skyMat.uniforms.fogCol.value.copy(fc);
    if(terrainMesh)terrainMesh.material.uniforms.fogC.value.copy(fc);

    renderer.toneMappingExposure=isDay?1.0:1.4;
}

// ============================================================
//  WEATHER
// ============================================================
function updateWeather(dt,t){
    const isRain=currentWeather==='rain'||currentWeather==='thunderstorm';
    rainSystem.visible=isRain;

    if(isRain){
        const p=rainGeo.attributes.position.array;
        for(let i=0;i<rainCount;i++){p[i*3+1]-=40*dt;if(p[i*3+1]<0)p[i*3+1]=100;
            p[i*3]+=windDir.x*dt*5;p[i*3+2]+=windDir.z*dt*5;}
        rainGeo.attributes.position.needsUpdate=true;
        rainSystem.position.copy(camera.position);
    }

    // Puddles
    const puddleOpacity=isRain?0.4:0;
    puddles.forEach(p=>{p.material.opacity+=(puddleOpacity-p.material.opacity)*0.02;});

    // Fog
    const isFog=currentWeather==='fog';
    const targetFog=isFog?0.006:0.0015;
    scene.fog.density+=(targetFog-scene.fog.density)*0.02;

    // Thunderstorm
    if(currentWeather==='thunderstorm'){
        thunderTimer-=dt;
        if(thunderTimer<=0){
            thunderTimer=3+Math.random()*7;
            lightningFlash.visible=true;
            lightningFlash.position.copy(camera.position).add(new THREE.Vector3((Math.random()-0.5)*100,50,(Math.random()-0.5)*100));
            lightningFlash.lookAt(camera.position);
            lightningFlash.material.opacity=1;
            scene.fog.color.set('#ffffff');
            setTimeout(()=>{lightningFlash.visible=false;lightningFlash.material.opacity=0;},100);
        }
    }

    document.getElementById('weatherVal').textContent=currentWeather.charAt(0).toUpperCase()+currentWeather.slice(1);
}

// ============================================================
//  PLAYER
// ============================================================
function updatePlayer(dt){
    const speed=isSprinting?20:8;
    const dir=new THREE.Vector3();
    if(moveF)dir.z-=1;if(moveB)dir.z+=1;if(moveL)dir.x-=1;if(moveR)dir.x+=1;
    dir.normalize();

    const euler=new THREE.Euler(0,yaw,0,'YXZ');
    const quat=new THREE.Quaternion().setFromEuler(euler);
    dir.applyQuaternion(quat);

    playerVelocity.x=dir.x*speed;
    playerVelocity.z=dir.z*speed;
    playerVelocity.y-=20*dt; // gravity

    camera.position.x+=playerVelocity.x*dt;
    camera.position.y+=playerVelocity.y*dt;
    camera.position.z+=playerVelocity.z*dt;

    const th=getTerrainHeight(camera.position.x,camera.position.z)+2;
    if(camera.position.y<th){camera.position.y=th;playerVelocity.y=0;isGrounded=true;}

    camera.rotation.set(pitch,yaw,0,'YXZ');

    if(blastCooldown>0)blastCooldown-=dt;

    // Charging
    if(isCharging){
        chargeLevel=Math.min(chargeLevel+dt*1.5,2);
        document.getElementById('energyVignette').style.opacity=String(chargeLevel*0.15);
    }

    // Speed overlay
    const so=document.getElementById('speedOverlay');
    so.style.opacity=isSprinting&&dir.length()>0?'0.3':'0';
}

function getTerrainHeight(x,z){return getH(x,z);}

// ============================================================
//  CHARACTER UPDATE
// ============================================================
function updateCharacter(t){
    if(!character)return;

    // Idle breathing
    const breathe=Math.sin(t*2)*0.02;
    character.position.y=-3+breathe;

    // Subtle sway
    character.rotation.y=Math.sin(t*0.5)*0.03;

    // Energy ball pulse
    if(energyBall){
        const pulse=0.15+Math.sin(t*4)*0.05+chargeLevel*0.15;
        energyBall.scale.setScalar(1+chargeLevel*2);
        energyBallMat.emissiveIntensity=3+chargeLevel*4+Math.sin(t*8)*1;
        const ebl=character.getObjectByName('energyBallLight');
        if(ebl)ebl.intensity=1+chargeLevel*5+Math.sin(t*8)*2;
    }

    // Suit glow lines pulse
    suitGlowLines.forEach((l,i)=>{
        if(l.material.emissiveIntensity!==undefined){
            l.material.emissiveIntensity=2+Math.sin(t*3+i)*0.8+chargeLevel*3;
        }
    });

    // XP particles
    if(xpParticles){
        const targetOpacity=isCharging?0.6+chargeLevel*0.3:(chargeLevel>0?0.3:0.15);
        xpParticles.material.opacity+=(targetOpacity-xpParticles.material.opacity)*0.05;
        const p=xpParticleGeo.attributes.position.array;
        for(let i=0;i<p.length;i+=3){
            p[i+1]+=0.02;if(p[i+1]>3)p[i+1]=0;
            const a=Math.atan2(p[i+2],p[i])*0.02;
            const r=Math.sqrt(p[i]*p[i]+p[i+2]*p[i+2]);
            p[i]=Math.cos(a)*r;p[i+2]=Math.sin(a)*r;
        }
        xpParticleGeo.attributes.position.needsUpdate=true;
    }

    // XP symbols
    const syms=character.getObjectByName('xpSymbols');
    if(syms)syms.children.forEach(s=>{
        const targetOp=isCharging?0.6:0.2;
        s.material.opacity+=(targetOp-s.material.opacity)*0.03;
        s.position.y+=Math.sin(t*s.userData.floatSpeed+s.userData.floatOffset)*0.003;
        s.rotation.z=Math.sin(t+s.userData.floatOffset)*0.1;
    });

    // Right hand raised when charging
    if(rightHand){
        const targetY=isCharging?1.8:1.0;
        rightHand.position.y+=(targetY-rightHand.position.y)*0.1;
    }
}

// ============================================================
//  NPCs
// ============================================================
function updateNPCs(dt,t){
    npcs.forEach(n=>{
        if(n.userData.type==='deer'||n.userData.type==='pedestrian'||n.userData.type==='villager'||n.userData.type==='beachgoer'){
            n.userData.wanderAngle+=dt*0.3;
            const cx=n.userData.wanderCenter.x+Math.cos(n.userData.wanderAngle)*n.userData.wanderRadius;
            const cz=n.userData.wanderCenter.z+Math.sin(n.userData.wanderAngle)*n.userData.wanderRadius;
            const dx=cx-n.position.x,dz=cz-n.position.z;
            n.position.x+=dx*dt*n.userData.speed;
            n.position.z+=dz*dt*n.userData.speed;
            n.position.y=getH(n.position.x,n.position.z);
            if(dx!==0||dz!==0)n.rotation.y=Math.atan2(dx,dz);
            // Walking animation
            const walk=Math.sin(t*5)*0.1;
            n.children.forEach(c=>{if(c.name&&c.name.startsWith('leg_'))c.rotation.x=walk*c.name.endsWith('1')?1:-1;});
        }
        if(n.userData.type==='bird'){
            n.userData.flyAngle+=dt*n.userData.flySpeed;
            const fc=n.userData.flyCenter;
            n.position.x=fc.x+Math.cos(n.userData.flyAngle)*n.userData.flyRadius;
            n.position.z=fc.z+Math.sin(n.userData.flyAngle)*n.userData.flyRadius;
            n.position.y=fc.y+Math.sin(t*2)*2;
            n.rotation.y=n.userData.flyAngle+Math.PI/2;
            // Wing flap
            n.children.forEach(c=>{if(c.name&&c.name.startsWith('wing_'))c.rotation.x=Math.sin(t*10)*0.5;});
        }
    });
}

// ============================================================
//  VEHICLES
// ============================================================
function updateVehicles(dt){
    vehicles.forEach(v=>{
        const spd=v.userData.speed*v.userData.direction;
        if(v.userData.road===0)v.position.z+=spd*dt;
        else if(v.userData.type==='highwayCar')v.position.x+=spd*dt;
        else v.position.x+=spd*dt;
        // Wrap
        if(v.position.z>300)v.position.z=-300;if(v.position.z<-300)v.position.z=300;
        if(v.position.x>300)v.position.x=-300;if(v.position.x<-300)v.position.x=300;
    });
}

// ============================================================
//  WIND
// ============================================================
function updateWind(dt,t){
    windTime+=dt;
    windStr=0.5+Math.sin(t*0.1)*0.3;
    scene.traverse(obj=>{
        if(obj.userData&&obj.userData.isTree&&obj.children){
            obj.children.forEach(c=>{
                if(c.geometry&&(c.geometry.type==='ConeGeometry'||c.geometry.type==='SphereGeometry')){
                    c.rotation.x=Math.sin(t*1.5+obj.userData.windPhase)*0.03*windStr;
                    c.rotation.z=Math.cos(t*1.2+obj.userData.windPhase)*0.02*windStr;
                }
            });
        }
    });
}

// ============================================================
//  WATER
// ============================================================
function updateWater(t){
    waterBodies.forEach(w=>{if(w.material.uniforms&&w.material.uniforms.time)w.material.uniforms.time.value=t;});
    scene.traverse(o=>{
        if(o.name==='waterfall'&&o.material.uniforms&&o.material.uniforms.time)o.material.uniforms.time.value=t;
        if(o.name==='ocean'&&o.material.uniforms&&o.material.uniforms.time)o.material.uniforms.time.value=t;
    });
}

// ============================================================
//  CLOUDS
// ============================================================
function updateClouds(dt){
    scene.traverse(o=>{
        if(o.parent&&o.parent.name==='clouds'){
            o.position.x+=o.userData.spd*dt*windStr;
            if(o.position.x>1500)o.position.x=-1500;
        }
    });
}

// ============================================================
//  PROJECTILES - Now handled by updateEnhancedProjectiles
// ============================================================

// ============================================================
//  HUD
// ============================================================
function updateHUD(){
    // Time
    const h=Math.floor(gameTime),m=Math.floor((gameTime-h)*60);
    document.getElementById('timeVal').textContent=String(h).padStart(2,'0')+':'+String(m).padStart(2,'0');

    // Biome
    let biome='Wilderness';
    const p=camera.position;
    if(p.distanceTo(BIOMES.CITY.center)<BIOMES.CITY.radius)biome='City';
    else if(p.distanceTo(BIOMES.FOREST.center)<BIOMES.FOREST.radius)biome='Forest';
    else if(p.distanceTo(BIOMES.VILLAGE.center)<BIOMES.VILLAGE.radius)biome='Village';
    else if(p.distanceTo(BIOMES.MOUNTAIN.center)<BIOMES.MOUNTAIN.radius)biome='Mountains';
    else if(p.distanceTo(BIOMES.BEACH.center)<BIOMES.BEACH.radius)biome='Beach';
    else if(p.distanceTo(BIOMES.FACTORY.center)<BIOMES.FACTORY.radius)biome='Factory';
    document.getElementById('biomeVal').textContent=biome;

    // Location
    const locs={City:['DOWNTOWN','NEON DISTRICT','BUSINESS QUARTER','OLD TOWN'],Forest:['DEEP WOODS','RIVER VALLEY','ANCIENT GROVE'],Village:['HOMESTEAD','MARKET SQUARE','OLD CHURCH'],Mountains:['SUMMIT PEAK','SNOW LINE','HIDDEN PASS'],Beach:['SHORELINE','COVE','PALM BAY'],Factory:['INDUSTRIAL ZONE','WAREHOUSE ROW','RUST BELT'],Wilderness:['OPEN PLAINS','CROSSROADS','FRONTIER']};
    const locArr=locs[biome]||['WILDERNESS'];
    const locIdx=Math.floor(((p.x+1000)/2000)*locArr.length)%locArr.length;
    document.getElementById('locationBar').textContent=locArr[Math.abs(locIdx)];

    // Compass
    const dirs=['N','NE','E','SE','S','SW','W','NW'];
    const ci=Math.round((((-yaw/(Math.PI*2))%1+1)%1)*8)%8;
    document.getElementById('compass').textContent=dirs[ci];

    // FPS
    document.getElementById('fpsVal').textContent=currentFps;

    // Power meter
    const pf=document.getElementById('powerFill');
    if(pf)pf.style.transform='rotate('+chargeLevel*180+'deg)';

    // Power mode
    const pm=document.getElementById('powerMode');
    if(pm){if(chargeLevel>0.5||transformationActive)pm.classList.add('active');else pm.classList.remove('active');}

    // Weapon indicator
    let ammoText=currentWeapon==='gun'?gunAmmo+'/'+gunMaxAmmo:'∞';
    if(gunReloadTimer>0)ammoText='RELOADING...';
    document.getElementById('weaponAmmo').textContent=ammoText;

    // Minimap
    updateMinimap();
}

function updateMinimap(){
    const mc=document.getElementById('minimapCanvas');
    if(!mc)return;
    const ctx=mc.getContext('2d');
    ctx.fillStyle='rgba(5,5,20,0.9)';ctx.fillRect(0,0,160,160);
    const cx=80,cy=80,sc=0.08;
    // Biomes
    const bc={City:'#334455',Forest:'#2d5a27',Village:'#8b7355',Mountain:'#667788',Beach:'#d4a76a',Factory:'#444'};
    Object.entries(BIOMES).forEach(([k,v])=>{
        ctx.fillStyle=bc[k]||'#333';ctx.beginPath();
        ctx.arc(cx+v.center.x*sc,cy+v.center.z*sc,v.radius*sc,0,Math.PI*2);ctx.fill();
    });
    // Player
    ctx.fillStyle='#aa44ff';ctx.beginPath();
    ctx.arc(cx+camera.position.x*sc,cy+camera.position.z*sc,3,0,Math.PI*2);ctx.fill();
    // Direction
    const dx=Math.sin(-yaw)*8,dz=Math.cos(-yaw)*8;
    ctx.strokeStyle='#aa44ff';ctx.lineWidth=1.5;ctx.beginPath();
    ctx.moveTo(cx+camera.position.x*sc,cy+camera.position.z*sc);
    ctx.lineTo(cx+camera.position.x*sc+dx,cy+camera.position.z*sc+dz);ctx.stroke();
}

// ============================================================
//  START
// ============================================================
window.addEventListener('load',init);

})();
