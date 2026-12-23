'use strict';
function nightfallRules(){
const first=['Antonio Belpaese','Imelda Belpaese','Pasqualina Belpaese','Gennaro Belpaese'];
const castle='Ode to Castlevania',emerald='Emerald Diorama',moon='Mt. Moonspell',manor='Red Moon Manor';
// Locations implicit in the English descriptions, indexed by achievement, never by suggested run.
const places={};
function at(stage,...ids){for(const id of ids)places[id]=stage}
at('Mad Forest',4879,1540);at('Inlaid Library',282,1048,1565,527);
at('Dairy Plant',532,1049,776,2585);at('Gallo Tower',774,778,783,787,1298);
at('Cappella Magna',1043,1050,1051);at('Green Acres',799,2591);
at('Moongolow',1027,1031,4376,4865,5377);at('The Bone Zone',1280);
at('Boss Rash',1801,4884);at('Eudaimonia M.',1294,1295,1296);
at('Bat Country',1541,1542);at('Astral Stair',1566,1567,1792);at('Tiny Bridge',1795);
at('Laborratory',1813,1814);at('Room 1665',1819,1820);
at('The Lycaeum',4876,4878,4885);at('Biggus Discus',4889,4891,4892,5376);
at(moon,1299,1311,1536,1538,1793,3097);at(manor,3099,3334,3338,3339,3340,3341,3344,3345);
at('Lake Foscari',1544,1553,1561,1563,1794);at('Abyss Foscari',1554,1555,1562,1564);
at('Polus Replica',3072,3088,3090,3091);at('Neo Galuga',3346,3586,3589,3592,3595,3598,3599);
at('Hectic Highway',3355);
at(castle,3601,3602,3603,3604,3606,3607,3611,3612,3613,3615,3845,3846,3852,3853,3854,3855,3856,3857,4126,4127,4352,4353,4373,4374,4375);
at(emerald,4377,4620,4629,4630,4631,4632,4633,4634,4635,4638,4639,4864);
const people={
 1286:['Iguana Gallo Valletto','Divano Thelma'],1553:['Keitha Muort'],1554:['Maruto Cuts'],1555:['Eleanor Uziron'],1564:['Eleanor Uziron'],
 2566:['Iguana Gallo Valletto','Divano Thelma','Ghost Lino','Megalo Menya Moonspell'],
 2590:["Zi'Appunta Belpaese"],2591:['Megalo Menya Moonspell'],3098:['Miang Moonspell'],3333:['Sargon'],3335:['Nameless Fool'],3343:["Baal'Thasar"],
 3843:['Shanoa','Juste Belmont'],4127:['Richter Belmont'],4632:['Bonnie Blair','Formina Franklyn'],
 4636:['Diva No. 5'],4637:['Diva No. 5'],4882:['Big Troubler'],4883:['Para Kooleo'],4890:['Amberborne'],4895:['Cannone Ladonna']
};
const gearOverride={
 282:['Stone Mask'],1037:["Torrona's Box"],1536:['Night Sword'],1553:['Millionaire'],1554:['Legionnaire'],1555:['SpellStrom'],1564:['SpellStrom'],
 2564:['Parm Aegis'],2580:["Karoma's Mana"],3097:['Pearl magatama'],3098:['Pearl magatama','Argent Flow'],
 3333:['Velvet Dodecahedron','FireStall'],3334:['Descent Into Misery'],3340:['108 Bocce'],3343:['Velvet Dodecahedron','Damnation'],
 4636:['Twin Dragon'],4637:['Super Missile'],4881:['Penshin Fatcha'],4882:['Game Killer'],4883:['Penshin Fatcha'],4894:['Carnagon Heart']
};
const gates={
 1032:[1031],1033:[1031],1050:[1031],1051:[1031],1292:[1032,1033],1293:[532,774,778,799,1027,1031,1048,1049,1050,1280],
 1294:[1293],1295:[1293],1296:[1294,1295],1555:[1554],1564:[1554],1820:[1818],2567:[2566],
 772:[540],777:[772],798:[777],1030:[798],1046:[1030],
 1282:[1292],4636:[4615],4890:[1819],4895:[1819],5377:[1294,1819],
 3602:[3852],3607:[3853],3615:[3854],3845:[4127],3846:[4127],3856:[4127],3857:[4127],
 3847:[3601],3848:[280],3849:[280],3850:[280],3851:[280],
 4126:[4127],4127:[3855],4352:[4127],4372:[3847,3848,3849,3850,3851],
 4882:[778,1051,4878],4884:[1567,1806]
};
const normal=[278,279,531,773,1042],hyper={537:1,517:2,788:3,1025:4,1052:5};
const choice={4636:'Twin Dragon',4637:'Super Missile'};
const techs={
 "Fleuret": "Crystalline Carve",
 "Dress Sword": "Shocking Rush",
 "Espada Ropera": "Mega Thrust",
 "Town Sword": "Swallow Slice",
 "Lordstar": "Airwave",
 "Dayblade": "Life Sprinkler",
 "Splashers": "Dual Whirlwind",
 "Pursuant Blades": "Dual Torrent",
 "Flamberge": "Bull Crush",
 "Zweihander": "Absetzen",
 "Galatyn": "Vandalize",
 "Punch": "Raksha",
 "Pressure Point": "Shenlong Firefist",
 "Gilded Hand": "Guanyin",
 "Kick": "Thunder Kick",
 "Triangle Kick": "Triple Dragon",
 "Saber Machine Gun": "Shockwave",
 "Hecaton Machine Gun": "Bombarding Fire",
 "Divergence": "Sunlight Shower",
 "Super Missile": "Ballistic Missiles",
 "Hydra Cannon": "Artificial Hailstorm",
 "Hyperion Bazooka": "Cosmic Rave",
 "Eagle Gun": "Falconfire",
 "Pendragon": "Bounding Shot",
 "Khukuri": "Moonfall Slash",
 "Jetstream": "Kaleidoscope",
 "Twin Dragon": "Gravedigger",
 "Gekkabijin": "Scattered Petals",
 "Bullova": "Hell's Fury",
 "Falconwind": "Reverse Delta",
 "Sanguine Star": "Blood Rage",
 "Blood Chalice": "Scarlet Harbinger",
 "Glaive": "Divine Lancer",
 "Feather Spear": "Stardust",
 "Lohengrin": "Triumvirate"
};
const collection=new Set([540,772,777,798,1030,1046,1282,1292,1293,1818,4372,...Object.keys(hyper).map(Number)]);
const totals=new Set([269,270,275,276,518,520,527,776,787,1043,1311,1561,1562,1796,1802,1807,1809,1814,2563,2578,2588,3088,3335,3338,3586,3589,3592,3602,3607,3615,4877,4886,4893,4895]);
const standalone=new Set([1294,1295,1296,2566,2591,3085,3335,4864,4882,4884,5377]);
const banishes=new Set([1297,1543,1815,2569]);
const survival31=new Set([797,1029,1035,1045]);
const pairedRelic={783:778,1820:1819};
const sanctuary='XX - Silent Old Sanctuary';
const fishForms=['Tonno Subito','Tonnado',"Tonn'omoto","Tonn'oddeeo",'Tonne','Unsurpassed'];
// Floors and gifts are alternate acquisition paths. They never enter the level-up pool.
const floor={
 'Stone Mask':'Inlaid Library','Night Sword':moon,'Pearl magatama':moon,'Descent Into Misery':manor,
 'Glass Fandango':'Whiteout',Phas3r:'Space 54','Santa Javelin':'Laborratory','Parm Aegis':'The Coop',
 "Karoma's Mana":'Westwoods','Magi-Stone':'Westwoods','Lifesign Scan':'Polus Replica',
 'Mart-Hello':'Biggus Discus','Penshin Fatcha':'The Lycaeum','Rock Riot':castle,'Gale Force':castle,
 'Ice Fang':castle,'Raging Fire':castle,Fulgur:castle,Shuriken:castle,Discus:castle,'Curved Knife':castle,
 'Keremet Bubbles':castle,Refectio:castle,Hex:castle,
 'Emerald Rapture':emerald,Glaive:emerald,Flamberge:emerald,Bullova:emerald,Khukuri:emerald
};
const lateCastle=new Set(['Keremet Bubbles','Refectio','Hex']);
const gifts={
 'Eleanor Uziron':['SpellStream','SpellStrike'],Spiritoso:['LunarSight','LunarBight'],Gekkojin:['LunarSight','LunarBight'],
 Sargon:['FireBall','FireWall'],Cornell:['Sinestro Custos','Centralis Custos'],Barlowe:['Dominus Hatred','Dominus Agony']
};
const skins={'Tsunanori Mido':['Splashers'],'Bonnie Blair':['Kick'],'Formina Franklyn':['Eagle Gun'],'Diva No. 5':['Twin Dragon'],Siugnas:['Sanguine Star']};
const skinGate={Splashers:4379,Kick:4383,'Eagle Gun':4611,'Twin Dragon':4615,'Sanguine Star':4622};
const specialFloor=new Set(['Silver Ring','Gold Ring','Metaglio Left','Metaglio Right']);
// Source requirements are alternatives. These describe how a build can
// reach a pickup, independently of which goals make a run worthwhile.
const restrictedDrops={
 'Emerald Rapture':{method:'Boss drop',gate:4864,stage:emerald,providers:[
  {char:'Je-Ne-Viv',unlock:1560,reason:'Destroy the edge of the Junction platform'},
  {char:'Diva No. 5',unlock:4639,skin:'Paradox',reason:'Fly off the Junction platform'}
 ]}
};
const stageHyper=[...normal,4373,4629];
const modes={
 4638:{Inverse:false},4864:{Inverse:false},
 4884:{'Random Level Ups':true,'Random Events':true,Endless:false},
 4882:{Arcanas:true},2591:{Endless:false},2566:{Endless:false},3843:{Endless:false}
};
const starterLabels={'Diva No. 5':{'Twin Dragon':'Virginia','Super Missile':'Retro Pod'}};
const bosses={4630:'Miyako City',4631:'Witchdom Pulchra',4632:'Grelon',4633:'Avalon',4634:'Yomi',4635:'Providence'};
const movementGoals=new Map(Object.entries(restrictedDrops).map(([name,rule])=>[rule.gate,{name,...rule}]));
return {first,castle,emerald,moon,manor,places,people,gearOverride,gates,normal,hyper,choice,techs,collection,totals,standalone,banishes,survival31,pairedRelic,sanctuary,fishForms,floor,lateCastle,gifts,skins,skinGate,specialFloor,restrictedDrops,stageHyper,modes,starterLabels,bosses,movementGoals};
}
if(typeof module!=='undefined')module.exports=nightfallRules;
