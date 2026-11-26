// The short lesson the 3D teacher gives on the smart board, in three languages.
// Each step: what the teacher says, which parts of the board appear, and which
// part the teacher points at.
const L = (en, si, ta) => ({ en, si, ta });

export const LESSON = {
  title: L('How a computer works', 'පරිගණකයක් ක්‍රියා කරන ආකාරය', 'கணினி எவ்வாறு இயங்குகிறது'),
  chip: L('Grade 10 ICT', '10 ශ්‍රේණිය ICT', 'தரம் 10 ICT'),
  labels: {
    input: L('Input', 'ආදානය', 'உள்ளீடு'),
    process: L('Process', 'සැකසුම', 'செயலாக்கம்'),
    output: L('Output', 'ප්‍රතිදානය', 'வெளியீடு'),
    storage: L('Storage', 'ආචයනය', 'சேமிப்பகம்')
  },
  lists: {
    input: [L('Keyboard', 'යතුරු පුවරුව', 'விசைப்பலகை'), L('Mouse', 'මූසිකය', 'சுட்டி'), L('Microphone', 'මයික්‍රෆෝනය', 'ஒலிவாங்கி')],
    process: [L('CPU', 'CPU', 'CPU'), L('The brain of the computer', 'පරිගණකයේ මොළය', 'கணினியின் மூளை')],
    output: [L('Monitor', 'මොනිටරය', 'திரை'), L('Printer', 'මුද්‍රණ යන්ත්‍රය', 'அச்சுப்பொறி'), L('Speakers', 'ස්පීකර්', 'ஒலிபெருக்கி')],
    storage: [L('Hard disk, pen drive', 'දෘඪ තැටිය, පෙන් ඩ්‍රයිව්', 'வன்தட்டு, பென் டிரைவ்')]
  },
  steps: [
    { show: ['cover'], point: null,
      say: L('Hello, and welcome. Today we learn how a computer works.',
        'ආයුබෝවන් දරුවනේ, සාදරයෙන් පිළිගන්නවා. අද අපි ඉගෙන ගන්නේ පරිගණකයක් වැඩ කරන්නේ කොහොමද කියලා.',
        'வணக்கம் மாணவர்களே, வரவேற்கிறேன். இன்று கணினி எவ்வாறு இயங்குகிறது என்று கற்போம்.') },
    { show: ['input'], point: 'input',
      say: L('The first thing a computer does is take input. Input means the data and instructions we give it.',
        'පරිගණකයක් මුලින්ම කරන්නේ ආදානය ලබා ගැනීමයි. ආදානය කියන්නේ අපි පරිගණකයට දෙන දත්ත සහ උපදෙස්.',
        'கணினி முதலில் செய்வது உள்ளீட்டைப் பெறுவது. உள்ளீடு என்பது நாம் கணினிக்கு வழங்கும் தரவுகளும் அறிவுறுத்தல்களும்.') },
    { show: ['list-input'], point: 'list-input',
      say: L('To give input we use devices like the keyboard, the mouse and the microphone. These are called input devices.',
        'ආදානය දෙන්න අපි පාවිච්චි කරන්නේ යතුරු පුවරුව, මූසිකය, මයික්‍රෆෝනය වගේ උපාංග. මේවාට කියන්නේ ආදාන උපාංග කියලා.',
        'உள்ளீட்டை வழங்க விசைப்பலகை, சுட்டி, ஒலிவாங்கி போன்ற சாதனங்களைப் பயன்படுத்துகிறோம். இவை உள்ளீட்டுச் சாதனங்கள் எனப்படும்.') },
    { show: ['arrow-1', 'process', 'list-process'], point: 'process',
      say: L('Next, that data is processed by the central processing unit. We call it the CPU for short. The CPU is the brain of the computer.',
        'ඊළඟට, ඒ දත්ත සකසන්නේ මධ්‍ය සැකසුම් ඒකකයයි. අපි එයට කෙටියෙන් CPU කියනවා. CPU එක තමයි පරිගණකයේ මොළය.',
        'அடுத்து, அந்தத் தரவைச் செயலாக்குவது மையச் செயலாக்க அலகு. அதைச் சுருக்கமாக CPU என்கிறோம். CPU தான் கணினியின் மூளை.') },
    { show: [], point: 'list-process',
      say: L('The CPU does two main jobs. One is calculating. The other is controlling the other parts of the computer.',
        'CPU එක ප්‍රධාන වැඩ දෙකක් කරනවා. එකක් ගණනය කිරීම. අනෙක පරිගණකයේ අනෙක් කොටස් පාලනය කිරීම.',
        'CPU இரண்டு முக்கிய வேலைகளைச் செய்கிறது. ஒன்று கணித்தல். மற்றது கணினியின் ஏனைய பகுதிகளைக் கட்டுப்படுத்துதல்.') },
    { show: ['arrow-2', 'output', 'list-output'], point: 'output',
      say: L('After processing, the computer gives us the result. That is called output. The monitor, the printer and the speakers are output devices.',
        'සැකසීමෙන් පස්සේ පරිගණකය අපිට ප්‍රතිඵලය දෙනවා. ඒකට කියන්නේ ප්‍රතිදානය. මොනිටරය, මුද්‍රණ යන්ත්‍රය, ස්පීකර් කියන්නේ ප්‍රතිදාන උපාංග.',
        'செயலாக்கத்தின் பின் கணினி நமக்கு முடிவைத் தருகிறது. அதுவே வெளியீடு. திரை, அச்சுப்பொறி, ஒலிபெருக்கி ஆகியவை வெளியீட்டுச் சாதனங்கள்.') },
    { show: ['arrow-3', 'storage', 'list-storage'], point: 'storage',
      say: L('Data and programs are kept for later in storage. The hard disk and the pen drive are examples of storage devices.',
        'දත්ත සහ වැඩසටහන් පසුවට තියාගන්නේ ආචයනයේ. දෘඪ තැටිය සහ පෙන් ඩ්‍රයිව් එක ආචයන උපාංග වලට උදාහරණ.',
        'தரவுகளும் நிரல்களும் பின்னர் பயன்படுத்தச் சேமிப்பகத்தில் வைக்கப்படுகின்றன. வன்தட்டு, பென் டிரைவ் ஆகியவை சேமிப்புச் சாதனங்களுக்கு உதாரணங்கள்.') },
    { show: [], point: 'input',
      say: L('Now let us take an example. Imagine you are typing a letter on a computer. Pressing the keys is the input.',
        'දැන් උදාහරණයක් බලමු. ඔබ පරිගණකයෙන් ලිපියක් ටයිප් කරනවා කියලා හිතන්න. යතුරු එබීම තමයි ආදානය.',
        'இப்போது ஓர் உதாரணத்தைப் பார்ப்போம். நீங்கள் கணினியில் ஒரு கடிதத்தைத் தட்டச்சுச் செய்கிறீர்கள் என்று வைத்துக்கொள்ளுங்கள். விசைகளை அழுத்துவதே உள்ளீடு.') },
    { show: [], point: 'process',
      say: L('The CPU turns every key you press into a letter. That is processing.',
        'ඔබ එබූ සෑම යතුරක්ම අකුරක් බවට හරවන්නේ CPU එක. ඒක තමයි සැකසීම.',
        'நீங்கள் அழுத்தும் ஒவ்வொரு விசையையும் எழுத்தாக மாற்றுவது CPU. அதுவே செயலாக்கம்.') },
    { show: [], point: 'output',
      say: L('Those letters are shown on the monitor. That is the output.',
        'ඒ අකුරු මොනිටරයේ පෙන්වනවා. ඒක තමයි ප්‍රතිදානය.',
        'அந்த எழுத்துகள் திரையில் தோன்றுகின்றன. அதுவே வெளியீடு.') },
    { show: [], point: 'storage',
      say: L('When you save the letter, it is placed in storage. So you can open it again later.',
        'ලිපිය සේව් කළාම ඒක ආචයනයේ තැන්පත් වෙනවා. ඒ නිසා පස්සේ ආයෙත් විවෘත කරගන්න පුළුවන්.',
        'கடிதத்தைச் சேமிக்கும்போது அது சேமிப்பகத்தில் வைக்கப்படுகிறது. எனவே பின்னர் மீண்டும் திறக்கலாம்.') },
    { show: ['glow'], point: null,
      say: L('Input, process, output and storage. Remember these four. Every computer works this way.',
        'ආදානය, සැකසුම, ප්‍රතිදානය, ආචයනය. මේ හතර මතක තියාගන්න. ඕනෑම පරිගණකයක් වැඩ කරන්නේ මේ විදිහටයි.',
        'உள்ளீடு, செயலாக்கம், வெளியீடு, சேமிப்பகம். இந்த நான்கையும் நினைவில் வைத்துக்கொள்ளுங்கள். எந்தக் கணினியும் இவ்வாறே இயங்குகிறது.') },
    { show: [], point: null,
      say: L('Now think for yourself. When you take a photo with a phone, what is the input? What is the output? Bring your answer to class.',
        'දැන් ඔබම හිතන්න. දුරකථනයෙන් ඡායාරූපයක් ගන්නකොට ආදානය මොකක්ද? ප්‍රතිදානය මොකක්ද? පිළිතුර පන්තියට අරගෙන එන්න.',
        'இப்போது நீங்களே சிந்தியுங்கள். தொலைபேசியில் ஒரு புகைப்படம் எடுக்கும்போது உள்ளீடு எது? வெளியீடு எது? விடையை வகுப்புக்குக் கொண்டு வாருங்கள்.') }
  ]
};

// Applies the admin's wording changes and recorded audio (saved on the server)
// on top of the lesson above.
export function withVoice(voice) {
  return {
    ...LESSON,
    steps: LESSON.steps.map((step, i) => {
      const say = { ...step.say };
      for (const lang of ['en', 'si', 'ta']) if (voice?.say?.[i]?.[lang]) say[lang] = voice.say[i][lang];
      return { ...step, say, audio: voice?.audio?.[i] || {} };
    })
  };
}
