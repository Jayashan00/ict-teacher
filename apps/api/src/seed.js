// Starting content. Text marked as a placeholder, and the sample lessons, are
// meant to be replaced through the admin panel.
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';

const L = (en, si = '', ta = '') => ({ en, si, ta });
const lesson = (en, si, ta) => ({ id: crypto.randomUUID(), title: L(en, si, ta), notesUrl: null, tuteUrl: null, videoUrl: '' });

export function seed() {
  const profile = {
    brand: 'ICT Class',
    name: 'Yasiru Rathnayaka',
    role: L('ICT teacher', 'ICT ගුරුවරයා', 'ICT ஆசிரியர்'),
    headline: L('ICT made simple, from Grade 6 to A/L.', '6 ශ්‍රේණියේ සිට උසස් පෙළ දක්වා ICT සරලව.', 'தரம் 6 முதல் உயர் தரம் வரை ICT எளிமையாக.'),
    intro: L(
      'Lesson-wise notes, tutes and videos for every class, in Sinhala, Tamil and English.',
      'සෑම පන්තියකටම පාඩමෙන් පාඩමට සටහන්, ටියුට් සහ වීඩියෝ, සිංහල, දෙමළ සහ ඉංග්‍රීසි භාෂාවෙන්.',
      'ஒவ்வொரு வகுப்புக்கும் பாடம் வாரியான குறிப்புகள், டியூட்கள் மற்றும் வீடியோக்கள், சிங்களம், தமிழ் மற்றும் ஆங்கிலத்தில்.'
    ),
    about: L(
      'Write a short introduction here: where you studied, how long you have taught ICT, and how your classes run. You can edit this text in the admin panel.',
      'මෙහි කෙටි හැඳින්වීමක් ලියන්න: ඔබ අධ්‍යාපනය ලැබූ ස්ථානය, ICT ඉගැන්වූ කාලය සහ ඔබේ පන්ති පැවැත්වෙන ආකාරය. මෙම පෙළ පරිපාලක පුවරුවෙන් සංස්කරණය කළ හැක.',
      'இங்கே ஒரு சிறு அறிமுகத்தை எழுதுங்கள்: நீங்கள் கற்ற இடம், ICT கற்பித்த காலம், உங்கள் வகுப்புகள் நடைபெறும் விதம். இந்த உரையை நிர்வாகப் பக்கத்தில் திருத்தலாம்.'
    ),
    quals: [L('Add your qualifications in the admin panel', 'ඔබේ සුදුසුකම් පරිපාලක පුවරුවෙන් එක් කරන්න', 'உங்கள் தகைமைகளை நிர்வாகப் பக்கத்தில் சேர்க்கவும்')],
    greeting: L(
      'Hello, and welcome to my ICT class. Choose your grade and start learning with lesson-wise notes, tutes and videos.',
      'ආයුබෝවන්, මගේ ICT පන්තියට සාදරයෙන් පිළිගනිමු. ඔබේ ශ්‍රේණිය තෝරා සටහන්, ටියුට් සහ වීඩියෝ සමඟ ඉගෙනීම අරඹන්න.',
      'வணக்கம், எனது ICT வகுப்புக்கு வரவேற்கிறேன். உங்கள் தரத்தைத் தேர்ந்தெடுத்து குறிப்புகள், டியூட்கள் மற்றும் வீடியோக்களுடன் கற்கத் தொடங்குங்கள்.'
    ),
    greetingClips: { en: null, si: null, ta: null },
    ai: { status: 'none', error: '' },
    phone: '+94 77 000 0000',
    whatsapp: '94770000000',
    email: 'hello@example.lk',
    address: L('Colombo, Sri Lanka', 'කොළඹ, ශ්‍රී ලංකාව', 'கொழும்பு, இலங்கை'),
    hours: L('Monday to Saturday, 8 am to 8 pm', 'සඳුදා සිට සෙනසුරාදා, පෙ.ව. 8 සිට ප.ව. 8 දක්වා', 'திங்கள் முதல் சனி, காலை 8 முதல் இரவு 8 வரை'),
    heroImage: '/teacher-cutout.webp',
    depthImage: '/teacher-depth.jpg',
    aboutImage: '/teacher-about.jpg',
    faceImage: null,
    avatarUrl: null
  };

  const grade = (n, lessons = []) => ({ id: `grade-${n}`, group: 'ol', grade: n, title: L(`Grade ${n}`, `${n} ශ්‍රේණිය`, `தரம் ${n}`), lessons });
  const programs = [
    grade(6), grade(7), grade(8), grade(9),
    grade(10, [
      lesson('Information and Communication Technology', 'තොරතුරු හා සන්නිවේදන තාක්ෂණය', 'தகவல் தொடர்பாடல் தொழினுட்பம்'),
      lesson('Fundamentals of a computer system', 'පරිගණක පද්ධතියක මූලිකාංග', 'கணினி முறைமையின் அடிப்படைகள்'),
      lesson('Data representation methods', 'දත්ත නිරූපණ ක්‍රම', 'தரவு வகைகுறிப்பு முறைகள்'),
      lesson('Logic gates with Boolean functions', 'බූලීය ශ්‍රිත සහිත තාර්කික ද්වාර', 'பூலியன் சார்புகளுடன் தர்க்கப் படலைகள்'),
      lesson('Operating systems', 'මෙහෙයුම් පද්ධති', 'பணிசெயல் முறைமைகள்')
    ]),
    grade(11, [
      lesson('Programming', 'ක්‍රමලේඛනය', ''),
      lesson('Systems development life cycle', 'පද්ධති සංවර්ධන ජීවන චක්‍රය', ''),
      lesson('The Internet and electronic mail', 'අන්තර්ජාලය සහ විද්‍යුත් තැපෑල', ''),
      lesson('Web development', 'වෙබ් අඩවි සංවර්ධනය', '')
    ]),
    { id: 'al-2028', group: 'al', title: L('2028 A/L', '2028 උසස් පෙළ', '2028 உயர் தரம்'),
      lessons: [lesson('Concept of ICT', '', ''), lesson('Introduction to computers', '', ''), lesson('Data representation', '', ''), lesson('Digital circuits', '', ''), lesson('Operating systems', '', '')] },
    { id: 'al-2029', group: 'al', title: L('2029 A/L', '2029 උසස් පෙළ', '2029 உயர் தரம்'), lessons: [] },
    { id: 'al-fast-track', group: 'al', title: L('One-year fast track programme', 'එක් අවුරුදු වේගවත් වැඩසටහන', 'ஒரு வருட விரைவுத் திட்டம்'), lessons: [] }
  ];

  const email = (process.env.ADMIN_EMAIL || 'admin@example.lk').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'ict-admin';
  return { profile, programs, messages: [], admins: [{ id: crypto.randomUUID(), email, passwordHash: bcrypt.hashSync(password, 10) }] };
}
