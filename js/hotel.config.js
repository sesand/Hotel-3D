/* =====================================================================
   HOTEL CONFIG — the only file you edit to change hotel, rooms, rates, scenes, media.
   Real version: rooms, rates and availability should come from the hotel's
   PMS / channel manager instead of this file.

   DEMO PREVIEW for Seven Pines Grand, a fictional seven-floor hotel in Ooty.
   All prices, rooms, availability, and facilities are sample data. Stock photos
   are linked from Unsplash and must not be mistaken for photos of this property.
   The panoramas in assets/360 are generated TEST PLACEHOLDERS (grid + labels), not real photos.
   ===================================================================== */
(()=>{
const HOTEL={
 name:'Seven Pines Grand',
 place:'Fern Hill, Ooty · Fictional demo hotel',
 phone:'',
 tagline:'Interactive hotel demo · fictional property and sample data',
 refPrefix:'SPG',
 tbc:'fictional demo data',
 heroNote:'Fictional hotel demo. Room cards use online stock photos; the 360° rooms are placeholders. Availability and prices are sample data, and no booking is sent.'
};

/* MEDIA
   heroVideo   : exterior video behind the opening screen (16:9, 6-10 s, H.264 MP4, under 8 MB). Loaded lazily. Set '' to disable.
   maxImageMB  : any panorama above this size triggers a console warning (and a notice when the page is opened with ?check=1)
   map         : small site plan. Scene dots are placed with scene.map = {x,y} in the plan image's pixels. Set image '' to hide the map. */
const MEDIA={
 heroVideo:'https://videos.pexels.com/video-files/9431939/9431939-hd_1920_1080_25fps.mp4',
 heroVideoFallback:'assets/hero/exterior.mp4',
 maxImageMB:4,
 map:{image:'',center:{x:500,y:300}}
};

/* TOUR settings */
const TOUR={
 start:'entrance',            /* id of the first scene */
 autorotateSpeed:'0.7rpm',    /* gentle turn until the first touch; off when the visitor prefers reduced motion */
 autorotateDelay:1200,        /* ms after a scene loads before it starts turning */
 zoom:{min:30,max:95,start:45},
 arrowPitch:-14               /* default pitch (degrees) of walking arrows */
};

/* Room types. rate = placeholder INR per night, to be confirmed with the hotel.
   count = placeholder number of rooms of that type, to be confirmed.
   Beds: [id,label]. A bed id may have its own panorama through scene.bedFiles. */
const TYPES={
 villa:{name:'Skyline Suite',m2:58,sleeps:4,count:4,rate:18000,photo:'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=640&q=82',beds:[['king','King bed'],['kingextra','King bed + sofa bed']]},
 exec:{name:'Executive Room',m2:38,sleeps:3,count:8,rate:12500,photo:'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=640&q=82',beds:[['king','King bed'],['twin','Twin beds']]},
 sup:{name:'Deluxe Room',m2:32,sleeps:3,count:8,rate:8900,photo:'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=640&q=82',beds:[['king','King bed'],['twin','Twin beds']]},
 dbl:{name:'Classic Room',m2:26,sleeps:2,count:8,rate:6500,photo:'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=640&q=82',beds:[['king','Queen bed'],['twin','Twin beds']]}
};
/* 28 demo rooms across seven floors. */

/* Detail photos used by the photo explorer when a room is selected. All are stock references. */
const DETAIL_VIEWS={
 bathroom:{label:'Bathroom',title:'Bathroom example',photo:'https://images.unsplash.com/photo-1596194789619-e0ff3e3f310a?auto=format&fit=crop&w=1800&q=85'},
 comfort:{label:'TV & fan',title:'Bed, television and ceiling fan',photo:'https://images.unsplash.com/photo-1721044166503-7f0f938761b8?auto=format&fit=crop&w=1800&q=85'},
 kitchen:{label:'Kitchenette',title:'Kitchenette example',photo:'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=1800&q=85'},
 lift:{label:'Lift lobby',title:'Elevator lobby example',photo:'https://images.unsplash.com/photo-1758448721149-aa0ce8e1b2c9?auto=format&fit=crop&w=1800&q=85'}
};

const BEDTXT={king:'Double bed. Exact size to be confirmed with the hotel.',twin:'Two single beds. Exact size to be confirmed with the hotel.',kingextra:'Double bed plus an extra bed. Availability and charges to be confirmed with the hotel.'};

/* SCENES
   id        unique id, used by links
   title     shown in the header, caption, map tooltip and on walking arrows
   file      equirectangular panorama, 2:1 (for example 4096x2048 or 6000x3000), under 4 MB
   thumb     optional tiny 2:1 image (about 256x128) shown blurred while the panorama loads
   night     optional night version of this scene: shows a Day/Night switch for this scene only
   bedFiles  optional { bedId: file } when a bed choice has its own panorama
   room      { type } marks this scene as the bedroom for a room type (the room panel jumps here)
   start     { yaw, pitch } in degrees the visitor faces when the scene opens (yaw 0 = centre of the image)
   map       { x, y } position of this scene's dot on the site plan
   links     walking arrows: { to, yaw, pitch? , arrive?:{yaw,pitch} }
   info      info hotspots: { id, yaw, pitch, title, text } with ONE short line of text each */
const SCENES=[
 {id:'entrance',title:'Entrance & reception',file:'assets/360/entrance.jpg',thumb:'assets/360/thumbs/entrance.jpg',
  start:{yaw:0,pitch:0},map:{x:260,y:440},
  links:[{to:'garden',yaw:40}],
  info:[{id:'reception',yaw:-50,pitch:-2,title:'Reception',text:'Reception desk and lobby.'}]},
 {id:'garden',title:'Hotel garden',file:'assets/360/garden.jpg',night:'assets/360/garden-night.jpg',thumb:'assets/360/thumbs/garden.jpg',
  start:{yaw:30,pitch:0},map:{x:400,y:340},
  links:[{to:'entrance',yaw:-150},{to:'villa',yaw:60},{to:'executive',yaw:-60},{to:'superior',yaw:130},{to:'double',yaw:-115}],
  info:[{id:'view',yaw:0,pitch:12,title:'Hill outlook',text:'Open view over the hills and tea rows.'}]},
 {id:'villa',title:'Skyline Suite',file:'assets/360/villa.jpg',thumb:'assets/360/thumbs/villa.jpg',room:{type:'villa'},
  start:{yaw:0,pitch:0},map:{x:560,y:200},
  links:[{to:'garden',yaw:180}],
  info:[{id:'tv',yaw:-60,pitch:0,title:'TV',text:'Television in the sitting area.'},
        {id:'view',yaw:60,pitch:5,title:'View',text:'Veranda facing the hills.'},
        {id:'bath',yaw:120,pitch:-3,title:'Bathroom',text:'Attached bathroom with hot water.'}]},
 {id:'executive',title:'Executive Room',file:'assets/360/executive.jpg',bedFiles:{twin:'assets/360/executive-twin.jpg'},thumb:'assets/360/thumbs/executive.jpg',room:{type:'exec'},
  start:{yaw:0,pitch:0},map:{x:620,y:340},
  links:[{to:'garden',yaw:180}],
  info:[{id:'tv',yaw:-60,pitch:0,title:'TV',text:'Television on the wall opposite the bed.'},
        {id:'view',yaw:60,pitch:5,title:'View',text:'Window facing the hillside.'},
        {id:'bath',yaw:120,pitch:-3,title:'Bathroom',text:'Attached bathroom with hot water.'}]},
 {id:'superior',title:'Deluxe Room',file:'assets/360/superior.jpg',thumb:'assets/360/thumbs/superior.jpg',room:{type:'sup'},
  start:{yaw:0,pitch:0},map:{x:520,y:450},
  links:[{to:'garden',yaw:180}],
  info:[{id:'tv',yaw:-60,pitch:0,title:'TV',text:'Television in the room.'},
        {id:'view',yaw:60,pitch:5,title:'View',text:'Window with a garden outlook.'},
        {id:'bath',yaw:120,pitch:-3,title:'Bathroom',text:'Attached bathroom with hot water.'}]},
 {id:'double',title:'Classic Room',file:'assets/360/double.jpg',thumb:'assets/360/thumbs/double.jpg',room:{type:'dbl'},
  start:{yaw:0,pitch:0},map:{x:700,y:440},
  links:[{to:'garden',yaw:180}],
  info:[{id:'tv',yaw:-60,pitch:0,title:'TV',text:'Television in the room.'},
        {id:'view',yaw:60,pitch:5,title:'View',text:'Window with a garden outlook.'},
        {id:'bath',yaw:120,pitch:-3,title:'Bathroom',text:'Attached bathroom with hot water.'}]}
];

/* Amenities: whether each is included or paid is not known, so every line says TBC. */
const AMEN=[['Wi-Fi','To be confirmed'],['Television','To be confirmed'],['Drinking water','To be confirmed'],['Tea and coffee','To be confirmed'],['Attached bathroom, hot water','To be confirmed'],['Towels and toiletries','To be confirmed'],['Heating','To be confirmed'],['Breakfast, per person per night','To be confirmed'],['Bonfire evening, per stay','To be confirmed'],['Airport / station pickup','To be confirmed']];

/* Add-on prices are placeholders, to be confirmed with the hotel. */
const ADDONS={bf:['Breakfast (price to be confirmed)',450,'per person per night'],bon:['Bonfire evening (price to be confirmed)',700,'once per stay'],pick:['Pickup (price to be confirmed)',1800,'once per stay']};

/* RESORT: seven selectable floor sections in one fictional hotel building.
   The GLB is optional; the interactive Three.js model is generated in code.
   Room nodes are named Room_<room number> and are children of their level or villa. */
const RESORT={
 modelFile:'assets/model/seven-pines-grand.glb',
 modelEnabled:false,
 hdriFile:'assets/hdri/sky.hdr',
 hdriEnabled:false,
 dracoDecoderPath:'js/vendor/three/addons/libs/draco/gltf/',
 explodeDistance:3.2,
 views:[
  {id:'arrival',name:'Arrival',position:[50,42,72],target:[0,10,0]},
  {id:'garden',name:'Garden side',position:[0,30,92],target:[0,10,16]},
  {id:'hotel',name:'Hotel front',position:[36,28,46],target:[0,11,-6]}
 ],
 buildings:[
  {id:'level_1',name:'Floor 1 · Garden level',node:'Level_1',kind:'level',level:1,x:0,z:-6,w:22,d:7,color:0xd8c8aa,floors:[['dbl','dbl','dbl','dbl']],roomNos:[['101','102','103','104']]},
  {id:'level_2',name:'Floor 2',node:'Level_2',kind:'level',level:2,x:0,z:-6,w:22,d:7,color:0xe5d7bd,floors:[['dbl','dbl','dbl','dbl']],roomNos:[['201','202','203','204']]},
  {id:'level_3',name:'Floor 3',node:'Level_3',kind:'level',level:3,x:0,z:-6,w:22,d:7,color:0xd8c8aa,floors:[['sup','sup','sup','sup']],roomNos:[['301','302','303','304']]},
  {id:'level_4',name:'Floor 4',node:'Level_4',kind:'level',level:4,x:0,z:-6,w:22,d:7,color:0xe5d7bd,floors:[['sup','sup','sup','sup']],roomNos:[['401','402','403','404']]},
  {id:'level_5',name:'Floor 5',node:'Level_5',kind:'level',level:5,x:0,z:-6,w:22,d:7,color:0xd8c8aa,floors:[['exec','exec','exec','exec']],roomNos:[['501','502','503','504']]},
  {id:'level_6',name:'Floor 6',node:'Level_6',kind:'level',level:6,x:0,z:-6,w:22,d:7,color:0xe5d7bd,floors:[['exec','exec','exec','exec']],roomNos:[['601','602','603','604']]},
  {id:'level_7',name:'Floor 7 · Skyline',node:'Level_7',kind:'level',level:7,x:0,z:-6,w:22,d:7,color:0xcbb996,floors:[['villa','villa','villa','villa']],roomNos:[['701','702','703','704']]}
 ]
};

/* Room numbers are fictional and map directly to the demo availability file. */
RESORT.rooms=[];
RESORT.buildings.forEach(b=>b.floors.forEach((slots,f)=>slots.forEach((type,j)=>{
 const no=b.roomNos[f][j];
 RESORT.rooms.push({
  no,key:b.id+':'+f+':'+j,type,building:b.id,buildingName:b.name,
  floor:b.level || 0,floorName:b.kind==='level'?'Level '+b.level:b.name,slot:j,node:'Room_'+no
 });
})));

/* LIVE LAYER (all optional)
   weather : Open-Meteo (free, no key). Only the coordinates are sent. Set to null to hide the weather line.
   availability : staff-maintained file of blocked dates per room number (see README, "Availability file").
   liveView : HLS (.m3u8) URL of a PUBLIC OUTDOOR camera. Leave '' to hide the Live view button.
              Never point this at a camera inside a room. */
const WEATHER={name:'Ooty',lat:11.41,lon:76.70,tz:'Asia/Kolkata'};
const AVAIL_FILE='js/availability.json';
const LIVE_VIEW='';

window.HOTEL_CONFIG={HOTEL,MEDIA,TOUR,TYPES,BEDTXT,SCENES,AMEN,ADDONS,DETAIL_VIEWS,RESORT,WEATHER,AVAIL_FILE,LIVE_VIEW};
})();
