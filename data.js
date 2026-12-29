// paino = todennäköisyys prosentteina, kun monsteri kohdataan
const HARVINAISUUDET = {
  common:    {nimi:'Common',    paino:55,  hp:30,  nappaus:.60, raha:10,  xp:10,  vari:'#9aa0a6'},
  uncommon:  {nimi:'Uncommon',  paino:25,  hp:45,  nappaus:.45, raha:20,  xp:20,  vari:'#3fa34d'},
  rare:      {nimi:'Rare',      paino:12,  hp:65,  nappaus:.30, raha:45,  xp:45,  vari:'#2f7de1'},
  epic:      {nimi:'Epic',      paino:5.5, hp:90,  nappaus:.18, raha:100, xp:100, vari:'#9b4dca'},
  legendary: {nimi:'Legendary', paino:2,   hp:130, nappaus:.09, raha:250, xp:250, vari:'#f08c00'},
  mythic:    {nimi:'Kaikista harvinaisin', paino:.5, hp:180, nappaus:.04, raha:800, xp:700, vari:'#e8305a'}
};
// kohtaaminen = kerroin, onni = lisää harvinaisten painoa
const ALUEET = {
  niitty:{nimi:'Niitty',  maa:'#8fce5a', puska:'#4f9a3a', kohtaaminen:1,   onni:1},
  metsa: {nimi:'Metsä',   maa:'#4f9161', puska:'#27603c', kohtaaminen:1.5, onni:1.3},
  hiekka:{nimi:'Aavikko', maa:'#e8cf86', puska:'#b39a48', kohtaaminen:.7,  onni:1.6},
  lumi:  {nimi:'Lumimaa', maa:'#e6f1f5', puska:'#9cc3cf', kohtaaminen:.9,  onni:2}
};
const MONSTERIT = [
  ['Pulleri','common'],['Lehtiö','common'],['Kivinaks','common'],
  ['Sammakki','uncommon'],['Tuhkaturri','uncommon'],
  ['Kipinäkettu','rare'],['Jäänirhi','rare'],
  ['Myrskymöykky','epic'],['Varjosarvi','epic'],
  ['Aurinkokotka','legendary'],['Syvyyskäärme','legendary'],
  ['Tähtisikiö','mythic']
].map(([nimi,h],i)=>({id:i,nimi,h}));
const VARUSTEET = {
  kengat:{nimi:'Kengät',  kuvaus:'Nopeampi liike',       hinta:80},
  keppi: {nimi:'Keppi',   kuvaus:'Enemmän vahinkoa',     hinta:100},
  verkko:{nimi:'Pallot',  kuvaus:'Parempi nappaus',      hinta:120},
  tutka: {nimi:'Tutka',   kuvaus:'Enemmän harvinaisia',  hinta:150}
};
