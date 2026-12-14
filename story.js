// Story lines, said out loud as speech bubbles over a survivor's head (white text: "Adrian: อะไรนะ..").
// A line belongs to the survivor who says it; friends close enough hear it too (see HEAR in room.html).
// Every line: [speaker, English, Thai]. Lines are found by key:
//   open.<id>.<n>      the opening, when the story starts at 11:00 (everyone alone, in their own room)
//   hurt.<id>          badly hurt: everyone calls for Jerome
//   call.<from>.<to>   shouting for a friend (the CALL wheel); zombies hear it too
(() => {
  const ORDER = ['adrian', 'sofia', 'oliver', 'jerome', 'mina'];
  const A = 'adrian', S = 'sofia', O = 'oliver', J = 'jerome', M = 'mina';

  // ---------------------------------------------------------------- opening (11:00)
  const OPENING = {
    // 801: his single room, facing the old bridge
    adrian: [
      [A, 'What...?', 'อะไรนะ..'],
      [A, 'Screaming. Down the hall.', 'เสียงกรีดร้อง... มาจากปลายทางเดิน'],
      [A, 'Same hotel. Same bad luck.', 'โรงแรมเดิม... โชคร้ายเดิม'],
      [A, 'Stay sharp, old man.', 'ตั้งสติไว้ ตาแก่']],
    // 802: his friends went down to eat; he stayed in
    jerome: [
      [J, 'They went down to eat twenty minutes ago...', 'พวกนั้นลงไปกินข้าวตั้งยี่สิบนาทีแล้ว...'],
      [J, 'No signal. Nobody\'s picking up.', 'ไม่มีสัญญาณ ไม่มีใครรับสายเลย'],
      [J, 'That sound... someone out there is hurt.', 'เสียงนั่น... มีคนเจ็บอยู่ข้างนอก'],
      [J, 'Okay. Bag. Gloves. Go.', 'โอเค กระเป๋า ถุงมือ ไปได้']],
    // 1002: hiding in the wardrobe since his friends went out
    oliver: [
      [O, 'Don\'t come in, don\'t come in, don\'t come in...', 'อย่าเข้ามา อย่าเข้ามา อย่าเข้ามา...'],
      [O, 'Guys...? Is that you?', 'พวกนาย...? กลับมาแล้วเหรอ'],
      [O, 'Nobody\'s answering.', 'ไม่มีใครตอบเลย'],
      [O, 'I can\'t stay in here forever.', 'อยู่ในนี้ตลอดไปไม่ได้หรอก']],
    // 1003: in the bathroom
    sofia: [
      [S, 'Babe? ...Answer me.', 'ที่รัก...? ตอบฉันสิ'],
      [S, 'He was burning up all night. Then he just walked out.', 'เขาไข้ขึ้นทั้งคืน แล้วจู่ ๆ ก็เดินออกไป'],
      [S, 'Someone in the hall said the twelfth floor.', 'มีคนที่ทางเดินพูดถึงชั้นสิบสอง'],
      [S, 'Breathe. Then run.', 'หายใจก่อน แล้วค่อยวิ่ง']],
    // 1004: the TV just went dark
    mina: [
      [M, 'Eh? The TV went black.', 'เอ๊ะ ทีวีดับไปเฉยเลย'],
      [M, 'Did I press the wrong button again?', 'ฉันกดผิดปุ่มอีกแล้วเหรอ'],
      [M, '...Why is it so quiet?', '...ทำไมเงียบจัง'],
      [M, 'Grandpa always said: when trouble comes, check the stores first.', 'คุณตาพูดเสมอว่า ถ้ามีเรื่อง ให้เช็กเสบียงก่อน']]
  };

  // ---------------------------------------------------------------- badly hurt: everyone calls for Jerome
  const HURT = {
    oliver: [O, 'Mr. Jerome!!', 'คุณ Jerome!!'],
    mina:   [M, 'Mr. Jerome... please.', 'คุณ Jerome..ค่ะ'],
    adrian: [A, 'Jerome... where are you.', 'Jerome..อยู่ไหน'],
    sofia:  [S, 'Je-rome... help.', 'Je-rome.. ช่วยด้วย'],
    jerome: [J, 'I need to patch myself up...', 'ต้องทำแผลตัวเองแล้ว...']
  };

  // ---------------------------------------------------------------- shouting for a friend
  const CALL = {
    adrian: {
      sofia:  'Sofia! Sound off!|Sofia! ส่งเสียงมา!',
      oliver: 'Oliver! Where are you, kid?|Oliver! อยู่ไหน ไอ้หนู!',
      jerome: 'Jerome! Over here!|Jerome! ทางนี้!',
      mina:   'Mia! Answer me!|Mia! ตอบมา!' },
    sofia: {
      adrian: 'Adrian! Where are you?!|Adrian! อยู่ไหน!',
      oliver: 'Oliver! Hey, Oliver!|Oliver! เฮ้ Oliver!',
      jerome: 'Jerome! Doc, can you hear me?!|Jerome! คุณหมอ ได้ยินไหม!',
      mina:   'Mia! Mia, over here!|Mia! Mia ทางนี้!' },
    oliver: {
      adrian: 'Mr. Adrian!!|คุณ Adrian!!',
      sofia:  'Sofia! Are you there?!|พี่ Sofia! อยู่ตรงนั้นไหมครับ!',
      jerome: 'Mr. Jerome! Can you hear me?!|คุณ Jerome! ได้ยินผมไหมครับ!',
      mina:   'Mia! Where are you?!|พี่ Mia! อยู่ไหนครับ!' },
    jerome: {
      adrian: 'Adrian! Can you hear me?|Adrian! ได้ยินผมไหม!',
      sofia:  'Sofia! Tell me where you are!|Sofia! บอกหน่อยว่าอยู่ตรงไหน!',
      oliver: 'Oliver! Stay put, I\'m coming!|Oliver! อยู่ตรงนั้นนะ ผมกำลังไป!',
      mina:   'Mia! Are you hurt?|Mia! บาดเจ็บรึเปล่า!' },
    mina: {
      adrian: 'Mr. Adrian! Over here!|คุณ Adrian คะ! ทางนี้ค่ะ!',
      sofia:  'Sofia! Where are you?|คุณ Sofia คะ! อยู่ไหนคะ!',
      oliver: 'Oliver! Oliver, it\'s me!|Oliver! นี่ฉันเองนะ!',
      jerome: 'Mr. Jerome! Please!|คุณ Jerome คะ!' }
  };

  // ---------------------------------------------------------------- lookups
  const LINES = {};
  Object.entries(OPENING).forEach(([id, list]) => list.forEach((l, i) => { LINES[`open.${id}.${i}`] = l; }));
  Object.entries(HURT).forEach(([id, l]) => { LINES[`hurt.${id}`] = l; });
  Object.entries(CALL).forEach(([from, to]) => Object.entries(to).forEach(([t, s]) => { const [en, th] = s.split('|'); LINES[`call.${from}.${t}`] = [from, en, th]; }));

  const th = () => typeof getLang === 'function' && getLang() === 'th';
  const line = (k) => LINES[k] || null;
  const text = (k) => { const l = LINES[k]; return l ? (th() && l[2] ? l[2] : l[1]) : ''; };
  const opening = (id) => (OPENING[id] || []).map((_, i) => `open.${id}.${i}`);

  // ---------------------------------------------------------------- chapter card (a few seconds, doesn't stop play)
  function title(opts = {}) {
    const el = document.createElement('div');
    el.setAttribute('aria-live', 'polite');
    el.style.cssText = 'position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:79;color:#EDE6D8;font:48px "Bebas Neue",Impact,sans-serif;' +
      'letter-spacing:8px;text-shadow:0 4px 20px #000;pointer-events:none;text-align:center;transition:opacity 1s;';
    el.innerHTML = `<small style="display:block;font:600 12px Inter,sans-serif;letter-spacing:4px;color:#E0242C">${opts.kicker || ''}</small>${opts.title || ''}`;
    document.body.append(el);
    setTimeout(() => { el.style.opacity = '0'; }, opts.ms || 3200);
    setTimeout(() => el.remove(), (opts.ms || 3200) + 1100);
  }

  window.Story = { ORDER, line, text, opening, title, OPENING, HURT, CALL };
})();
