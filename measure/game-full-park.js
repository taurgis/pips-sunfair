/**
 * The fullest island a child can have in version 1, for the measuring page: 420 visitors, its rides, two trains and all the stalls and green
 * that fit. It is `packPark(version1().state)` of tests/app/full-island.js at a2c19c4: building it there takes half a minute on the
 * build machine, far too long on a tablet, so the text of the park is kept here.
 */
export const FULL_PARK = [
  '{"v":1,"i":"free","d":1,"o":["meadow","garden"],"h":0,"c":0,"k":0,"n":["carousel","caterpillar-train","coaster","giraffe-slide","moonflower"',
  ',"sun-clock","sunflower-wheel","swan-pond","teacups"],"w":"plain","s":{},"K":["elephant","moonflower","sun-clock","coaster","caterpillar-tra',
  'in","swan-pond","sunflower-wheel","giraffe-slide","teacups","carousel","icecream","drinks","chips","toilet","bandstand","bin","birdhouse","b',
  'unch","bush","daisies","fence","flag","foxglove","hedge","hydrangea","lamp","lantern","lavender","lights","parasol","pennants","pink","pinwh',
  'eel","planter","pond","rock","rose","shelter","shroom","signpost","spout","spruce","stonepine","sun","topiary","tree","tree2","tulip","willo',
  'w","bench"],"R":"0,1au;1,2c4;2,2to;3,279,c18:277.278.279.27a.27b.27c.27f.28y.28z.290.291.292.293.294.2aq.2i7:gg.k0.n.g.0.0.g.0.0.g.0.0.g.0.0',
  '.g.0.4.g.0.8.g.2.8.f.4.9.f.6.8.d.9.9.b.c.2.8.e.-5.4.f.-7.-3.g.-9.-6.e.-9.-a.d.-8.-c.a.-4.-d.9.0.-f.7.3.-f.5.5.-g.3.6.-g.2.6.-g.0.5.-f.-2.2.-',
  'g.-3.0.-f.-4.-2.-f.-7.-5.-d.-8.-5.-c.-b.-6.-9.-e.-6.-6.-e.-4.-5.-g.-2.-3.-f.-1.4.-g.-2.7.-e.0.b.-b.0.f.-6.0:;4,2xf;5,2xk;6,2zo;7,2y0;8,2y3;9',
  ',2we;8,2wh,ic;7,2yd;6,2mm;9,2wp;8,2jg;7,2g5;6,2js;9,2ak;8,2ax;7,237;6,252;9,21m;8,1ya;7,1yd;6,1uf;9,1gn;8,1cj;7,1be;6,1ra;9,197","T":"a,32g,',
  'iy;b,2ui;c,2yz;d,2ul;a,2q5;b,2sv;c,2n6,g2qq;d,2tt;a,2sy;b,2n8,g2qs;c,2n7,g2qr;d,2jo;a,2hv;b,2eb;c,272,g28v;d,271;a,23i,g25b;b,23s;c,25l;d,25',
  'o;a,21k;b,208;c,1wc;d,1qu;a,1ni,g1r2;b,1qw;c,1jy,g1lp;d,18z;a,1cu,g1ge;b,1cx,g1gh;c,1d5;d,178;a,15h;b,15z;c,wx;d,td,gv4;e,30o;f,2xv;g,2vq;h,',
  '30c;i,2uk;j,2xu;k,2tv;l,2uu;m,2p8;n,2p2;o,2jm;p,2hu,g2ht;q,2hw;r,2i0;s,2jw;t,2gc;u,2eo;v,2aa;w,23b;x,259;y,23t;z,21i;10,1wk;11,1we;12,1wd;13',
  ',1qx;14,1ly;15,1qy;16,1ie;17,193;18,1b5;19,1bc;1a,194;1b,146;1c,12b;e,yg;1d,32i;f,35l;g,2w9;h,34t;i,2x7;j,2up;k,2xw;l,2ty;m,2rw;n,2sw;o,2p3;',
  'p,2ng,g2nh;q,2g8;r,2lo;s,2ek;t,2i8;u,2fk;v,28i;w,2aj;x,23h;y,276;z,25n;10,1zw;11,20a;12,1wj;13,1wi;14,1sq;15,1re;16,1jz;17,1kb;18,1b2;19,1b8',
  ';1a,18y;1b,196;1c,15l;e,121;1d,ym,gyn;f,32p;g,30q;h,2uo;i,34u;j,2xd;k,2uv;l,2w8;m,2u0;n,2vn;o,2ut;p,2r3,g2r2;q,2pb;r,2nj;s,2lr;t,2hc;u,2fl;v',
  ',2hd;x,2ea;y,2ar;z,27e;10,23a;11,21q;12,21j;13,1zq;14,1t6;15,1k0;16,1lh;17,1k1;18,1ea;19,1b7;1a,1bd;1b,195;1c,19d;e,123;1d,124;f,126;g,2vr;h',
  ',30x;j,2xx;k,2vp;l,2yk;m,2sx;n,2xy;o,2tx;p,2kx,g2ky;q,2sz;r,2pc;s,2kv;t,2j4;u,2j5;y,2as;z,2ee;10,2b0;11,21p;12,1yg;13,1y5;14,1sp;15,21h;16,1',
  'k6;18,1m3;19,19a;1a,1d4;1b,1aq;1c,15m;e,17o;1d,125;g,122;h,2vs;i,2vo;j,324;k,2xz;l,2tz;m,2z5;n,2t0;q,2tw;r,2kw;s,2od;x,2ec;y,2g4;z,2ef;10,2c',
  's;11,26q;12,1zy;13,222;14,1y6;15,1zx;17,1rf;19,1ci;1a,19f;1b,19l;e,17n;f,19k;g,10m;h,v6;k,2yy;o,2yl;x,2ed;y,2eg;z,25m;10,2cv;11,2a9;13,23u;1',
  '5,1wq;16,1uy;19,1t7;1b,19g;1c,1ch;i,wz;l,2vf;p,32h;q,2r4;z,2en;10,2gf;14,23v;18,1uz;g,15v;h,wy;i,143;j,x0;r,2r5;z,2jz;10,2gg;19,223;e,1e9;g,',
  '1ap;h,15w;i,12c;j,12e;k,30p;o,2yx;t,2nk;z,2k0;10,2gh;g,17s;i,1cg;j,12f;u,2ls;v,2k1;y,2i9;z,2ep;g,160;i,144;y,2gi;16,2cw;j,147","P":"0~=yl 10',
  'h 13q+9 15i 17a 191+2 19j 1as+2 1bb 1d2+2 1eu+3 1gm 1ii+3 1jn+3 1ka 1lg 1m2 1qv 1sn 1wb 1wl+5 1y3 1yh 1zr+5 209 21l 221 23d 25e+6 28q+3 295+',
  '4 2ab+8 2ci+7 2g2 2ho+3 2i1+4 2le+2 2n9+3 2p1 2p4+4 2ry+4 2tu 2uj 2um 2ur+2 2vm 2vx 2w2+2 2wb+2 2wk+5 2xe 2xp+2 2yc 2yg 2z6 304 308 30y 31w ',
  '320 32j 32q 33i+7 33s+4 349+k 34y+d 35h+4","L":"12a,ib,w12k.dd04d94,q0.1.10h:a.1.1d2;2u1,iw,w00h.dddddd,q0.1.2vx:b.1.2w3;17i,w04h.ddppdd,q0.',
  '1.15r:b.0.yl"}',
].join('');
