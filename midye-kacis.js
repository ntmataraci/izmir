// Yalnızca tezgâhta yeni sipariş başlarken bir kez çağrılır.
export const mafiaRoll=(random=Math.random)=>random()<.10;

export function mafiaGame({shoreBackdrop,person,txt,rr},random=Math.random){
  const runnerX=336, laneY=i=>287+99*i;
  let lane=1,y=laneY(1),lead=9,passed=0,scroll=0,flash=0;
  let ready=2.8,previous=1;
  const gates=[];
  // İki kapalı şerit, bir açık şerit. Sonraki geçit daima farklı.
  for(let i=0;i<10;i++){
    previous=(previous+1+Math.floor(random()*2))%3;
    gates.push({safe:previous,x:850+i*620});
  }
  const box=(g,x,y,w,h,col,r=8)=>{g.fillStyle=col;rr(g,x,y,w,h,r);g.fill()};
  return {
    get s(){return {gates,scroll,runnerX,lane:(y-287)/99,lead,passed,ready,flash}},
    title:'Midye mafyası',sub:'Sahil · Üç kişi peşinde!',
    hint:'A / D veya W / S ile şerit değiştir ya da yola dokun. Yeşil geçitlerden kaç. Yakalanırsan cüzdan sıfırlanır.',
    // Otomatik oyuncu: sıradaki geçidin açık şeridine geçer.
    bot(inp){
      const gate=gates[passed];if(!gate||gate.x-(scroll+runnerX)>520)return;
      if(gate.safe<lane)inp.hit.add('KeyW');else if(gate.safe>lane)inp.hit.add('KeyS');
    },
    update(dt,inp){
      if(inp.hit.has('KeyW')||inp.hit.has('ArrowUp')||inp.hit.has('KeyA')||inp.hit.has('ArrowLeft'))lane=Math.max(0,lane-1);
      if(inp.hit.has('KeyS')||inp.hit.has('ArrowDown')||inp.hit.has('KeyD')||inp.hit.has('ArrowRight'))lane=Math.min(2,lane+1);
      if(inp.mouse.click)lane=Math.max(0,Math.min(2,Math.round((inp.mouse.y-287)/99)));
      y+=Math.sign(laneY(lane)-y)*Math.min(Math.abs(laneY(lane)-y),720*dt);
      if(ready>0){ready-=dt;return}
      flash=Math.max(0,flash-dt);
      scroll+=dt*(310+passed*12);
      const gate=gates[passed];
      if(scroll+runnerX>=gate.x){
        if(Math.abs(y-laneY(gate.safe))>40){
          lead-=4;flash=.48;
          if(lead<=0)return {win:false,msg:'Üçlü yolunu kesti. Cüzdanın sıfırlandı. Tezgâhtaki siparişin seni bekliyor.'};
        }else lead=Math.min(10,lead+.5);
        if(++passed===gates.length)return {win:true,msg:'Kalabalığa karışıp izini kaybettirdin. Aynı siparişe devam edebilirsin.'};
      }
    },
    draw(g,map){
      if(!map){
      shoreBackdrop(g,scroll,280);
      box(g,0,236,960,304,'#cabca3',0);
      for(let i=0;i<3;i++){
        const base=laneY(i);
        if(i===lane)box(g,0,base-48,960,96,'#fff4c957',0);
        for(let x=-(scroll%88);x<960;x+=88)box(g,x,base+47,54,4,'#fff7dd',1);
      }
      const ph=scroll/24;
      for(let i=0;i<3;i++){
        const x=runnerX-32-Math.max(0,lead)*19-i*34;
        person(g,x,laneY(i),.7,{run:true,phase:ph+i,shirt:['#392e39','#8e3331','#242f40'][i],pants:'#232430',glasses:true,hat:'#242425'});
      }
      for(const gate of gates){
        const x=gate.x-scroll;
        if(x < -60 || x > 1020)continue;
        for(let i=0;i<3;i++){
          const base=laneY(i);
          if(i===gate.safe){
            box(g,x-36,base-27,72,37,'#146450');
            txt(g,'GEÇ',x,base-8,17,'#fff9d6','center',850);
          }else{
            box(g,x-38,base-45,76,54,'#79432a',4);
            for(let j=0;j<3;j++)box(g,x-35,base-42+16*j,70,13,'#c57b3d',2);
            txt(g,'×',x,base-20,34,'#fff','center',900);
          }
        }
      }
      person(g,runnerX,y,.82,{run:true,phase:ph,shirt:'#15735b',stripe:'#ecf2d3',pants:'#243441',hat:'#fff6da'});
      box(g,runnerX-25,y-188,50,26,'#125244');
      txt(g,'SEN',runnerX,y-175,14,'#fff','center',800);
      }
      box(g,22,15,916,54,'#102e34');
      txt(g,'Midye mafyası    •    '+passed+' / 10 geçit',45,42,20,'#fff','left',750);
      txt(g,'Mesafe  '+Math.max(0,lead).toLocaleString('tr-TR')+' m',905,42,19,'#ffdd81','right',750);
      box(g,596,35,155,14,'#395255');
      box(g,596,35,Math.max(1,lead*15.5),14,lead<=4?'#ff735a':'#68dbac');
      if(ready>0||flash>0){
        box(g,399,90,538,83,ready>0?'#153b40':'#882f29');
        txt(g,ready>0?'Üç kişi peşinde!   '+Math.ceil(ready):'Kasaya takıldın!   −4 m',668,115,22,'#ffde83','center',800);
        txt(g,ready>0?'Yakalanır veya vazgeçersen cüzdanın sıfırlanır.':'Yeşil geçide yönel!',668,148,17,'#fff','center');
      }
    }
  };
}
