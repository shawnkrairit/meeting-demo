// Thai places and their official English spelling. A small model gets these wrong ("Samut Songkhram" for สมุทรปราการ), so the ones that were
// said in the meeting go into its instructions.
const LIST = `กรุงเทพ=Bangkok กระบี่=Krabi กาญจนบุรี=Kanchanaburi กาฬสินธุ์=Kalasin กำแพงเพชร=Kamphaeng Phet ขอนแก่น=Khon Kaen จันทบุรี=Chanthaburi ฉะเชิงเทรา=Chachoengsao ชลบุรี=Chon Buri ชัยนาท=Chai Nat
ชัยภูมิ=Chaiyaphum ชุมพร=Chumphon เชียงราย=Chiang Rai เชียงใหม่=Chiang Mai นครนายก=Nakhon Nayok นครปฐม=Nakhon Pathom นครพนม=Nakhon Phanom นครราชสีมา=Nakhon Ratchasima โคราช=Korat นครศรีธรรมราช=Nakhon Si Thammarat
นครสวรรค์=Nakhon Sawan นนทบุรี=Nonthaburi นราธิวาส=Narathiwat บึงกาฬ=Bueng Kan บุรีรัมย์=Buri Ram ปทุมธานี=Pathum Thani ประจวบคีรีขันธ์=Prachuap Khiri Khan ปราจีนบุรี=Prachin Buri ปัตตานี=Pattani อยุธยา=Ayutthaya
พะเยา=Phayao พังงา=Phangnga พัทลุง=Phatthalung พิจิตร=Phichit พิษณุโลก=Phitsanulok เพชรบุรี=Phetchaburi เพชรบูรณ์=Phetchabun ภูเก็ต=Phuket มหาสารคาม=Maha Sarakham มุกดาหาร=Mukdahan แม่ฮ่องสอน=Mae Hong Son
ยโสธร=Yasothon ยะลา=Yala ร้อยเอ็ด=Roi Et ระนอง=Ranong ระยอง=Rayong ราชบุรี=Ratchaburi ลพบุรี=Lop Buri ลำปาง=Lampang ลำพูน=Lamphun ศรีสะเกษ=Si Sa Ket สกลนคร=Sakon Nakhon สงขลา=Songkhla สตูล=Satun สมุทรปราการ=Samut Prakan
สมุทรสงคราม=Samut Songkhram สมุทรสาคร=Samut Sakhon สระแก้ว=Sa Kaeo สระบุรี=Saraburi สิงห์บุรี=Sing Buri สุโขทัย=Sukhothai สุพรรณบุรี=Suphan Buri สุราษฎร์ธานี=Surat Thani สุรินทร์=Surin หนองคาย=Nong Khai
หนองบัวลำภู=Nong Bua Lam Phu อ่างทอง=Ang Thong อำนาจเจริญ=Amnat Charoen อุดร=Udon Thani อุตรดิตถ์=Uttaradit อุทัยธานี=Uthai Thani อุบล=Ubon Ratchathani เลย!=Loei ตาก!=Tak แพร่!=Phrae น่าน!=Nan ตรัง!=Trang ตราด!=Trat
พัทยา=Pattaya หัวหิน=Hua Hin หาดใหญ่=Hat Yai ศรีราชา=Si Racha เกาะสมุย=Ko Samui แหลมฉบัง=Laem Chabang รังสิต=Rangsit บางแค=Bang Khae บางกะปิ=Bang Kapi บางเขน=Bang Khen บางซื่อ=Bang Sue บางนา=Bang Na บางรัก=Bang Rak
บางพลี=Bang Phli บางแสน=Bang Saen ลาดพร้าว=Lat Phrao ลาดกระบัง=Lat Krabang ปิ่นเกล้า=Pin Klao สีลม=Si Lom สาทร=Sathon สุขุมวิท=Sukhumvit ทองหล่อ=Thong Lo เอกมัย=Ekkamai อโศก=Asok อารีย์=Ari พญาไท=Phaya Thai ราชเทวี=Ratchathewi
ปทุมวัน=Pathum Wan จตุจักร=Chatuchak ดอนเมือง=Don Mueang สุวรรณภูมิ=Suvarnabhumi หลักสี่=Lak Si มีนบุรี=Min Buri มักกะสัน=Makkasan ห้วยขวาง=Huai Khwang ดินแดง=Din Daeng พระโขนง=Phra Khanong คลองเตย=Khlong Toei อ่อนนุช=On Nut
พระราม 9=Rama IX พระราม 4=Rama IV แจ้งวัฒนะ=Chaeng Watthana รัชดา=Ratchada เยาวราช=Yaowarat ธนบุรี=Thon Buri นิมมาน=Nimman`
  .split(/\s(?=[ก-๙]+(?: \d)?!?=)/).map((x) => x.trim().split('=')).map(([th, en]) => ({ th: th.replace('!', ''), en, plain: !th.endsWith('!') }));
// ลาดพร้าว is written Lat Phrao, Lad Prao, Ladprao: compared without spaces, h and the endings that change.
const bare = (x) => x.toLowerCase().replace(/[^a-z0-9]/g, '').replace(/d(?=[^aeiou]|$)/g, 't').replace(/([ptk])h/g, '$1');

/** The places in a text: [{ th, en }]. Short names that are also everyday words (เลย, ตาก) count only after จังหวัด or สาขา. */
export function placesIn(text, most = 24) {
  const words = String(text).split(/[^A-Za-z0-9]+/).filter((w) => /[A-Za-z]/.test(w)).map(bare), latin = new Set();
  words.forEach((w, i) => { for (let n = 0, all = ''; n < 3 && i + n < words.length; n++) latin.add(all += words[i + n]); });
  return LIST.filter((p) => (p.plain ? text.includes(p.th) : new RegExp(`(จังหวัด|สาขา)${p.th}`).test(text)) || (p.plain && bare(p.en).length > 2 && latin.has(bare(p.en)))).slice(0, most).map(({ th, en }) => ({ th, en }));
}
