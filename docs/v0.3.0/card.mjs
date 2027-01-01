import { relationship } from './model.mjs';

// Paint from the two branches only. Never copy the page, notes or hidden elements into the PNG.
export function paintCard(canvas, route, lang, names, landscape) {
  const zh = lang === 'zh';
  const { branches, ancestor } = route;
  const [a,b] = branches.map(branch => branch.length);
  const ctx = canvas.getContext('2d');
  const green = '#204d42', gold = '#b28136';
  const text = (value,x,y,size,color=green,width=930) => {
    ctx.font = '600 ' + size + 'px Georgia, "Songti SC", serif';
    ctx.fillStyle = color;
    const chars = Array.from(value.slice(0,140));
    while (chars.length > 1 && ctx.measureText(value).width > width) {
      chars.pop();
      value = chars.join('') + '…';
    }
    ctx.fillText(value,x,y);
  };
  const bloom = (x,y) => {
    ctx.save();
    ctx.translate(x,y);
    ctx.fillStyle = '#f3cd61';
    for (let i=0; i<4; i++) {
      ctx.rotate(Math.PI/2);
      ctx.beginPath();
      ctx.ellipse(11,11,13,11,Math.PI/4,0,Math.PI*2);
      ctx.fill();
    }
    ctx.fillStyle = gold;
    ctx.beginPath(); ctx.arc(0,0,6,0,Math.PI*2); ctx.fill();
    ctx.restore();
  };
  ctx.fillStyle = '#faf6e9';
  ctx.fillRect(0,0,1080,1080);
  if (landscape.naturalWidth) {
    ctx.globalAlpha = .5;
    const h = 1080 * landscape.naturalHeight / landscape.naturalWidth;
    ctx.drawImage(landscape,0,1080-h,1080,h);
    ctx.globalAlpha = 1;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = '#c9ae73';
  ctx.lineWidth = 2;
  ctx.strokeRect(34,34,1012,1012);
  bloom(540,92);
  text(relationship(route,lang),540,177,52);
  const caption = !a || !b
    ? zh ? '从 ' + (a ? 'A' : 'B') + ' 回溯 ' + (a+b) + ' 代到 ' + (a ? 'B' : 'A')
      : (a ? 'A' : 'B') + ' to ' + (a ? 'B' : 'A') + '   ·   ' + (a+b) + (a+b === 1 ? ' generation' : ' generations')
    : zh ? '回到共同长辈  ·  A 回溯 ' + a + ' 代  /  B 回溯 ' + b + ' 代'
      : 'Generations to shared ancestor   ·   A  ' + a + '    /    B  ' + b;
  text(caption,540,239,30,'#775628');
  function box(x,y,name,endpoint) {
    ctx.lineWidth = 2;
    ctx.strokeStyle = endpoint ? green : '#b2b69b';
    ctx.fillStyle = endpoint ? green : '#fffdf6';
    ctx.beginPath();
    ctx.roundRect(x-195,y-35,390,70,15);
    ctx.fill();
    ctx.stroke();
    text(name,x,y+2,35,endpoint ? 'white' : green,354);
    if (endpoint) bloom(x-194,y);
  }
  const depth = Math.min(5,Math.max(a,b));
  const endY = 585 - (depth-1)*60;
  for (const [i,branch] of branches.entries()) {
    if (!branch.length) continue;
    const x = a && b ? (i ? 783 : 297) : 540;
    ctx.strokeStyle = '#809c7d';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(540,860);
    ctx.bezierCurveTo(540,782,x,816,x,735);
    ctx.lineTo(x,endY); ctx.stroke();
    const shown = branch.length <= 5 ? branch : [branch[0],null,...branch.slice(-3)];
    shown.forEach((person,j) => {
      const endpoint = j === shown.length-1;
      const y = endpoint ? endY : 741 + j * (endY-741) / (shown.length-1);
      const tag = i ? 'B' : 'A';
      if (!person) box(x,y,'…',false);
      else if (names || endpoint) box(x,y,names ? (endpoint ? tag + '  ·  ' : '') + person.name : tag,endpoint);
      else {
        ctx.fillStyle = green;
        ctx.beginPath(); ctx.arc(x,y,12,0,Math.PI*2); ctx.fill();
      }
    });
  }
  const rootTag = !a ? 'A' : !b ? 'B' : '';
  box(540,860,names ? (rootTag ? rootTag + '  ·  ' : '') + ancestor.name : rootTag || (zh ? '共同长辈' : 'Shared ancestor'),!!rootTag);
  ctx.fillStyle = '#fffdf2ed';
  ctx.beginPath(); ctx.roundRect(323,948,434,68,34); ctx.fill();
  text('亲缘开花   ·   Kinship Bloom',540,983,28,green);
}
