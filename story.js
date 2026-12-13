// Story mode (rough draft): an opening scene that depends on exactly which survivors are in the room.
// Every group, from 1 to 5 players, has its own lines. Keys list the survivors in roster order:
// adrian, sofia, oliver, jerome, mina, joined with '+'. Each line: [speaker, English, Thai].
(() => {
  const ORDER = ['adrian', 'sofia', 'oliver', 'jerome', 'mina'];
  const A = 'adrian', S = 'sofia', O = 'oliver', J = 'jerome', M = 'mina';
  const SCENES = {
    // ---------------------------------------------------------------- alone
    'adrian': [
      [A, 'Lights out on every floor but this one. Same as last time.', 'ไฟดับทุกชั้น เหลือแค่ชั้นนี้ เหมือนครั้งที่แล้วเลย'],
      [A, '...No. Nothing like last time. Keep moving.', '...ไม่สิ ไม่เหมือนครั้งนั้นเลย เดินต่อไป']],
    'sofia': [
      [S, 'Phone\'s dead. Lift\'s dead. Everyone is...', 'โทรศัพท์ดับ ลิฟต์ก็ดับ ทุกคนก็...'],
      [S, 'Don\'t think. Just run.', 'อย่าคิด วิ่งอย่างเดียว']],
    'oliver': [
      [O, 'Okay. Okay. The kitchen\'s on the ground floor. Knives, food, a door that locks.', 'โอเค โอเค ครัวอยู่ชั้นล่าง มีมีด มีอาหาร มีประตูล็อกได้'],
      [O, 'You\'re fine, Oliver. You\'re totally fine.', 'นายไม่เป็นไร โอลิเวอร์ ไม่เป็นไรเลยสักนิด']],
    'jerome': [
      [J, 'Fever, grey skin, biting. That isn\'t any infection I know.', 'ไข้ขึ้น ผิวซีดเทา แล้วก็กัดคน นี่ไม่ใช่การติดเชื้อแบบไหนที่ผมรู้จัก'],
      [J, 'Right. Supplies first. Panic later.', 'เอาล่ะ หาของก่อน ค่อยตกใจทีหลัง']],
    'mina': [
      [M, 'The key card won\'t open anything now anyway.', 'ยังไงคีย์การ์ดก็เปิดอะไรไม่ได้แล้ว'],
      [M, 'Grandpa always said: when the storm comes, check the stores first.', 'คุณตาพูดเสมอว่า พายุมาเมื่อไหร่ ให้เช็กเสบียงก่อน']],

    // ---------------------------------------------------------------- two
    'adrian+sofia': [
      [S, 'You! Are you bitten? Answer me!', 'คุณ! โดนกัดรึเปล่า ตอบมา!'],
      [A, 'No. Are you?', 'ไม่ แล้วเธอล่ะ'],
      [S, '...No. Sorry. I\'ve been running for an hour.', '...ไม่ ขอโทษ ฉันวิ่งมาชั่วโมงนึงแล้ว'],
      [A, 'Then breathe. Running is how they find you.', 'งั้นหายใจก่อน การวิ่งคือสิ่งที่ทำให้พวกมันเจอเรา']],
    'adrian+oliver': [
      [O, 'Sir? Sir, please tell me you know what\'s going on.', 'คุณครับ บอกทีว่าคุณรู้ว่าเกิดอะไรขึ้น'],
      [A, 'I know enough. Stay behind me, kid.', 'รู้พอแล้ว อยู่ข้างหลังฉันไว้ ไอ้หนู'],
      [O, 'I\'m eighteen.', 'ผมสิบแปดแล้วนะ'],
      [A, 'Then stay behind me, adult.', 'งั้นอยู่ข้างหลังฉันไว้ ผู้ใหญ่']],
    'adrian+jerome': [
      [J, 'You\'re bleeding.', 'คุณเลือดออกนะ'],
      [A, 'Not mine.', 'ไม่ใช่เลือดฉัน'],
      [J, 'Let me check anyway. I\'m a doctor.', 'ขอดูหน่อยเถอะ ผมเป็นหมอ'],
      [A, 'Then you\'ll be busy tonight. Make it quick.', 'งั้นคืนนี้คุณงานยุ่งแน่ ทำเร็ว ๆ']],
    'adrian+mina': [
      [M, 'Excuse me, how do the stair doors open? The cards don\'t work.', 'ขอโทษค่ะ ประตูบันไดเปิดยังไง การ์ดใช้ไม่ได้'],
      [A, 'Push the bar. They open outward in a fire.', 'ดันคานลงไป มันเปิดออกด้านนอกตอนไฟไหม้'],
      [M, 'Oh. Thank you. ...Is this a fire?', 'อ๋อ ขอบคุณค่ะ ...นี่ไฟไหม้เหรอคะ'],
      [A, 'Worse.', 'แย่กว่านั้น']],
    'sofia+oliver': [
      [O, 'Wait, wait for me! You\'re so fast!', 'เดี๋ยว รอด้วย! พี่วิ่งเร็วมาก!'],
      [S, 'Then keep up! Something\'s on the stairs!', 'งั้นก็ตามให้ทัน! มีอะไรอยู่บนบันได!'],
      [O, 'That\'s a person!', 'นั่นคนนะ!'],
      [S, 'It was.', 'เคยเป็น']],
    'sofia+jerome': [
      [S, 'Doctor? You\'re a doctor? My boyfriend is in 1204, he\'s sick...', 'หมอเหรอ คุณเป็นหมอใช่ไหม แฟนฉันอยู่ห้อง 1204 เขาป่วย...'],
      [J, 'What symptoms?', 'มีอาการยังไง'],
      [S, 'He stopped... being him.', 'เขา... ไม่ใช่เขาอีกแล้ว'],
      [J, 'Stay with me. We\'ll go up together when it\'s safe.', 'อยู่กับผมไว้ ปลอดภัยเมื่อไหร่เราจะขึ้นไปด้วยกัน']],
    'sofia+mina': [
      [M, 'Here. Water. You\'ve been running a long time.', 'นี่ค่ะ น้ำ คุณวิ่งมานานแล้ว'],
      [S, 'Thanks... who are you?', 'ขอบใจ... เธอเป็นใคร'],
      [M, 'Mia. I grew up on a farm. I\'m good with storms.', 'มีอาค่ะ โตมาในฟาร์ม รับมือพายุเก่ง'],
      [S, 'This isn\'t a storm.', 'นี่ไม่ใช่พายุนะ'],
      [M, 'Every storm says that.', 'พายุทุกลูกก็พูดแบบนี้แหละค่ะ']],
    'oliver+jerome': [
      [J, 'Hey. Look at me. Hands steady.', 'นี่ มองผม มือนิ่ง ๆ ไว้'],
      [O, 'I\'m fine, I\'m fine...', 'ผมไม่เป็นไร ไม่เป็นไร...'],
      [J, 'You\'re shaking. That\'s fine too. Breathe in for four.', 'นายสั่นอยู่ ซึ่งก็ไม่เป็นไร หายใจเข้านับสี่'],
      [O, '...Okay. Are you a doctor?', '...ครับ คุณเป็นหมอเหรอ'],
      [J, 'Lucky you.', 'โชคดีของนายล่ะ']],
    'oliver+mina': [
      [O, 'You came down to the kitchen too?', 'พี่ก็ลงมาที่ครัวเหมือนกันเหรอ'],
      [M, 'Food first. Then we think.', 'อาหารก่อน แล้วค่อยคิด'],
      [O, 'That\'s what my nan says!', 'คุณย่าผมก็พูดแบบนี้!'],
      [M, 'Smart nan. Grab the rice.', 'คุณย่าฉลาดนะ หยิบข้าวสารมา']],
    'jerome+mina': [
      [M, 'You have a medical bag. Are you a doctor?', 'คุณมีกระเป๋ายา เป็นหมอเหรอคะ'],
      [J, 'Surgeon. On holiday, supposedly.', 'ศัลยแพทย์ครับ ตามหลักคือมาพักร้อน'],
      [M, 'I know plants. Feverfew, willow bark.', 'ฉันรู้เรื่องสมุนไพร ฟีเวอร์ฟิว เปลือกต้นหลิว'],
      [J, 'Then we make a good team. Let\'s find the pharmacy.', 'งั้นเราเข้าขากันดี ไปหาร้านยากัน']],

    // ---------------------------------------------------------------- three
    'adrian+sofia+oliver': [
      [S, 'There\'s three of us. That\'s better than one, right?', 'เรามีกันสามคน ดีกว่าคนเดียวใช่ไหม'],
      [A, 'Three is louder than one.', 'สามคนก็เสียงดังกว่าคนเดียว'],
      [O, 'I can be quiet! I can be really quiet.', 'ผมเงียบได้นะ! เงียบได้มากด้วย'],
      [A, 'Good. Show me.', 'ดี งั้นทำให้ดู']],
    'adrian+sofia+jerome': [
      [J, 'We need a base. Somewhere with one way in.', 'เราต้องมีฐาน ที่ที่มีทางเข้าทางเดียว'],
      [A, 'The kitchen. Steel doors, back exit.', 'ครัว ประตูเหล็ก มีทางออกด้านหลัง'],
      [S, 'I\'ll scout it. I\'m the fastest here.', 'ฉันไปสำรวจเอง ฉันวิ่งเร็วที่สุด'],
      [A, 'Fast isn\'t the same as careful. Go together.', 'เร็วไม่ได้แปลว่าระวัง ไปด้วยกัน']],
    'adrian+sofia+mina': [
      [M, 'Everyone take a bottle of water. And something sweet.', 'ทุกคนหยิบน้ำไปคนละขวด แล้วก็ของหวานด้วย'],
      [S, 'Sweet? Now?', 'ของหวาน? ตอนนี้เนี่ยนะ'],
      [M, 'Scared people forget to eat. Then they faint.', 'คนกลัวมักลืมกินข้าว แล้วก็เป็นลม'],
      [A, 'She\'s right. Take it.', 'เธอพูดถูก หยิบไป']],
    'adrian+oliver+jerome': [
      [O, 'Is it true they stop if you hit the head?', 'จริงไหมครับที่ว่าตีหัวแล้วมันจะหยุด'],
      [J, 'Medically, I have no idea.', 'ในทางการแพทย์ ผมก็ไม่รู้เลย'],
      [A, 'It\'s true.', 'จริง'],
      [J, '...How would you know that?', '...คุณรู้ได้ยังไง'],
      [A, 'Let\'s move.', 'ไปกันเถอะ']],
    'adrian+oliver+mina': [
      [M, 'Oliver, you\'re a cook? Can you make rice last a week?', 'โอลิเวอร์ เธอทำอาหารเป็นใช่ไหม ทำข้าวให้อยู่ได้ทั้งอาทิตย์ได้ไหม'],
      [O, 'Two weeks, if nobody complains.', 'สองอาทิตย์เลย ถ้าไม่มีใครบ่น'],
      [A, 'Nobody will complain.', 'ไม่มีใครบ่นหรอก'],
      [O, 'You say that now.', 'พูดแบบนี้ตอนนี้ไง']],
    'adrian+jerome+mina': [
      [J, 'You two seem calm.', 'สองคนดูใจเย็นดีนะ'],
      [M, 'Calm is a choice.', 'ใจเย็นเป็นทางเลือกค่ะ'],
      [A, 'Calm is practice.', 'ใจเย็นคือการฝึก'],
      [J, 'Then I\'m going to need a lot of practice.', 'งั้นผมคงต้องฝึกอีกเยอะ']],
    'sofia+oliver+jerome': [
      [S, 'The stairs are clear to the third floor. Above that, I don\'t know.', 'บันไดโล่งถึงชั้นสาม เหนือจากนั้นไม่รู้'],
      [J, 'Then we stay low. Food, water, medicine.', 'งั้นอยู่ชั้นล่างไว้ อาหาร น้ำ ยา'],
      [O, 'I\'ll do the food. Please let me do the food.', 'ผมรับเรื่องอาหารเอง ขอให้ผมทำเรื่องอาหารนะ'],
      [S, 'Deal.', 'ตกลง']],
    'sofia+oliver+mina': [
      [O, 'You\'re both so brave. How?', 'พี่สองคนกล้ามากเลย ทำได้ยังไง'],
      [S, 'I\'m not brave. I just don\'t stop.', 'ฉันไม่ได้กล้า ฉันแค่ไม่หยุด'],
      [M, 'I\'m not brave either. Someone just has to go first.', 'ฉันก็ไม่ได้กล้า แค่ต้องมีใครสักคนเดินนำ'],
      [O, '...Then I\'ll go second.', '...งั้นผมเดินคนที่สอง']],
    'sofia+jerome+mina': [
      [J, 'Nobody goes anywhere alone. That\'s the rule.', 'ไม่มีใครไปไหนคนเดียว นั่นคือกฎ'],
      [S, 'I can outrun them.', 'ฉันวิ่งหนีพวกมันได้'],
      [J, 'You can\'t outrun an infection.', 'แต่เธอวิ่งหนีการติดเชื้อไม่ได้'],
      [M, 'Pairs, then. I\'ll take the roof garden.', 'งั้นจับคู่กัน ฉันขอดูสวนบนดาดฟ้า']],
    'oliver+jerome+mina': [
      [M, 'Kitchen, clinic, garden. We could live here a while.', 'ครัว คลินิก สวน เราอยู่ที่นี่ได้สักพักเลยนะ'],
      [J, 'Let\'s not move in yet.', 'อย่าเพิ่งย้ายเข้ามาอยู่เลย'],
      [O, 'I\'d cook for a living room full of people.', 'ผมยอมทำอาหารให้ห้องนั่งเล่นเต็มไปด้วยคน'],
      [J, 'Then keep everyone alive, chef.', 'งั้นช่วยให้ทุกคนรอดนะ เชฟ']],

    // ---------------------------------------------------------------- four
    'adrian+sofia+oliver+jerome': [
      [J, 'Four of us. Anyone hurt?', 'เรามีสี่คน มีใครเจ็บไหม'],
      [O, 'Only my pride.', 'เจ็บแค่ศักดิ์ศรีครับ'],
      [S, 'My legs, but they work.', 'ขาฉัน แต่ยังใช้ได้'],
      [A, 'Then we split the floor. Two and two. Nobody alone.', 'งั้นแบ่งกันค้นชั้นนี้ สองต่อสอง ไม่มีใครอยู่คนเดียว']],
    'adrian+sofia+oliver+mina': [
      [M, 'Oliver and I will handle food. Sofia, scout. Adrian...', 'ฉันกับโอลิเวอร์ดูเรื่องอาหาร โซเฟียสำรวจ ส่วนเอเดรียน...'],
      [A, 'I\'ll watch the doors.', 'ฉันเฝ้าประตูเอง'],
      [S, 'Who made her the boss?', 'ใครตั้งให้เธอเป็นหัวหน้า'],
      [O, 'She did. It\'s working.', 'เธอตั้งเองแหละ แต่มันก็ได้ผลนะ']],
    'adrian+sofia+jerome+mina': [
      [S, 'If we take the stairs we can reach the roof by morning.', 'ถ้าขึ้นบันได เราจะถึงดาดฟ้าก่อนเช้า'],
      [M, 'The roof has my garden. And a view of the bridge.', 'บนดาดฟ้ามีสวนของฉัน แล้วก็เห็นสะพานด้วย'],
      [A, '...The old bridge.', '...สะพานเก่า'],
      [J, 'You know it?', 'คุณรู้จักเหรอ'],
      [A, 'Once.', 'เคย']],
    'adrian+oliver+jerome+mina': [
      [O, 'I found tins, rice, and a whole wheel of cheese.', 'ผมเจออาหารกระป๋อง ข้าวสาร แล้วก็ชีสทั้งก้อน'],
      [M, 'And I found seeds.', 'ส่วนฉันเจอเมล็ดพันธุ์'],
      [J, 'And I found bandages. Not enough.', 'ผมเจอผ้าพันแผล แต่ไม่พอ'],
      [A, 'Then we don\'t get hurt.', 'งั้นก็อย่าบาดเจ็บ']],
    'sofia+oliver+jerome+mina': [
      [J, 'Okay. Who here has done anything like this before?', 'โอเค มีใครเคยเจออะไรแบบนี้มาก่อนไหม'],
      [S, 'Marathons?', 'วิ่งมาราธอน?'],
      [O, 'Cooking competitions?', 'แข่งทำอาหาร?'],
      [M, 'Harvest season.', 'ฤดูเก็บเกี่ยว'],
      [J, '...Good enough. Let\'s go.', '...ก็พอใช้ได้ ไปกันเถอะ']],

    // ---------------------------------------------------------------- all five
    'adrian+sofia+oliver+jerome+mina': [
      [M, 'Five of us. That\'s a whole family table.', 'ห้าคน เต็มโต๊ะกินข้าวครอบครัวพอดี'],
      [O, 'I\'ll cook for all of you. Every night.', 'ผมจะทำอาหารให้ทุกคน ทุกคืนเลย'],
      [J, 'And I\'ll keep you all alive long enough to eat it.', 'ส่วนผมจะทำให้ทุกคนรอดนานพอจะได้กิน'],
      [S, 'And I\'ll find the way out.', 'ฉันจะหาทางออกเอง'],
      [A, 'Then nobody gets left behind. Not this time.', 'งั้นไม่มีใครถูกทิ้งไว้ข้างหลัง ไม่ใช่ครั้งนี้']]
  };

  const keyFor = (cast) => ORDER.filter((id) => cast.includes(id)).join('+');
  const scene = (cast) => SCENES[keyFor(cast)] || null;

  // ------------------------------------------------------------ dialogue box
  const PORTRAIT = {
    adrian: 'assets/portraits/adrian/normal.png', oliver: 'assets/portraits/oliver/normal.png', jerome: 'assets/portraits/jerome/normal.png',
    mina: 'assets/chibi-mina-color.png', sofia: 'assets/chibi-sofia.png'
  };
  const css = `
  #dlg { position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); width: min(860px, calc(100vw - 24px)); z-index: 80;
    background: rgba(6,6,8,0.94); border: 1px solid #3A3A40; box-shadow: 0 20px 50px rgba(0,0,0,.6); display: flex; gap: 16px; padding: 14px 18px 14px 14px;
    color: #EDE6D8; font: 17px/1.5 Inter, Sarabun, system-ui, sans-serif; cursor: pointer; user-select: none; }
  #dlg .pf { width: 112px; height: 112px; flex: none; background: #1A1A1E; border: 1px solid #2E2E33; overflow: hidden; }
  #dlg .pf img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 8%; }
  #dlg .pf img.chibi { object-fit: cover; object-position: 50% 0; transform: scale(1.9); transform-origin: 50% 0; }
  #dlg .tx { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  #dlg .nm { font: 26px "Bebas Neue", Impact, sans-serif; letter-spacing: 2px; color: #E0242C; line-height: 1.1; margin-bottom: 4px; }
  #dlg .ln { flex: 1; min-height: 52px; }
  #dlg .nx { align-self: flex-end; font-size: 11px; letter-spacing: 2px; color: #8E887C; animation: dlgBlink 1s steps(2) infinite; }
  #dlg .skip { position: absolute; top: -30px; right: 0; height: 24px; padding: 0 10px; background: rgba(6,6,8,.85); border: 1px solid #3A3A40; color: #8E887C; font: 600 10px Inter, sans-serif; letter-spacing: 2px; cursor: pointer; }
  #dlg-title { position: fixed; left: 50%; top: 18%; transform: translateX(-50%); z-index: 79; color: #EDE6D8; font: 48px "Bebas Neue", Impact, sans-serif; letter-spacing: 8px; text-shadow: 0 4px 20px #000; pointer-events: none; text-align: center; }
  #dlg-title small { display: block; font: 600 12px Inter, sans-serif; letter-spacing: 4px; color: #E0242C; }
  @keyframes dlgBlink { 50% { opacity: 0; } }
  @media (max-width: 600px) { #dlg { font-size: 15px; gap: 10px; } #dlg .pf { width: 76px; height: 76px; } #dlg .nm { font-size: 22px; } }`;
  let styled = false;
  function play(lines, opts = {}) {
    if (!lines || !lines.length) return Promise.resolve();
    if (!styled) { const s = document.createElement('style'); s.textContent = css; document.head.append(s); styled = true; }
    const th = typeof getLang === 'function' && getLang() === 'th';
    return new Promise((resolve) => {
      const box = document.createElement('div'); box.id = 'dlg'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-live', 'polite');
      const pf = document.createElement('div'); pf.className = 'pf';
      const tx = document.createElement('div'); tx.className = 'tx';
      const nm = document.createElement('div'); nm.className = 'nm';
      const ln = document.createElement('div'); ln.className = 'ln';
      const nx = document.createElement('div'); nx.className = 'nx'; nx.textContent = th ? '▼ แตะ / E เพื่อไปต่อ' : '▼ TAP / E TO CONTINUE';
      const skip = document.createElement('button'); skip.className = 'skip'; skip.type = 'button'; skip.textContent = th ? 'ข้าม' : 'SKIP';
      tx.append(nm, ln, nx); box.append(skip, pf, tx); document.body.append(box);
      let title = null;
      if (opts.title) { title = document.createElement('div'); title.id = 'dlg-title'; title.innerHTML = `<small>${opts.kicker || ''}</small>${opts.title}`; document.body.append(title); }
      let i = -1, full = '', shown = 0, timer = null;
      const show = () => {
        const [who, en, thText] = lines[i];
        const c = (typeof CHARACTERS !== 'undefined' && CHARACTERS.find((x) => x.id === who)) || { name: who };
        nm.textContent = c.name.toUpperCase();
        const img = document.createElement('img'); img.alt = c.name; img.src = PORTRAIT[who] || c.chibi || '';
        if (!/portraits\//.test(img.src)) img.className = 'chibi';
        pf.replaceChildren(img);
        full = th && thText ? thText : en; shown = 0; ln.textContent = '';
        clearInterval(timer);
        timer = setInterval(() => { shown += 2; ln.textContent = full.slice(0, shown); if (shown >= full.length) clearInterval(timer); }, 28);
      };
      const done = () => { clearInterval(timer); box.remove(); if (title) title.remove(); removeEventListener('keydown', onKey, true); resolve(); };
      const next = () => {
        if (shown < full.length && i >= 0) { shown = full.length; ln.textContent = full; clearInterval(timer); return; }   // first tap finishes the line
        i++; if (i >= lines.length) { done(); return; }
        if (title && i === 1) title.remove();
        show();
      };
      const onKey = (e) => {
        if (['e', 'E', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) next(); }
        else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(); }
        else e.stopPropagation();             // the game doesn't move or act while the scene is on
      };
      addEventListener('keydown', onKey, true);
      box.addEventListener('pointerdown', (e) => { if (e.target === skip) return; e.preventDefault(); next(); });
      skip.addEventListener('click', (e) => { e.stopPropagation(); done(); });
      next();
    });
  }

  window.Story = { scene, keyFor, play, SCENES, ORDER };
})();
