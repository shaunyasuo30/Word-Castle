import type { GameEngine } from '../game/GameEngine'
import { wordLayout } from '../game/wordLayout'
import type { Draw } from './Battle'

// Stroke paths in a 6 by 8 grid. Each pair of digits is one vertex.
const alphabet: Record<string,string> = {
  A:'083068 1555', B:'08005061635404 5465675808', C:'6150100107185867',
  D:'08004062664808', E:'60000868 0454', F:'080060 0454',
  G:'611001071858676434', H:'0008 6068 0464', I:'1050 3038 1858',
  J:'206067581807', K:'0008 600468', L:'000868', M:'0800346068',
  N:'08006860', O:'105061675818070110', P:'08005061635404',
  Q:'105061665818070110 4468', R:'08005061635404 3468',
  S:'60100103145465675808', T:'0060 3038', U:'000718586760',
  V:'003860', W:'0018345860', X:'0068 6008', Y:'003460 3438', Z:'00600868',
  '0':'105061675818070110','1':'123038 1858','2':'01105061630868',
  '3':'005061635424 5465675808','4':'5058 500565','5':'6000035364675808',
  '6':'50100107185867655404','7':'006028','8':'105061635414030110 1405071858676554',
  '9':'6454140301105061675818','+':'0464 3137','!':'3035 3738','-':'1454',
}
const strokes = new Map(Object.entries(alphabet).map(([key,path]) => [key,
  path.split(' ').flatMap(line => {
    const segments = []
    for (let i=2;i<line.length;i+=2) {
      const x = +line[i-2], y = +line[i-1], dx = +line[i]-x, dy = +line[i+1]-y
      segments.push({x:x+dx/2-3,y:y+dy/2-4,length:Math.hypot(dx,dy),angle:Math.atan2(dy,dx)})
    }
    return segments
  }),
]))

export function label(draw:Draw, text:string, x:number, y:number, size:number, depth:number, color:string) {
  const unit = size/8
  let cx = x-(text.length-1)*size*.57
  for (const letter of text.toUpperCase()) {
    for (const line of strokes.get(letter) ?? []) {
      draw('stroke',color,cx+line.x*unit,y+line.y*unit,depth,
        (line.length+1.1)*unit,1.55*unit,1.5,line.angle)
    }
    cx += size*1.14
  }
}

export function drawBoard(draw:Draw, game:GameEngine, time:number, reduced:boolean) {
  for (const item of game.feedback) {
    const size = 19*(reduced ? 1 : Math.min(1,item.life*6))
    label(draw,item.text,item.x,item.y+2,size,1.61,'#211a41')
    label(draw,item.text,item.x,item.y,size,1.59,item.color)
  }
  if (!game.word || !['PLAYING','WORD_REVEALED'].includes(game.state)) return
  const word = game.word.word
  const {cell,width} = wordLayout(word.length)
  const wrong = game.wrongLetter && game.feedbackTimer > 0
  const cx = game.wordX + (wrong && !reduced ? 4*Math.sin(time*105) : 0)
  const y = 65 + game.getTargetPoint().progress*129
  const won = game.state === 'WORD_REVEALED'
  draw('tile','#1e193c',cx,y+5,2.12,width+8,94,12)
  draw('tile',won?'#afffe3':'#ffcb75',cx,y,2.07,width,90,8)
  draw('tile',won?'#14796b':wrong?'#a33756':'#393665',cx,y,2.02,width-10,80,8)
  for (const s of [-1,0,1]) {
    const x = cx+s*width*.5, top = y-(s ? 0 : 43)
    draw('tile','#ffdc96',x,top,1.96,16,16,5,.785)
    draw('tile','#50ecf3',x,top,1.93,9,9,4,.785)
  }
  const bar = Math.max(112,Math.min(width-8,238))
  draw('tile','#181533',cx,y+66,2.06,bar+8,17,6)
  for (let i=0;i<word.length;i++) {
    const x = cx+(i-(word.length-1)/2)*cell
    const current = i === game.letterIndex
    const done = i < game.letterIndex
    const fill = done ? '#79f3c3' : current ? wrong ? '#ff8390' : '#ffda77' : '#eceaff'
    draw('tile',done?'#168a82':current?'#cb6240':'#9895b2',x,y+5,1.96,cell-5,52,7)
    draw('tile',fill,x,y+2,1.91,cell-5,48,6)
    if (done || (current && wrong))
      label(draw,done?word[i]:game.wrongLetter,x,y+2,21,1.87,'#262348')
    else draw('tile',current?'#8a4728':'#8e89af',x,y+13,1.87,cell-25,4,2)
    if (current) draw('tile','#ffda77',x,y-31,1.9,8,8,4,.785)
    const segment = bar/word.length
    draw('tile',i<game.dragonHealth?'#ff5467':'#535176',cx-bar/2+(i+.5)*segment,y+66,2,segment-2,9,4)
  }
}
