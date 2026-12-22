const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,(a.z||0)-(b.z||0));
export function recognizeGesture(l){if(!l||l.length<21)return'none';const up=(tip,pip)=>l[tip].y<l[pip].y;const i=up(8,6),m=up(12,10),r=up(16,14),p=up(20,18),thumb=dist(l[4],l[9])>dist(l[3],l[9])*1.15;if(dist(l[4],l[8])<.055)return'pinch';if(i&&m&&!r&&!p)return'peace';if(thumb&&!i&&!m&&!r&&!p)return'thumb';if(i&&m&&r&&p&&thumb)return'open';if(!i&&!m&&!r&&!p)return'fist';if(i&&!m&&!r&&!p&&thumb)return'rock';if(!i&&!m&&!r&&!p&&thumb&&dist(l[4],l[20])<.08)return'call';return'none';}
export function center(l){return l[9];}
