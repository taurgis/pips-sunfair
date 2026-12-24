/**
 * The fullest island a child can have in version 1, for the measuring page: 420 visitors, its rides, two trains and all the stalls and green
 * that fit. It is `packPark(version1().state)` of tests/app/full-island.js at 0dfa8d6: building it there takes half a minute on the
 * build machine, far too long on a tablet, so the text of the park is kept here.
 */
export const FULL_PARK = [
  '{"v":1,"i":"free","d":1,"o":["meadow","garden"],"h":0,"c":0,"k":0,"n":["carousel","caterpillar-train","coaster","giraffe-slide","moonflower"',
  ',"sun-clock","sunflower-wheel","swan-pond","teacups"],"w":"plain","s":{},"K":["elephant","moonflower","sun-clock","coaster","caterpillar-tra',
  'in","swan-pond","sunflower-wheel","giraffe-slide","teacups","carousel","icecream","drinks","chips","toilet","bandstand","bin","birdhouse","b',
  'unch","bush","daisies","fence","flag","foxglove","hedge","hydrangea","lamp","lantern","lavender","lights","parasol","pennants","pink","pinwh',
  'eel","planter","pond","rock","rose","shelter","shroom","signpost","spout","spruce","stonepine","sun","topiary","tree","tree2","tulip","willo',
  'w","bench"],"R":"0,1au;1,238;2,2to;3,279,c18:277.278.279.27a.27b.27c.27f.28y.28z.290.291.292.293.294.2aq.2i7:gg.k0.n.g.0.0.g.0.0.g.0.0.g.0.0',
  '.g.0.4.g.0.8.g.2.8.f.4.9.f.6.8.d.9.9.b.c.2.8.e.-5.4.f.-7.-3.g.-9.-6.e.-9.-a.d.-8.-c.a.-4.-d.9.0.-f.7.3.-f.5.5.-g.3.6.-g.2.6.-g.0.5.-f.-2.2.-',
  'g.-3.0.-f.-4.-2.-f.-7.-5.-d.-8.-5.-c.-b.-6.-9.-e.-6.-6.-e.-4.-5.-g.-2.-3.-f.-1.4.-g.-2.7.-e.0.b.-b.0.f.-6.0:;4,2wn;5,2uq;6,2mm;7,2r3;8,2tv;9',
  ',18z;8,2j8;7,2uj;6,2cp;9,2ty;8,11z;7,1uf;6,2jt;9,2jb;8,2ug;7,1yf;6,1bd;9,2u1;8,10a;7,17q;6,2ed;9,2je;8,2ud;7,198;6,1rb;9,1yc;6,1wa,ix","T":"',
  'a,2q5,iy;b,2j4;c,2xd;d,300;a,2nj,g2pa;b,2i8;c,237;d,2zz;a,2fl,g2he;b,17a;c,2en,g2ge;d,1go;a,28i,g2c2;b,32u;c,20a;d,2u4;a,1gn;b,2ec;c,yg;d,1s',
  'q,g1uj;a,2fw;b,1b7;c,23n;d,33a;a,1k6,g1nq;b,2eb;c,125;d,1we,g1y7;a,2xo;b,15p;c,23i,g25b;d,330;a,1jy,g1lp;b,25e,g275;c,v5,gww;d,1ni,g1r2;a,2f',
  'y,g2hr;b,15q,g17j;c,2w2,g2xt;e,2yk;f,34b;g,301;h,2a9;i,2fk;j,1hv;k,32r;l,2pc;m,298;n,15h;o,2j5;p,1ii;q,2ay;r,15i;s,23v;t,32w;u,1so;v,2p4;w,1',
  'k7;x,2e4;y,126;z,27d;10,32y;11,1ra;12,2u6;13,1ep;14,2as;15,yl;16,1t2;17,2oy;18,1jz;19,23m;1a,td;1b,1k0;1c,2n6;e,1k1;1d,35l;g,35h;h,30x;i,2gg',
  ';j,2eo;k,26q;l,178;m,2tt;n,2hc;o,19l;p,2lk;q,1hx;r,2cc;s,179;t,2ak;u,107;v,223;w,32x;x,1qx;y,2lj;z,17p;10,28s;11,yj;12,1qy;13,2p2;14,1er;15,',
  '270;16,yr;17,1zy;18,2ub;19,19f;1a,258;1b,ym;1c,1wi;e,2ua;1d,1wj,g1ur;f,35k;g,35i;h,2od;i,2ep;j,2kv;k,2vl;l,2cv;m,1jn;n,33h;o,2lr;p,1jp;r,1m2',
  ';s,2nc;t,1ij;u,2ax;v,160;w,21i;x,33c;y,1uu;z,2xp;10,1qw;11,2li;12,10d;13,1wk;14,2xq;15,1sp;16,2n8;17,10e;18,203;19,32z;1b,2g2;1c,yp;e,1ya;1d',
  ',2uc,g2sk;f,21u,g21t;g,324;h,2t0;i,2rw;j,2vf;k,32p;l,2nk;n,21h;o,32s;q,1lh;r,33f;s,1qu;u,1qv;x,295;y,yi;z,1zq;10,2p3;11,1lz;13,15x;14,23g;15',
  ',2zo;16,1m0;17,2le;18,17n;19,202;1a,31g;1b,1yb;1c,2n7;e,15v;1d,2ar;f,34y,g34x;g,2hu;h,2uv;i,2x7;j,31t;k,2sy;l,2sz;m,32t;n,2ls;q,2k1;s,34l;t,',
  '1sm;u,33e;v,1rf;w,2nb;x,1k8;z,13q;10,27e;11,34p;12,1sn;13,2na;15,21v;16,yk;18,2p0;1b,v6;e,2oz;f,2ea,g2e9;g,34z;h,2lf;i,32g;j,35j;k,32j;l,2yz',
  ';m,34j;n,35a;p,2b0,g2b1;q,1ea;r,34k;t,33g;u,296;v,34o;z,2lg;10,15z;12,354;13,1t7;15,1ka;17,yq;19,34r;1b,2jm;1c,wy;g,2jn;h,wz;i,2w3;j,30c;k,2',
  'yy;l,30r;m,359;n,1ap;s,358;t,2az;u,18y;w,356;y,33d;z,1m3;12,297;13,10m;15,2w4;18,145;1a,2xw;e,143;f,339;i,12d;j,2xv;k,32h;l,30q;r,2i9;s,2cw;',
  't,1aq;v,1ik;z,34q;12,1kb;15,1uz;g,338;k,2yl;l,2yx;n,32i;o,2gh;r,1ci;u,147;15,15y;17,351;1c,x0;h,ys;o,1cg;r,2gi;s,1e9;t,357;v,1ch;13,355;i,yt',
  ';n,30p;19,146;1b,350;j,10l;o,30o;k,12e;o,348;q,34a;16,12f;q,349","P":"0~=yh 109 13y 17e+3 193+5 1az 1b6 1cr 1cy 1ej 1eq 1eu+3 1g3+3 1gm 1gp+',
  '4 1hw 1ie 1ih 1jo 1k9 1lg 1m1 1wl+6 21j+8 23u 25g+9 26r 27g 28j 2ab 2ci+7 2e6 2hg+8 2hv+2 2i1+4 2jo+5 2jz 2kx 2lh 2n9 2p1 2p5+4 2ry+4 2tu 2u',
  '5 2um 2vm 2vx 2we 2xe 2y6+4 2z6 2zy 30y+b 31h+a 31u+5 32q 32v 33b 33i+e 34c+7 34n 34t+2 353","L":"1es,iv,w06h.dd91dd,q0.1.1gl:b.0.1b6;2ot,w0',
  '6d.dddd,q0.1.2qm:7.1.2e6"}',
].join('');
