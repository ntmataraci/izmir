import {sfx} from './ses.js';

// Ortak olay ekranı 960 × 540. Her oyun kendi saatini update ile ilerletir.
export function izmirEvents({txt,rr,shoreBackdrop,person}){
  const dark='#112e35', gold='#ffcf71', ivory='#fff5dd', green='#146958';
  function card(g,x,y,w,h,color=dark,r=14){
    g.fillStyle=color;rr(g,x,y,w,h,r);g.fill();
  }
  function label(g,text,x,y,size=22,col=ivory){
    txt(g,text,x,y,size,col,'center',750);
  }
  function line(g,x,y,u,v,color,width=3){
    g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  }
  function circle(g,x,y,r,color){
    g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  }
  function banner(g,left,right){
    card(g,26,20,908,60);
    txt(g,left,52,50,21,ivory,'left',750);
    txt(g,right,908,50,19,gold,'right',750);
  }
  function tapped(inp,x,y,w,h){
    const m=inp.mouse;
    return m.click&&m.x>=x&&m.x<x+w&&m.y>=y&&m.y<y+h;
  }
  function melody(){
    const keys=['A','S','D','F'],notes=['Do','Mi','Sol','La'];
    const sequence=Array.from({length:5},()=>Math.floor(Math.random()*4));
    let length=3,time=-.8,index=0,playing=true,errors=0,lit=-1,shown=-1,flash=0;
    function replay(){
      time=-.85;index=0;playing=true;shown=-1;
    }
    function sound(i){
      lit=i;flash=.39;sfx.note(i);
    }
    return {
      get s(){return {lit:flash>0?lit:-1,playing}},
      title:'Sokak müzisyenine eşlik et',sub:'İzmir sokakları · Kulaktan kulağa',
      hint:'Önce dinle, sonra aynı sırayla A S D F tuşlarına bas veya notalara dokun. Üç hata hakkın var.',
      update(dt,inp){
        time+=dt;flash-=dt;
        if(playing){
          const beat=Math.floor(time/.7);
          if(beat>=length){playing=false;time=0}
          else if(beat>=0&&beat!==shown){shown=beat;sound(sequence[beat])}
          return;
        }
        const i=keys.findIndex((key,j)=>inp.hit.has('Key'+key)||tapped(inp,102+j*192,360,180,136));
        if(i<0&&time<10)return;
        if(i!==sequence[index]){
          if(++errors===3)return {win:false,msg:'Ezgi yarım kaldı. Müzisyen son kıtayı tek başına çaldı.'};
          sfx.lose(.2);replay();return;
        }
        sound(i);index++;
        if(index===length){
          if(length===5)return {win:true,msg:'Son notayı birlikte tutturdunuz. Müzisyen bahşişi seninle paylaştı.'};
          length++;replay();
        }
      },
      draw(g,map){
        if(!map){
        const sky=g.createLinearGradient(0,0,0,540);
        sky.addColorStop(0,'#211c42');sky.addColorStop(1,'#964d44');
        g.fillStyle=sky;g.fillRect(0,0,960,540);
        for(let i=0;i<17;i++){
          const y=95+48*Math.sin(Math.PI*i/16);
          line(g,i*60,y,(i+1)*60,95+48*Math.sin(Math.PI*(i+1)/16),'#242033',3);
          circle(g,i*60,y+5,14,'#ffbd492b');circle(g,i*60,y+5,5,gold);
        }
        }
        banner(g,'Tur '+(length-2)+' / 3  ·  '+(playing?'Dinle':'Sıra sende'), 'Hata '+errors+' / 3'+(playing?'':'    '+Math.ceil(10-time)+' sn'));
        if(!map){
        person(g,144,353,1.35,{shirt:'#368578',pants:'#25303c'});
        circle(g,137,262,25,'#c57b3a');circle(g,162,251,19,'#c57b3a');
        line(g,155,256,236,215,'#673825',13);circle(g,153,255,8,'#372327');
        }
        label(g,playing?(time<0&&errors?'Tekrar dinle':'Yanan notaları aklında tut'):'Ezginin sırasını tekrarla',520,216,27);
        for(let j=0;j<length;j++)circle(g,520+(j-(length-1)/2)*48,292,13,j<(playing?shown+1:index)?gold:'#352737');
        keys.forEach((key,j)=>{
          const x=102+j*192,active=lit===j&&flash>0;
          card(g,x,360,180,136,active?gold:ivory);
          label(g,key,x+90,408,38,dark);label(g,notes[j],x+90,460,21,green);
        });
      }
    };
  }

  function scale(){
    const weights=[25,50,100,200,500],chosen=new Set();
    const targets=[75,150,225,275,325,350,525,575,650,725,775,825];
    const goods=['Badem','Fındık','Antep fıstığı'];
    const orders=goods.map(()=>targets.splice(Math.floor(Math.random()*targets.length),1)[0]);
    let round=0,left=36,wait=0;
    const total=()=>[...chosen].reduce((sum,i)=>sum+weights[i],0);
    return {
      get s(){return {round:Math.min(round,2),chosen,weights,total:total(),order:orders[Math.min(round,2)]}},
      title:'Çarşıda terazinin başına geç',sub:'Karşıyaka · Kuruyemişçi',
      hint:'1–5 tuşlarıyla veya dokunarak ağırlık ekle ve çıkar. Üç siparişi tam tart.',
      update(dt,inp){
        if(wait>0){
          wait-=dt;
          if(wait<=0){round++;chosen.clear()}
          return;
        }
        left-=dt;
        if(left<=0)return {win:false,msg:round+' sipariş hazırdı ama kuyruk uzadı. Usta tezgâhı devraldı.'};
        weights.forEach((w,i)=>{
          if(inp.hit.has('Digit'+(i+1))||inp.hit.has('Numpad'+(i+1))||tapped(inp,55+i*172,402,162,106)){
            if(chosen.has(i))chosen.delete(i);else chosen.add(i);
            sfx.snap(.3);
          }
        });
        if(total()===orders[round]){
          if(round===2)return {win:true,msg:'Üç paket de tam gramında! Usta yevmiyeni verdi.'};
          wait=.7;sfx.coin(.3);
        }
      },
      draw(g,map){
        if(!map){
        g.fillStyle='#eddbc1';g.fillRect(0,0,960,540);
        for(let x=0;x<960;x+=96)card(g,x,0,96,106,x%192?'#a83f2f':ivory,9);
        }
        banner(g,(round+1)+'/3   '+goods[round]+'  ·  '+orders[round]+' g',Math.ceil(left)+' sn');
        const delta=total()-orders[round],tilt=Math.max(-42,Math.min(42,delta*.32));
        if(!map){
        card(g,468,170,24,207,dark);card(g,390,355,180,26,dark);
        line(g,215,168-tilt,745,168+tilt,'#765029',12);circle(g,480,168,17,gold);
        }
        for(const k of [-1,1]){
          const x=480+k*265,y=168+k*tilt;
          if(map){const [a,b]=map(x,y+168);card(g,a-46,b-15,92,30,dark);label(g,(k===1?total():orders[round])+' g',a,b,18);continue}
          for(const d of [-1,1])line(g,x,y,x+d*115,y+117,dark);
          if(k<0)for(let j=0;j<75;j++)circle(g,x+Math.sin(j*2.4)*Math.sqrt(j)*10.6,y+65+j*.63,8,['#b76b36','#7d4726','#829442'][round]);
          else [...chosen].forEach((i,j)=>card(g,x+(j-(chosen.size-1)/2)*39-17,y+79-i*10,34,42+i*10,green,6));
          card(g,x-122,y+114,244,44,'#83562e');
          label(g,(k===1?total():orders[round])+' g',x,y+136);
        }
        const dy=map?-145:0;card(g,348,237+dy,264,54,delta?dark:green);
        label(g,delta?Math.abs(delta)+(delta>0?' g fazla':' g eksik'):'Tamam!',480,264+dy);
        weights.forEach((w,i)=>{
          const x=55+i*172;
          card(g,x,402,162,106,chosen.has(i)?green:dark);
          label(g,(i+1)+'   '+(chosen.has(i)?'−':'+'),x+81,432,18,gold);label(g,w+' g',x+81,475,26);
        });
      }
    };
  }

  function photo(){
    let t=0,success=0,frames=5,freeze=0,good=false,phase=Math.random()*Math.PI*2;
    const position=()=>480+336*Math.sin(phase);
    const range=()=>90-success*18;
    return {
      get s(){return {x:position(),t,freeze,good}},
      title:'Körfezden bir kartpostal',sub:'İskele · Fotoğrafçı',
      hint:'Vapurun bacası iki çizginin arasındayken Boşluk’a bas veya ekrana dokun. Beş pozda üç isabet.',
      update(dt,inp){
        if(freeze>0){
          freeze-=dt;
          if(freeze<=0)phase=frames%2?Math.PI/2:-Math.PI/2;
          return;
        }
        t+=dt;phase+=dt*(1.02+success*.23);
        if(t>=26)return {win:false,msg:'Güneş battı. Fotoğrafçı son vapuru kaçırdı.'};
        if(!inp.hit.has('Space')&&!inp.mouse.click)return;
        frames--;freeze=.6;sfx.snap();
        good=Math.abs(position()-480)<=range();
        if(good&&++success===3)return {win:true,msg:'Üç kare de kartpostallık! Fotoğrafçı baskı ücretinden pay verdi.'};
        if(success+frames<3)return {win:false,msg:'Yeterli poz kalmadı. Bu sefer martılar daha güzel çıktı.'};
      },
      draw(g,map){
        if(!map){
        shoreBackdrop(g,0,520);
        circle(g,706,158,46,'#fff3bc');
        const x=position(),y=357+3*Math.sin(4*t);
        card(g,x-82,y-28,164,51,ivory,5);
        card(g,x-48,y-49,96,24,ivory,4);
        card(g,x-12,y-90,24,42,'#c64530',3);
        card(g,x-14,y-91,28,11,dark,2);
        for(let i=-4;i<=4;i++)card(g,x+16*i-6,y-18,12,15,'#214455',2);
        card(g,x-95,y+9,190,24,dark,12);
        for(let j=0;j<4;j++)line(g,x-75+j*7,y+32+j*6,x+72-j*12,y+32+j*6,'#f7f5dcaa',3);
        }
        const color=freeze>0?(good?'#79ffb3':'#ff705c'):ivory;
        for(const k of [-1,1]){
          const u=480+k*(freeze>0&&good?range()+18:range());
          line(g,u,194,u,416,dark,7);line(g,u,194,u,416,color,3);
        }
        banner(g,'İsabet '+success+' / 3     ·     Kalan poz '+frames,Math.ceil(26-t)+' sn');
        card(g,270,446,420,66);
        label(g,freeze>0?(good?'Harika kare!':'Kadraj dışı'):'BOŞLUK   ·   Fotoğraf çek',480,479,22,gold);
      }
    };
  }
  return {
    ezgi:{where:'muzik',chance:.20,title:'Bir şarkı da beraber!',call:'Sokak müzisyeni sesleniyor. “Çaldığım ezgiyi tekrar et, bahşişi bölüşelim!”',
      make:melody,reward:win=>win?[{fame:60},{money:150}]:[]},
    terazi:{where:'carsi',chance:.12,title:'Kuruyemişçide sıra var',call:'“Badem, fındık, fıstık… Ben paketleyeyim, sen şu üç siparişi tartar mısın?”',
      make:scale,reward:win=>win?[{fame:45},{money:200}]:[{fame:-10}]},
    kadraj:{where:'iskele',chance:.12,title:'Son beş poz',call:'İskeledeki fotoğrafçı kartpostal için üç vapur fotoğrafı istiyor. Filminde beş poz kalmış.',
      make:photo,reward:win=>win?[{fame:35},{money:125}]:[]}
  };
}
