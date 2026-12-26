export const INITIAL={
 version:2,
 meta:{title:"Квартира № 8 — реконструкция по изображению",source:"IMG_6293.jpeg; координаты из пропорций изображения; дверные полотна 600/700/800 мм и проёмы 710/810/910 мм — проектные ориентиры, не обмер БТИ",address:"Ульяновск",date:"2026-10-30",revision:"2026-12-16",scaleStatus:"estimated-from-image"},
 settings:{wallHeight:2.5,wallThickness:.14,grid:.05,snap:true,dimensions:false,walls:true,furniture:true,labels:true,openings:true,ceiling:false,notes:true,reference:false,cutaway:true},
 // Six inside zones plus balcony. Kitchen and entrance hall are each unions of two rectangles.
 // Internal seams between pieces of the same zone are NOT walls.
 rooms:[
  {id:"r-bedroom",name:"Спальня",x:0,y:0,w:3.02,d:3.43,color:"#f2f0ed"},
  {id:"r-closet",name:"Кладовая",x:0,y:3.43,w:3.02,d:1.51,color:"#eeeae3"},
  {id:"r-living",name:"Гостиная",x:3.02,y:0,w:2.95,d:4.94,color:"#f4f1ec"},
  {id:"r-kitchen",name:"Кухня",zone:"kitchen",x:5.97,y:0,w:3.18,d:1.96,color:"#edf3ec"},
  {id:"r-kitchen-alcove",name:"Кухня · ниша",zone:"kitchen",label:false,x:5.97,y:1.96,w:.88,d:.48,color:"#edf3ec"},
  {id:"r-bath",name:"С/У",x:6.85,y:1.96,w:2.30,d:1.74,color:"#e6eff0"},
  {id:"r-hall-alcove",name:"Прихожая · проход",zone:"hall",label:false,x:5.97,y:2.44,w:.88,d:1.26,color:"#f2eee5"},
  {id:"r-hall",name:"Прихожая",zone:"hall",x:5.97,y:3.70,w:3.18,d:1.24,color:"#f2eee5"},
  {id:"r-balcony",name:"Балкон",kind:"balcony",x:3.02,y:-.72,w:2.95,d:.72,color:"#e5eee8"}
 ],
  openings:[
   // 'at' = center of rough opening along the wall, metres; coordinates from image proportions.
   // Hinge start/end and flip are visual planning hypotheses reconstructed from door arcs.
   {id:"p-entry",kind:"door",axis:"v",coord:9.15,at:4.25,width:.91,leafWidth:.80,hinge:"start",height:2.07,sill:0,flip:false,confidence:"estimated"},
   {id:"p-living-hall",kind:"door",axis:"v",coord:5.97,at:4.33,width:.81,leafWidth:.70,hinge:"end",height:2.07,sill:0,flip:true,confidence:"estimated"},
   {id:"p-living-bedroom",kind:"door",axis:"v",coord:3.02,at:.86,width:.81,leafWidth:.70,hinge:"start",height:2.07,sill:0,flip:false,confidence:"estimated"},
   {id:"p-closet",kind:"door",axis:"h",coord:3.43,at:1.52,width:.71,leafWidth:.60,hinge:"end",height:2.07,sill:0,flip:false,confidence:"estimated"},
   {id:"p-living-kitchen",kind:"door",axis:"v",coord:5.97,at:.88,width:.81,leafWidth:.70,hinge:"start",height:2.07,sill:0,flip:false,confidence:"estimated"},
   {id:"p-bath",kind:"door",axis:"v",coord:6.85,at:3.23,width:.71,leafWidth:.60,hinge:"end",height:2.07,sill:0,flip:true,confidence:"estimated"},
   {id:"p-balcony",kind:"door",axis:"h",coord:0,at:3.72,width:.81,leafWidth:.70,hinge:"start",height:2.07,sill:0,flip:true,confidence:"estimated"},
   {id:"p-win-bedroom",kind:"window",axis:"h",coord:0,at:1.48,width:1.32,height:1.30,sill:.85,confidence:"estimated"},
   {id:"p-win-living",kind:"window",axis:"h",coord:0,at:4.70,width:1.02,height:1.30,sill:.85,confidence:"estimated"},
   {id:"p-win-kitchen",kind:"window",axis:"h",coord:0,at:7.69,width:1.31,height:1.30,sill:.85,confidence:"estimated"}
  ],
 // Image shows kitchen cooking/wash appliances and three sanitary fixtures.
 // No invented sofa/bed placement is imposed on the user.
 objects:[
  {id:"f-stove",type:"stove",x:8.73,y:.64,w:.54,d:.54,h:.86,rotation:0,color:"#b9bfbd",locked:false},
  {id:"f-kitchen-sink",type:"sink",x:8.73,y:1.51,w:.53,d:.44,h:.86,rotation:90,color:"#f0f0ed",locked:false},
  {id:"f-bath",type:"bathtub",x:8.24,y:2.32,w:1.40,d:.67,h:.58,rotation:0,color:"#dde8e7",locked:false},
  {id:"f-bath-sink",type:"sink",x:8.73,y:2.86,w:.45,d:.43,h:.85,rotation:0,color:"#e6ece9",locked:false},
  {id:"f-wc",type:"toilet",x:8.68,y:3.31,w:.42,d:.46,h:.72,rotation:90,color:"#e8ece9",locked:false}
 ],
 annotations:[]
};
