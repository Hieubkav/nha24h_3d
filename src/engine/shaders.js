export const vertexShader = `#version 300 es
precision highp float;
layout(location=0)in vec3 a;
layout(location=1)in vec3 n;
layout(location=2)in vec3 center;
layout(location=3)in vec3 ax;
layout(location=4)in vec3 ay;
layout(location=5)in vec3 az;
layout(location=6)in vec3 color;
layout(location=7)in vec2 kind;
uniform vec3 eye,rt,up,fw;
uniform vec2 lens;
out vec3 P,N,C,Q;
flat out int M;
flat out float intensity;
void main(){
 M=int(kind.x+.5);C=color;Q=a;intensity=kind.y;
 vec3 sc=vec3(max(.00001,dot(ax,ax)),max(.00001,dot(ay,ay)),max(.00001,dot(az,az)));
 mat3 R=mat3(ax,ay,az);
 vec3 pt=a;
 if(M!=13)pt.xz*=mix(1.,kind.y,a.y+.5);
 if(M==27||M==94)pt.xy*=mix(.016,1.,pt.z+.5);
 P=center+R*pt;
 N=normalize(R*(n/sc));
 if(M==13)P=center+rt*length(ax)*a.x+up*length(ay)*a.y;
 vec3 v=P-eye;
 float depth=dot(v,fw);
 gl_Position=vec4(dot(v,rt)*lens.x,dot(v,up)*lens.y,depth*1.00036-.06003,depth);
}
`;

export const fragmentShader = `#version 300 es
precision highp float;
precision highp int;
in vec3 P,N,C,Q;
flat in int M;
flat in float intensity;
uniform vec3 eye;
uniform sampler2D floorMap,grit,printMap,labelsMap,baristaMap,screenMap;
uniform vec4 state;
uniform vec3 zones;
out vec4 frag;
float moddist(float x,float n){return abs(mod(x+.5*n,n)-.5*n);}
float grain(vec2 p){return texture(grit,p).r-.5;}
float fog(float d){return 1.-exp(-.0038*max(0.,d-4.));}
float g(float x){return exp(-x*x);}
float gridline(float d,float w,float fw){return 1.-smoothstep(w,w+max(fw,.0001),d);}
void main(){
 vec3 v=normalize(eye-P),n=normalize(N);
 float d=length(eye-P);
 if(dot(n,v)<0.)n=-n;
 float f=clamp(1.-dot(n,v),0.,1.);
 vec3 re=reflect(-v,n);vec3 outcol=C;
 if(M==13){
   float u=length(Q.xy)*2.;
   float h=max(0.,.15*exp(-u*4.)+.54*exp(-u*u*16.)+.53*exp(-u*u*76.)-.003);
   frag=vec4(C,h*intensity);return;
 }
 if(M==9){frag=vec4(C,1);return;}
 if(M==30){
   vec2 st=clamp(vec2(.5+Q.x,.5-Q.y),.01,.99);
   vec4 artwork=texture(labelsMap,.75+.25*st);
   frag=vec4(mix(vec3(.79,.54,.22),artwork.rgb,artwork.a),1.);return;
 }
 if(M>=83 && M<=88){
   float arc=atan(Q.x,-Q.z);
   vec2 st=clamp(vec2(.5+arc*.41,.5-Q.y),.012,.988);
   vec4 texel=texture(labelsMap,(vec2(float(M-83),6.5)+st)*.125);
   vec3 shade=mix(C,texel.rgb,texel.a*(1.-smoothstep(1.08,1.48,abs(arc))));
   frag=vec4(shade*(.636+.34*abs(dot(n,v))+.15*abs(n.y)),1);return;
 }
 if(M>=89 && M<=92){
   vec3 L=normalize(vec3(.35,.78,-.52));
   float ndl=dot(n,L),wrap=clamp((ndl+.62)/1.62,0.,1.);
   vec3 base=C;
   if(M==89){
     float az=atan(Q.x,Q.z);
     float fm=smoothstep(1.25,.72,abs(az));
     vec2 fuv=vec2(.25-clamp(az/1.55,-.24,.24),clamp(.50-Q.y*.92,.02,.98));
     base=mix(C,texture(baristaMap,fuv).rgb,fm);
   }else if(M==90){
     float fa=smoothstep(-.06,.16,Q.z);
     vec2 auv=vec2(.75-clamp(Q.x*.98,-.24,.24),clamp(.50-Q.y*.98,.01,.99));
     base=mix(C,texture(baristaMap,auv).rgb,fa)*(1.+.05*grain(Q.xy*14.));
   }
   vec3 lit=base*(.62+.40*wrap)*vec3(1.02,.99,.96);
   if(M==89||M==91){
     lit+=vec3(.085,.028,.016)*wrap*(1.-wrap)*4.;
     lit+=vec3(.042,.036,.032)*pow(max(0.,dot(re,L)),14.)+vec3(.032,.026,.024)*f*f;
   }else if(M==92){
     float aniso=pow(max(0.,1.-abs(dot(n,normalize(vec3(.18,.92,-.34))))),5.);
     lit=base*(.48+.52*wrap)+vec3(.14,.11,.10)*aniso+vec3(.045,.038,.035)*f*f;
   }else{
     lit+=vec3(.025,.022,.02)*f*f;
   }
   frag=vec4(mix(lit,vec3(.35,.32,.29),fog(d)),1.);return;
 }
 if(M==29||M==95){float off=M==95?state.w:state.y;frag=vec4(C*(1.-off*.94),1);return;}
 if(M==26||M==93){
   float off=M==93?state.w:state.y;
   vec2 suv=vec2(clamp(.5+Q.x,.004,.996),M==93?clamp(.5+(.5-Q.y)*.5,.504,.996):clamp((.5-Q.y)*.5,.004,.496));
   vec3 img=texture(screenMap,suv).rgb;
   img=img*1.04+.012*grain(P.xy*2.5);
   frag=vec4(mix(img,vec3(.36,.35,.33),off),1);return;
 }
 if(M==27||M==94){float off=M==94?state.w:state.y;frag=vec4(C,.044*(1.-off)*(.65-Q.z)*smoothstep(.16,1.,d));return;}
 if(M>=32){
   vec2 cell=vec2(float((M-32)%4),float((M-32)/4));
   vec2 uv=(cell+clamp(vec2(.5+Q.x,.5-Q.y),vec2(.009,.029),vec2(.991,.971)))/vec2(4.,16.);
   vec3 t=texture(labelsMap,uv).rgb;
   frag=vec4(t,1);return;
 }
 if(M==23){frag=vec4(C*(.94+grain(Q.xy*.6)*.162+f*.155),1);return;}
 if(M==24){
   vec3 sd=normalize(-v);
   vec3 sky=mix(vec3(.13,.22,.40),vec3(.018,.045,.125),smoothstep(.0,.58,sd.y));
   vec2 sgrid=floor(vec2(atan(sd.x,sd.z)*92.,asin(clamp(sd.y,-1.,1.))*92.));
   float sh=fract(sin(dot(sgrid,vec2(127.1,311.7)))*43758.5453);
   if(sd.y>.04&&sh>.985)sky+=vec3(.92,.95,1.)*smoothstep(.985,1.,sh)*.85;
   vec3 mB=normalize(vec3(.24,.47,.85)),mF=normalize(vec3(-.24,.47,-.85));
   for(int mi=0;mi<2;mi++){
     vec3 md=mi==0?mB:mF;
     float ca=dot(sd,md),ang=acos(clamp(ca,-1.,1.));
     float mr=.145;
     sky+=vec3(.55,.62,.82)*exp(-ang*4.8)*.36+vec3(.98,.94,.82)*exp(-ang*14.)*.42;
     if(ang<mr){
       vec3 rightM=normalize(cross(vec3(0.,1.,0.),md)),upM=cross(md,rightM);
       vec2 muv=vec2(dot(sd-md,rightM),dot(sd-md,upM))/mr;
       float limb=sqrt(max(0.,1.-dot(muv,muv)));
       float crater=grain(muv*2.6+.4)*.22+grain(muv*6.2+.15)*.11;
       vec3 mcol=vec3(.99,.96,.86)*(.86+.18*limb-crater);
       sky=mix(sky,mcol,smoothstep(mr,mr-.005,ang));
     }
   }
   frag=vec4(sky,1);return;
 }
 if(M==25){frag=vec4(C*(1.-state.x),1);return;}
 if(M==28){
   if(state.z<.5 || d>2.51)discard;
   frag=vec4(vec3(.78,.937,1.),.768);return;
 }
 if(M>=20 && M<=22){
   vec2 uv=vec2(Q.x+.5,.5-Q.y);
   if(M==20)uv.y=uv.y*.231;
   else if(M==21)uv.y=.25+uv.y*.663;
   else uv.y=.922+uv.y*.077;
   frag=vec4(texture(printMap,uv).rgb,1);return;
 }
 if(M==10){
   float shine=smoothstep(.68,1.,abs(re.y));
   frag=vec4(C,.042+.24*f*f+.06*shine);return;
 }
 if(M==11){
   float glint=pow(max(0.,dot(re,normalize(vec3(.43,.79,-.46)))),68.)+pow(max(0.,dot(re,normalize(vec3(-.62,.64,.51)))),93.);
   float specs=pow(max(0.,cos(19.*re.x)*cos(23.*re.y)),13.);
   float glow=pow(1.-f,9.);
   frag=vec4(mix(C,vec3(1.,.947,.741),min(1.,glint+specs+glow)),.36+.52*f*f+.55*glint+.45*glow+.34*specs);return;
 }
 float x=P.x,y=P.y,z=P.z;
 bool upper=x<-1.425&&x> -8.24&&z>25.24&&z<45.46&&y>=3.214;
 float yy=upper?y-3.24:y;
 bool inside=z>-.07&&z<66.85,garage=z<0.&&z>-44.14;
 float high=(upper?3.56:(x<-1.425&&z>25.2&&z<45.46&&y<3.18?3.02:6.8));
 vec2 uv=abs(n.y)>.62?P.xz:abs(n.x)>.60?P.zy:P.xy;
 float textureV=grain(uv*.021)*.078+grain(uv*.077)*.071+grain(uv*.466)*.092;
 float l=abs(n.x)>.6?z:x;
 if(abs(n.y)>.7)l=z;
 float sy=clamp(yy,0.,high);
 float strip=moddist(z-1.,2.45);
 float beamLight=g(moddist(z-4.0,4.45)/.918);
 float hpool=g((x+.8)/3.28)*g((z-22.28)/2.77)+g((x-3.33)/3.1)*g((z-2.67)/2.57)+.62*g(x/2.9)*g((z-46.84)/1.81);
 float strength=.64+.28*max(0.,n.y)+.059*dot(n,normalize(vec3(.75,.3,-.31)))+.087*g(strip/.787);
 vec3 sun=vec3(1.035,1.,.957);
 float spec=.0;
 float w1=1.-smoothstep(20.5,23.5,z),w3=smoothstep(44.5,47.5,z),w2=clamp(1.-w1-w3,0.,1.);
 float zl=inside?(w1*zones.x+w2*zones.y+w3*zones.z):1.;
 if(inside){
   strength*=mix(.24,1.,zl);
   float lamp=0.;
   if(upper)lamp=g((abs(x+3.65)-.473)/.46)*g(moddist(z-27.24,1.02)/.397);
   else if(z>2.41&&z<15.92)lamp=g((x+1.55)/.46)*g(moddist(z-3.00,1.02)/.372);
   else if(z>25.89&&z<44.5)lamp=g((x+7.604)/.461)*g(moddist(z-26.467,1.02)/.369);
   lamp*=g((yy-.858)/.53);
   strength+=lamp*.329;
   sun+=vec3(.14,.053,-.032)*hpool+vec3(.155,.045,-.03)*lamp;
   if(x< -4.45&&z>2.35&&z<15.65){
     strength+=.26;sun*=vec3(1.06,1.03,.98);
   }
   if(x< -8.13&&z>19.7&&z<28.7&&y<3.05){
     strength+=.22;sun*=vec3(1.06,1.03,.96);
   }
   if(x>7.98&&z<60.48){
     float spread=max(.23,(6.87-y)*.37);
     strength+=.48*g(moddist(z-1.,2.45)/spread)*g((y-4.13)/2.24)+.12*beamLight;
     strength-=.26*g((y-2.625)/.447)*g(moddist(z-4.,4.45)/.51);
   }
   if(upper&&x< -8.064){
     strength+=1.042*g(moddist(z-26.58,1.03)/max(.18,(3.41-yy)*.37))*g((yy-2.12)/.884);
     sun+=vec3(.107,.035,-.025);
   }
   if(y<2.84&&z>60.32&&x>1.72)strength+=.117*g((x-3.9)*.7);
   if(y<.27||upper&&yy<.27)strength*=.72+.28*smoothstep(.0,.275,yy);
 }else if(garage){
   strength*=.87;
   sun*=vec3(.972,1.005,1.045);
   if(abs(x)>11.37){
     float t=g(moddist(z+22.,1.607)/max(.146,(3.81-y)*.19))*g((y-2.84)/1.176);
     strength+=t*1.18;
   }
   strength+=.12*g((abs(x)-2.94)/1.2);
   if(x<.2&&z> -4.62){strength+=.196+.314*g(moddist(x+6.985,1.039)/.409)*g((y-1.741)/1.39);sun*=vec3(1.149,1.051,.919);}
 }
 if(garage&&x>.2&&z> -4.51){strength+=.148;sun*=vec3(1.091,1.043,.925);}
 if(garage&&x>4.12&&z< -4.52&&z> -11.45&&y<3.05){strength+=.32;sun*=vec3(1.08,1.03,.95);}
 if(!inside&&!garage){
   strength*=.824; sun=vec3(.853,.931,1.15);strength+=.31*g((z+74.)/2.34)+.26*g((z+60.)/4.872)+.22*g((z-70.5)/4.2);
 }
 float rim=(.012+.039*f*f)*abs(n.y+.16);
 if(M==1){
   float t=l/.053;
   float fr=fract(t);
   float aa=clamp(fwidth(t),.002,1.);
   float slot=1.-smoothstep(.054,.096+aa*.43,abs(fr-.5));
   outcol*=mix(1.07-.756*slot+.211*g((fr-.31)*16.),.963,smoothstep(.145,.96,aa));
   outcol*=1.+.42*textureV;
   if(inside&&n.y<.6)outcol+=vec3(.033,.029,.024)*beamLight;
 }else if(M==2||M==7||M==18){
   vec2 div=abs(n.y)>.65?P.xz:(abs(n.x)>.65?P.zy:P.xy);
   float size=M==18?.367:M==2?.95:.938;
   vec2 b=abs(fract(div/size+.5)-.5)*size;vec2 fw=fwidth(div);
   float line=max(gridline(b.x,.00182,fw.x)*(1.-smoothstep(.003,.095,fw.x)),gridline(b.y,.00182,fw.y)*(1.-smoothstep(.003,.095,fw.y)));
   float k=grain((floor(div/size)+.5)/256.);
   outcol*=1.+textureV*.81+k*.043;
   if(M==2&&n.y>.7){
     vec2 sm=vec2((x+13.+(upper?26.:0.))/52.,(z+32.)/100.);
     float ao=(abs(x)<12.99&&z> -31.99)?texture(floorMap,sm).r:1.;
     strength=inside?.893+.071*g(strip/.68):.717;
     strength*=max(.31,ao);
     if(upper)strength*=.963;
     strength+=.053*g((re.y-.27)*6.)*ao;
     strength+=.051*hpool*ao; if(!upper&&x<-1.43&&z>25.28&&z<45.48)strength*=.866;
     strength-=.13*g((x+7.11)/.91)*g((z-22.58)/2.11);
     if(inside)strength*=mix(.28,1.,zl);
   }else if(M==7){
     strength=(.737+.514*g((x+1.6)/1.39)+.21*g(x/3.71)*g(strip/.82))*mix(.22,1.,zl);
     spec=.059*g((re.x+.26)/.31)*g(re.y/.761)+.023*g(strip/.136);
   }
   outcol*=1.-line*(M==7?.42:.16);
 }else if(M==3||M==12||M==17){
   outcol*=1.+textureV*(M==12?1.46:M==17?2.3:1.);
   spec+=.041*pow(f,3.);
   if(M==12){strength+=.155;outcol*=1.+grain(uv*.008)*.14;}
   if(M==3&&z<0.&&n.y>.7&&y<.041&&garage){
     strength*=.78+.20*g((abs(x)-2.96)/1.33);
     vec2 sm=vec2((x+13.)/52.,(z+32.)/100.);
     if(z>-31.99)strength*=max(.27,texture(floorMap,sm).r);
     float cm=grain(P.xz*.16)*.14+grain(P.xz*.72)*.09;
     outcol*=1.+cm;
     float jx=gridline(moddist(x,3.2),.006,fwidth(x)),jz=gridline(moddist(z,3.6),.006,fwidth(z));
     outcol*=1.-.22*max(jx,jz);
   }
 }else if(M==19){
   float s=g(moddist(x+3.28,21.2)/6.)*g((z+59.7)/8.);
   strength+=.325*s;outcol*=1.+1.41*textureV;
   spec=.158*g((z+69.)/3.91)*(.55+.31*cos(x*2.1)+.44*textureV);
 }else if(M==4||M==6){
   float m=abs(re.y);float ss=pow(max(0.,dot(re,normalize(vec3(.476,.595,.67)))),18.)+pow(max(0.,dot(re,normalize(vec3(-.73,.629,.08)))),37.);
   if(M==4){
     strength*=.66+.274*re.y+.122*cos(8.*re.y);
     spec=.051+.208*ss+.26*g((m-.694)*11.)+.157*g((m-.29)*21.)+.167*f*f;
     spec*=min(1.,.25+2.11*max(C.x,max(C.y,C.z)));
   }else{
     float ax=abs(n.x)>.5?Q.z:Q.x;float seam=moddist(ax,.2);
     outcol*=1.-.51*g(seam*87.);
     spec=.012+.189*ss+.033*g((seam-.017)*72.)+.102*g((m-.762)*11.)+.14*f*f;spec*=.915+max(n.y,0.)*.32;
   }
 }else if(M==5){
   outcol*=1.+.12*grain(uv*vec2(.008,.682))+.089*grain(uv*vec2(.005,.217))+.042*grain(uv*.483);
 }else if(M==8){
   strength=1.01+.086*hpool+.178*cos(x*26.)+.128*sin(24.3*y);
 }else if(M==14){
   float t=moddist(Q.y,.046);outcol+=.16*vec3(1.)*step(t,.009)*step(-.4,Q.x)*step(Q.x,.35*sin(ceil(Q.y*21.))+.109);
   strength=1.;
 }else if(M==15){
   float a=atan(Q.z,Q.x)*1.057;float k=min(moddist(a+Q.y,.189),moddist(a-Q.y,.189));
   outcol*=1.-.521*step(k,.021);
 }else if(M==16){
   strength*=.946+.115*sin(51.74*z)+.043*cos(84.*z);
 }
 if(M==3 && n.y>.9 && abs(yy-.765)<.07 && x< -4.68 && upper)strength+=.057*g(moddist(z-22.99,1.02)/.35);
 if(z>22.&&x< -5.9&&x> -9.6&&z<28.4&&y<2.95){
   float fade=g((x+7.3)/1.65)*g((z-24.2)/1.45);
   strength+=fade*(.18-.82*state.x);
 }
 if(M==6 && yy<.496)strength*=.86;
 outcol=outcol*sun*strength+(spec+rim)*sun;
 outcol=mix(outcol,vec3(.35,.32,.29),fog(d));
 outcol+=.007*(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.23)))*43758.55)-.5);
 frag=vec4(outcol,1.);
}
`;
