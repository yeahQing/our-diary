/* 演示记录
   所有日期都相对于「今天」生成。第一次进入时可以选择放一批进来，看看回看、筛选、日历的效果；
   在「我们」页可以一键清除。演示记录带有 demo 标记，将来同步时不会传给对方的手机。
   心情：1 很糟 ~ 5 超棒。照片是渐变画出来的风景，不是真照片。 */

export const MOODS = ['', '很糟', '不太好', '一般', '还不错', '超棒']
export const MOOD_EMOJI = ['', '😖', '😕', '😐', '🙂', '😊']

const PHOTOS = [
  { c: ['#F2D0A4', '#D9945B', '#6E3B2A'], t: '新开的面馆', s: '片儿川', m: 0 },
  { c: ['#FFE7C2', '#F6B26B', '#8C5A2B'], t: '地铁上的柴犬', s: '一直冲我笑', m: 1 },
  { c: ['#FFD3C2', '#F28C72', '#8E3B46'], t: '方案过审', s: '下午的办公室', m: 0 },
  { c: ['#E8B878', '#B5651D', '#4A2410'], t: '红烧肉', s: '第一次做', m: 1 },
  { c: ['#E6D7F5', '#B79CD6', '#4E3A6B'], t: '展览', s: '最爱的一幅', m: 0 },
  { c: ['#CFEDE6', '#6DBFB0', '#1F5A52'], t: '展览', s: '出口处的光', m: 1 },
  { c: ['#FFF0B8', '#F2C14E', '#8A6412'], t: '公园的银杏', s: '全黄了', m: 0 },
  { c: ['#FBE49B', '#E0A520', '#6B4A0A'], t: '捡了两片银杏叶', s: '准备夹进书里', m: 1 },
  { c: ['#BFD9F2', '#6FA8DC', '#1F3A5F'], t: '钱塘江', s: '桥上的全景', m: 0 },
  { c: ['#F7E6D2', '#D9A77C', '#6B4A33'], t: '奶茶到了', s: '三分糖去冰', m: 1 },
  { c: ['#F6D58E', '#D9923A', '#6E3D12'], t: '咖喱', s: '卖相一般味道绝了', m: 0 },
  { c: ['#FFE0EC', '#E995C4', '#6A2C5A'], t: '杭州的天空', s: '下班路上', m: 0 },
  { c: ['#FFE3B3', '#F7A05A', '#8E3D1C'], t: '上海的天空', s: '橘子色', m: 1 },
  { c: ['#EFCFA6', '#C97B3D', '#5A3012'], t: '糖醋排骨', s: '排了 20 分钟', m: 0 },
  { c: ['#F3DDC4', '#D6A26B', '#6B4423'], t: '外婆家的饭桌', s: '一大桌菜', m: 1 },
  { c: ['#E8E2D8', '#B9AC99', '#4D4539'], t: '楼下的流浪猫', s: '它认得我了', m: 0 },
  { c: ['#F0E0C8', '#C9A876', '#5C4630'], t: '大学的合照', s: '大扫除翻出来的', m: 1 }
]

function t(a, hm, text, extra) { return Object.assign({ a: a, hm: hm, type: 'text', text: text }, extra || {}) }
function i(a, hm, text, photos, extra) { return Object.assign({ a: a, hm: hm, type: 'image', text: text, photos: photos }, extra || {}) }
function v(a, hm, dur, text, extra) { return Object.assign({ a: a, hm: hm, type: 'voice', dur: dur, text: text }, extra || {}) }

/* 最近 30 天的记录。off 3、7、10、14、17、21、24、27 是空白日
   sealed / mood 的两个值依次是：我、TA */
const TPL = [
  { off: 0, weather: '多云 8°', mood: [4, 3], sealed: [false, true],
    // 今天还没生成关键记录；pre 是点「生成关键记录」时会给出的演示结果
    pre: ['{them}在公司楼下发现一家很正宗的面馆', '{me}开了三个小时的会，下班想吃点甜的', '地铁上遇到一只会笑的柴犬'], quote: '「下班想吃点甜的」', e: [
      t('them', '08:12', '早，{them_city}降温了，出门风大得离谱'),
      t('me', '08:40', '{me_city}也是！我把压箱底的羽绒服翻出来了'),
      i('them', '12:30', '公司楼下新开的面馆，片儿川居然挺正宗', [0]),
      v('me', '15:05', 12, '下午开了三个小时的会，脑子已经不转了，下班想吃点甜的'),
      i('me', '18:20', '地铁上遇到一只超乖的柴犬，一直冲我笑', [1])
    ] },
  { off: 1, weather: '晴 7°', mood: [5, 4], keys: ['两人约好月底在{them_city}见面，赶上初雪就赚了', '{them}的方案一次过审，晚上团队聚餐庆祝'], quote: '「过了过了！！甲方一个字都没改」', e: [
      t('them', '09:05', '今天提案，紧张到早饭都没吃好'),
      t('me', '09:20', '稳的！你改了那么多版肯定没问题'),
      i('them', '13:48', '过了过了！！甲方一个字都没改', [2]),
      v('them', '19:30', 8, '晚上团队聚餐，老板请客吃烤肉，今天太幸福了'),
      t('me', '22:10', '恭喜呀🎉 答应我的奶茶别忘了'),
      t('me', '22:40', '说好了月底去{them_city}，要是下雪就赚到了')
    ] },
  { off: 2, weather: '阴 6°', mood: [4, 2], keys: ['{me}第一次做红烧肉，没翻车', '{them}加班到十点', '两人约好周末「隔空吃饭」'], quote: '「给你留了一盒，明天真空寄给你」', e: [
      i('me', '20:15', '第一次做红烧肉没翻车，色泽绝了', [3]),
      t('them', '22:02', '还在公司…羡慕你的红烧肉'),
      t('me', '22:10', '给你留了一盒，明天真空寄给你'),
      t('them', '22:30', '！！！那我周末就煮饭等着')
    ] },
  { off: 4, weather: '晴 9°', mood: [4, 4], backfill: 'them', keys: ['{me}看了一下午的展，走了两万步', '{them}补记：面试了一位很合拍的新同事'], e: [
      t('me', '21:00', '今天走了两万步，逛了一下午的展览，腿废了'),
      i('me', '21:04', '最爱的一幅，颜色好温柔', [4, 5]),
      t('them', '23:10', '补一下今天的：面试了个新人，感觉能处', { late: 1 }),
      t('them', '23:12', '楼下便利店关东煮买一送一，小事但开心', { late: 1 })
    ] },
  { off: 5, weather: '多云 10°', mood: [2, 2], keys: ['两个人的周一都有点狼狈', '{them}决定明天开始晨跑'], e: [
      t('them', '07:50', '周一。地铁挤到怀疑人生'),
      t('me', '08:30', '同感，我的咖啡洒了半杯在键盘上'),
      v('me', '12:10', 6, '中午楼下新开了家轻食，味道一般但颜值很高'),
      t('them', '21:40', '今天早睡，明天要跑步')
    ] },
  { off: 6, weather: '晴 12°', mood: [5, 5], keys: ['{me}在公园看银杏，捡了两片夹进书里', '{them}骑行 30 公里越过钱塘江', '两人约定下周也这么过'], quote: '「拉钩」', e: [
      i('me', '09:30', '早起去公园，银杏全黄了', [6, 7]),
      t('me', '09:45', '捡了两片最好看的，夹书里了'),
      t('them', '11:00', '骑行 30 公里，越过钱塘江'),
      i('them', '11:05', '在桥上拍的全景，风大但值', [8]),
      t('me', '21:00', '下周也要这么过'),
      t('them', '21:20', '拉钩')
    ] },
  { off: 8, weather: '晴 11°', mood: [4, 5], keys: ['{them}发工资，请大家喝奶茶', '隔空给{me}点了记得口味的奶茶'], quote: '「你的已经点好了，半小时后到」', e: [
      t('them', '18:20', '发工资了，请大家喝了奶茶'),
      t('me', '18:25', '那我呢？'),
      t('them', '18:26', '你的已经点好了，半小时后到'),
      i('me', '19:05', '到了！三分糖去冰，你真的记得', [9])
    ] },
  { off: 9, weather: '阴 9°', mood: [3, 3], keys: ['一场关于「长大以后」的摸鱼对话', '两人约好以后合伙开书店兼咖啡馆'], quote: '「想开一家书店兼咖啡馆」', e: [
      t('me', '14:00', '工作中。摸鱼五分钟'),
      t('me', '14:02', '你小时候有没有想过长大以后干什么'),
      t('them', '14:30', '想开一家书店兼咖啡馆。现在只想睡觉'),
      t('me', '14:33', '哈哈哈哈，算我一股'),
      v('them', '22:00', 15, '今天没什么特别的，但想到以后可以一起开店，就还挺期待的')
    ] },
  { off: 11, weather: '小雨 8°', mood: [4, 3], keys: ['{me}学会做咖喱', '约好视频教学，学费一杯奶茶'], e: [
      i('me', '19:00', '第一次尝试做咖喱，卖相一般味道绝了', [10]),
      t('them', '19:40', '下次教我'),
      t('me', '19:45', '视频连线教学，收取学费一杯奶茶')
    ] },
  { off: 12, weather: '雨 5°', mood: [3, 1], keys: ['{them}感冒了', '{me}隔空点了粥，并提醒吃药'], quote: '「收到，谢谢你{me}」', e: [
      t('them', '20:00', '感冒了，头昏脑涨'),
      t('me', '20:05', '多喝水！尽早睡，明天我监督你吃药'),
      t('me', '20:30', '给你点了粥，记得开门'),
      t('them', '21:30', '收到，谢谢你{me}')
    ] },
  { off: 13, weather: '晴 13°', mood: [4, 4], keys: ['{me}看了一部关于老朋友的纪录片', '两人约定一直记录到老', '聊到要把数据自己备份一份'], quote: '「等我们老了也要一直这样记录下去」', e: [
      v('me', '10:00', 9, '在看一部很老的纪录片，讲一对认识五十年的朋友'),
      t('me', '10:10', '看到一半突然想，等我们老了也要一直这样记录下去'),
      t('them', '12:00', '会的。到时候翻这些记录，估计会笑死'),
      t('them', '12:02', '所以这个小程序千万别倒闭'),
      t('me', '12:05', '数据我们自己也存一份，稳妥')
    ] },
  { off: 15, weather: '晴 10°', mood: [4, 4], keys: ['两人拍了各自城市的日落', '一个粉紫色，一个橘子色'], e: [
      i('them', '17:30', '下班的天空，粉紫色', [11]),
      i('me', '18:00', '我这边的，是橘子色', [12]),
      t('me', '18:02', '同一片天空不同的颜色，有点浪漫')
    ] },
  { off: 16, weather: '多云 7°', mood: [5, 4], keys: ['{me}被领导夸「像侦探一样细心」', '{them}表示认同，并举了例子'], quote: '「那不是侦探，是毒舌」', e: [
      t('me', '21:00', '今天被领导夸了，说我细心的程度像侦探'),
      t('them', '21:10', '本来就是！上次一眼看出我 P 图 P 歪了'),
      t('me', '21:12', '那不是侦探，是毒舌')
    ] },
  { off: 18, weather: '阴 6°', mood: [3, 4], keys: ['{them}为糖醋排骨排了 20 分钟队', '两人睡前约好一起敷面膜'], e: [
      i('them', '12:00', '食堂新出的糖醋排骨，排了 20 分钟', [13]),
      t('me', '12:20', '看着就香，替你吃了两碗饭'),
      t('me', '22:00', '今天没干什么，但认真敷了面膜'),
      t('them', '22:05', '精致！我也去敷')
    ] },
  { off: 19, weather: '雾 4°', mood: [2, 2], keys: ['两人上班路上都遇到了状况'], e: [
      t('me', '08:50', '地铁故障，迟到二十分钟'),
      t('them', '09:00', '我这边也是，堵在路上'),
      t('me', '09:02', '今天全世界都不想让我们上班')
    ] },
  { off: 20, weather: '晴 9°', mood: [5, 4], keys: ['{me}去外婆家吃饭，外婆邀请{them}下次一起来', '{them}整理冬衣，翻出三年前的围巾'], e: [
      i('me', '15:00', '去了外婆家，她做了一大桌菜', [14]),
      t('me', '15:30', '外婆问起你，说下次带你来吃饭'),
      t('them', '16:00', '替我谢谢外婆！我也很想她'),
      v('them', '21:00', 7, '今天在家把冬天的衣服全整理了，找出三年前的围巾')
    ] },
  { off: 22, weather: '阴 5°', mood: [4, 4], keys: ['{them}看了{me}推荐的电影，哭得稀里哗啦'], quote: '「我就说最后二十分钟别眨眼」', e: [
      t('them', '19:00', '看了你推荐的电影，哭得稀里哗啦'),
      t('me', '19:10', '吧！我就说最后二十分钟别眨眼'),
      t('them', '19:12', '明天写一篇观后感发你')
    ] },
  { off: 23, weather: '晴 8°', mood: [5, 3], keys: ['{me}喂的流浪猫认得{me}了', '{them}提出质疑，被驳回'], quote: '「闭嘴，这是爱」', e: [
      t('me', '13:00', '午休在楼下喂了流浪猫，它认得我了'),
      i('me', '13:02', '看这个眼神', [15]),
      t('them', '13:30', '它是不是只想吃你的饭'),
      t('me', '13:32', '闭嘴，这是爱')
    ] },
  { off: 25, weather: '多云 6°', mood: [4, 4], keys: ['{me}报了陶艺课', '{them}预订了第一个作品'], quote: '「歪的也行，我拿来养多肉」', e: [
      t('me', '20:00', '报了个陶艺课，下周开始'),
      t('them', '20:15', '厉害！第一个作品要送我'),
      t('me', '20:16', '大概率是个歪的碗'),
      t('them', '20:18', '歪的也行，我拿来养多肉')
    ] },
  { off: 26, weather: '晴 7°', mood: [3, 3], keys: ['{them}晨跑第一天，跑了 3 公里', '{me}约好明天一起跑'], e: [
      t('them', '21:00', '今天跑步第一天，跑了 3 公里，差点没命'),
      t('me', '21:05', '第二天就轻松了，信我'),
      t('me', '21:06', '我陪你，明天我也跑 3 公里')
    ] },
  { off: 28, weather: '晴 11°', mood: [5, 5], keys: ['{me}大扫除，翻出大学的合照', '{them}嘴上喊删掉，还是想要一份'], quote: '「删掉！…发我一份」', e: [
      i('me', '11:00', '在家大扫除，翻出大学的合照', [16]),
      t('me', '11:05', '你那时候的发型哈哈哈哈哈'),
      t('them', '11:30', '删掉！'),
      t('them', '11:32', '…发我一份')
    ] },
  { off: 29, weather: '晴 10°', mood: [5, 5], keys: ['{them}下周二出差来{me_city}', '两人约好见面，{me}开始计划菜单'], quote: '「那必须见面！住我家」', e: [
      t('them', '18:00', '下周要出差三天，去你的城市'),
      t('me', '18:03', '？？？真的假的'),
      t('me', '18:04', '那必须见面！住我家'),
      t('them', '18:10', '已经订票了，周二到'),
      t('me', '18:15', '下周二！我开始计划菜单')
    ] }
]

function pad(n) { return (n < 10 ? '0' : '') + n }
function keyOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) }
function shift(d, n) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - n); return x }

/* 生成最近 7 个月的记录：最近 30 天用上面的手写内容，更早的月份循环复用，并随机留出空白日。
   返回 { days, months }：days 是每天的状态，months 按「YYYY-MM」分片存放每一条分享。 */
export function buildDemo(today, names) {
  const me = names.me || '我', them = names.them || 'TA'
  const days = {}, months = {}
  let seed = 7
  function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280 }
  const fill = function (s) {
    return String(s).replace(/\{me_city\}/g, '我这边').replace(/\{them_city\}/g, '你那边').replace(/\{me\}/g, me).replace(/\{them\}/g, them)
  }
  for (let m = 0; m < 7; m++) {
    TPL.forEach(function (tpl) {
      if (m > 0 && tpl.off === 0) return
      const off = tpl.off + m * 30
      if (m > 0 && rnd() < 0.22) return              // 空白日：那天谁都没写
      const date = shift(today, off), key = keyOf(date), mk = key.slice(0, 7)
      const p = {}
      const sealed = tpl.sealed || [true, true]        // 没写封存状态的日子：两人都已封存
      p[names.meId] = { sealed: !!sealed[0], mood: tpl.mood[0], moodSet: true }
      p[names.themId] = { sealed: !!sealed[1], mood: tpl.mood[1], moodSet: true }
      const keys = tpl.keys ? tpl.keys.map(fill) : null
      if (keys && tpl.quote) keys.push(fill(tpl.quote))
      days[key] = {
        p: p,
        keys: keys,
        backfill: !!tpl.backfill,
        weather: tpl.weather,
        pre: tpl.pre ? tpl.pre.map(fill).concat(tpl.quote ? [fill(tpl.quote)] : []) : null
      }
      const arr = months[mk] || (months[mk] = [])
      // 今天的内容里还没到的时间点，挪到「刚才」：否则现在新写的分享会排在演示内容的前面
      const now = today.getTime()
      const at = function (x) { const h = x.hm.split(':'); return new Date(date.getFullYear(), date.getMonth(), date.getDate(), +h[0], +h[1]).getTime() }
      let fut = off === 0 ? tpl.e.filter(function (x) { return at(x) > now }).length : 0
      tpl.e.forEach(function (e, k) {
        let t = at(e), hm = e.hm
        if (fut && t > now) {
          t = now - fut-- * 47000
          const d = new Date(t)
          hm = pad(d.getHours()) + ':' + pad(d.getMinutes())
        }
        arr.push({
          id: 'demo-' + off + '-' + k,
          by: e.a === 'me' ? names.meId : names.themId,
          k: key,
          t: t,
          hm: hm, type: e.type, text: fill(e.text),
          photos: (e.photos || []).map(function (n) { return { g: PHOTOS[n].c.slice(), t: PHOTOS[n].t, s: PHOTOS[n].s, m: PHOTOS[n].m } }),
          dur: e.dur || 0, bars: null, late: e.late || 0, rev: 1, demo: true
        })
      })
    })
  }
  Object.keys(months).forEach(function (mk) { months[mk].sort(function (a, b) { return a.t - b.t }) })
  return { days: days, months: months }
}
