// Fighter roster: stats, element, names, story.
export const CHARS={
 kohaku:{ atk:1.15, name:'琥珀', kana:'コハク', mask:'狐面', title:'九尾の継ぎ手', hp:1070, spd:1.04, w:.30, el:'foxfire', col:'#ef5a2a', col2:'#5fd4ff', ink:'狐', type:'万能', diff:1, bars:{pow:3,spd:3,rng:3},
   desc:'飛び道具、突進、対空がそろう基本の型。迷ったらこの面から。', range:1.0, moves:['狐火','燐走り','昇り尾','天狐落とし'],
   intro:'この面の下に、何もなくても。拳は、おぼえている。', win:'……風が鳴いた。次の鳥居へ行こう。', lose:'まだ、尾の一本も見せていないのに。' },
 goura:{ atk:0.86, name:'轟羅', kana:'ゴウラ', mask:'鬼面', title:'羅生門の番人', hp:1150, spd:.82, w:.40, el:'magma', col:'#c41f2e', col2:'#ff9a2e', ink:'鬼', type:'重撃', diff:2, bars:{pow:5,spd:1,rng:4},
   desc:'金棒の一撃が重い。攻撃を受けながら殴り返す「剛体」が武器。', range:1.45, moves:['地割り','猛進','鬼車','隕石落とし'],
   intro:'門を通りたきゃ、骨を一本置いていけ。', win:'ガハハ！ いい音で割れたな、その面！', lose:'……門が、開いちまった、か。' },
 hayate:{ name:'颯', kana:'ハヤテ', mask:'烏面', title:'黒翼の早駆け', hp:990,atk:1.05, spd:1.2, w:.28, el:'wind', col:'#1f5a63', col2:'#4be3cf', ink:'烏', type:'俊足', diff:3, bars:{pow:2,spd:5,rng:3},
   desc:'空中でもう一度跳べる、最速の足。手数と奇襲で攻め続ける。', range:.95, moves:['羽手裏剣','旋風脚','飛天','急襲'],
   intro:'遅い遅い。面が割れてから驚くなよ？', win:'ほら、もう終わってた。', lose:'ちぇ。追い風のはずだったのに。' },
 shion:{ atk:0.93, name:'紫苑', kana:'シオン', mask:'般若面', title:'藤棚の薙刀使い', hp:900, spd:.94, w:.28, el:'petal', col:'#7a48bd', col2:'#e2b8ff', ink:'般', type:'間合い', diff:2, bars:{pow:3,spd:3,rng:5},
   desc:'薙刀の長さで近寄らせない。「蛇の目」は飛び道具も打ち返す。', range:1.75, moves:['藤波','月輪突き','蛇の目','花時雨'],
   intro:'忘れた恨みほど、よく切れるものはございません。', win:'散り際だけは、お綺麗でしたわ。', lose:'ああ……泣いていたのは、私でしたか。' },
 raiga:{ atk:1.07, name:'雷牙', kana:'ライガ', mask:'虎面', title:'雷を呼ぶ拳', hp:1000, spd:1.1, w:.32, el:'bolt', col:'#f7a51e', col2:'#fff27a', ink:'虎', type:'連撃', diff:2, bars:{pow:4,spd:4,rng:2},
   desc:'懐に潜れば止まらない。相手の足元に雷を落とし、守りを崩す。', range:.92, moves:['雷哮','虎走','雷牙','落雷蹴'],
   intro:'聞こえるか。もうすぐ、でけぇのが落ちるぜ。', win:'しびれただろ？ 手加減はしたんだ、これでも。', lose:'へっ……空が、遠いな。' },
 okina:{ atk:0.97, name:'翁', kana:'オキナ', mask:'翁面', title:'面影を喰らう者', hp:1060, spd:.98, w:.32, el:'ink', col:'#3a2140', col2:'#ff4f7b', ink:'翁', type:'幻惑', diff:3, bars:{pow:4,spd:3,rng:4}, boss:1,
   desc:'影を渡り、背後から斬る。すべての面を集める祭の主。', range:1.4, moves:['墨刃','影渡り','黒渦','朧月'],
   intro:'よう来た、よう来た。その面、わしが預かろう。', win:'また一つ、顔が増えたわい。', lose:'見事……。では、おぬしの面影を、返そうぞ。' },
};
export const ROSTER=['kohaku','goura','hayate','shion','raiga','okina'];
