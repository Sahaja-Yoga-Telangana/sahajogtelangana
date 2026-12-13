import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import type { IconType } from 'react-icons';
import { FiArrowRight, FiBookOpen, FiHeadphones, FiMapPin, FiSmartphone } from 'react-icons/fi';
import SeoJsonLd from '@/components/SeoJsonLd';
import DailyTalkOfTheDay from '@/components/DailyTalkOfTheDay';
import { absoluteUrl, pageMetadata } from '@/lib/seo';
import { getRequestLocale } from '@/lib/serverLocale';

const content = {
  en: {
    heroEyebrow: 'Beginner-friendly daily practice',
    heroTitle: 'Experience Self-Realization & Daily Meditation',
    heroBody:
      'Discover an effortless 10-minute meditation routine you can practice anywhere. Follow the simple Self-Realization steps below, gently balance your subtle channels, and settle into inner stillness.',
    needLabel: 'What you need:',
    need: 'A quiet spot, a chair or floor cushion, and 10 undisturbed minutes.',
    rhythmLabel: 'Best rhythm:',
    rhythm: 'Once in the morning and evening. Keep it gentle, without force or expectation.',
    ctaPrimary: 'Begin Self-Realization',
    ctaSecondary: 'Balancing Steps',
    ctaCenters: 'Find a Free Center',

    realizationEyebrow: 'First Experience',
    realizationTitle: 'Experience Self-Realization at home',
    realizationIntro:
      'Sit comfortably with your shoes off, back relaxed, and left hand resting palm-up on your lap. Close your eyes gently and follow the seven guided steps below using your right hand.',
    beforeNotes: [
      'Sit comfortably on a chair or floor cushion with bare feet if possible',
      'Keep your left palm open on your lap throughout',
      'Close your eyes softly and address the inner Mother / Kundalini respectfully',
      'If distracted by a thought, forgive yourself and let it pass without effort',
    ],
    portraitCaption: 'Practice with sincere attention before Shri Mataji’s photograph or simply in quiet inward stillness.',
    afterTitle: 'After step 7, sit silently for 2–3 minutes',
    afterBody:
      'Keep both palms facing upward on your lap with eyes closed. Gently notice the top of your head or the center of your palms—many beginners feel a cool or warm breeze, tingling on the fingertips, or a calm mental quiet.',
    realizationSteps: [
      {
        place: 'Right hand on the left side of your chest (Heart)',
        affirmation: '“Mother, am I the Spirit?”',
        hint: 'Ask silently from the heart 3 times',
      },
      {
        place: 'Right hand on your upper abdomen, just below the ribs on the left',
        affirmation: '“Mother, am I my own master?”',
        hint: 'Ask silently 3 times',
      },
      {
        place: 'Right hand on your lower abdomen, at the left hip crease',
        affirmation: '“Mother, please give me Pure Knowledge.”',
        hint: 'Request silently 6 times',
      },
      {
        place: 'Bring right hand back to your upper left abdomen',
        affirmation: '“Mother, I am my own master.”',
        hint: 'Affirm gently 3 times',
      },
      {
        place: 'Bring right hand back over the Heart (left chest)',
        affirmation: '“Mother, I am the Spirit.”',
        hint: 'Affirm gently 3 times',
      },
      {
        place: 'Place right hand across your forehead and tilt your head slightly forward',
        affirmation: '“Mother, I forgive everyone, including myself.”',
        hint: 'Say sincerely a few times without recalling names',
      },
      {
        place: 'Place palm center firmly on top of your head (Sahasrara) and gently rotate the scalp clockwise 7 times',
        affirmation: '“Mother, please give me my Self-Realization.”',
        hint: 'Slowly lower your hand back onto your lap and rest in silence',
      },
    ],

    stepsHeader: [
      'Balancing Our Channels',
      'Settle left, right, and central energy before meditation',
      'If your mind feels sluggish or overactive, use these three simple elemental balancing steps for 2–3 minutes.',
    ],
    steps: [
      {
        tag: 'Step 01 · Left Channel',
        title: 'Clearing the left channel',
        why: 'Calms heaviness, over-emotionality, or dwelling on past regrets through the Earth element.',
        image: '/meditation-steps/1.png',
        posture: 'Rest your left palm open on your lap and point your right hand downward toward Mother Earth (or rest it on the ground).',
        affirmation: '“Mother, please clear my left channel and absorb all past heaviness into the Earth.”',
      },
      {
        tag: 'Step 02 · Right Channel',
        title: 'Clearing the right channel',
        why: 'Cools mental restlessness, over-planning, worry, and stress through the Ether / Sky element.',
        image: '/meditation-steps/2.png',
        posture: 'Keep your right palm open on your lap and raise your left hand bent at the elbow, palm facing behind/upward.',
        affirmation: '“Mother, please clear my right channel and release all stress and over-activity into the Sky.”',
      },
      {
        tag: 'Step 03 · Central Channel',
        title: 'Settling into balance',
        why: 'Once both sides calm down, attention rises effortlessly into Thoughtless Awareness (Nirvichara Samadhi).',
        image: '/meditation-steps/3.png',
        posture: 'Rest both hands palm-up on your lap and place your gentle attention above the top of your head (Sahasrara).',
        affirmation: '“Mother, please grant us thoughtless awareness and keep us in inner peace.”',
      },
    ],

    subtleHeader: [
      'Subtle Balance',
      'Understand the subtle system',
      'Inside every human being lies a subtle network of three vertical channels (Nadis) and seven energy centers (Chakras) awakened gently by the Kundalini.',
    ],
    subtleChannels: [
      {
        title: 'Left Channel (Ida Nadi — Moon / Past)',
        body: 'Governs our emotions, desires, and connection with the past. Balancing it lifts lethargy and self-doubt so we feel naturally joyful and motivated.',
      },
      {
        title: 'Right Channel (Pingala Nadi — Sun / Future)',
        body: 'Governs physical activity, planning, and thoughts about the future. Clearing it calms mental overdrive, tension, and anxiety.',
      },
      {
        title: 'Central Channel (Sushumna Nadi — Balance & Ascent)',
        body: 'The middle path of spiritual evolution in the present moment. When the Kundalini ascends here, you enter deep peace beyond anxious thoughts.',
      },
    ],
    subtleFootnote: 'Seven main Chakras along the spine nourish physical, emotional, and creative qualities automatically as the Kundalini passes through them.',

    expectHeader: [
      'What to Expect',
      'How a typical daily or weekly session flows',
      'Whether you meditate alone at home or join a free weekly center in Telangana, every session is relaxed, unhurried, and welcoming.',
    ],
    expectSteps: [
      ['Arrive and settle.', 'Take a seat comfortably and let the rush of the day drop away.'],
      ['Guided Self-Realization.', 'Awaken your inner energy gently at your own pace with eyes closed.'],
      ['Silent collective meditation.', 'Sit quietly for 5–10 minutes in Thoughtless Awareness, letting thoughts pass.'],
      ['Clear & balance.', 'Use quick Left / Right hand postures or an evening salt-water footsoak whenever needed.'],
      ['Simple home guidance.', 'Take away practical ways to keep your attention balanced during work or study.'],
      ['Open conversation.', 'Ask volunteers any questions openly in a friendly, non-commercial atmosphere.'],
    ],
    goodToKnowTitle: 'Good to know',
    goodToKnow: [
      {
        title: 'Always 100% free',
        body: 'Sahaja Yoga classes, materials, and local centers never charge fees or ask for donations.',
      },
      {
        title: 'Chair or floor seating',
        body: 'You never need difficult postures or flexible joints—sitting comfortably on a chair works equally well.',
      },
      {
        title: 'Evening salt-water footsoak',
        body: 'Soaking feet in warm or cool water with a handful of salt for 10 minutes before bedtime absorbs deep fatigue cleanly.',
      },
      {
        title: 'Weekly local sessions',
        body: 'Meditating together at one of our 30+ Telangana centers helps beginners feel peaceful vibrations far more easily.',
      },
    ],

    resourcesHeader: [
      'Practice Resources',
      'Continue your meditation at home',
      'Download our printable guide, try guided audio sessions, or find a free center near you.',
    ],
    featureCards: [
      {
        title: 'Meditation & Balancing Guide (PDF)',
        description: 'Printable step-by-step reference covering Self-Realization, channel clearing, and footsoak instructions.',
        href: '/Meditation-and-Balancing-Guide.pdf',
        label: 'Download PDF',
        icon: 'book',
      },
      {
        title: 'Guided Online Meditation',
        description: 'Listen to calm guided meditations to deepen your silent daily practice anytime.',
        href: 'https://wemeditate.com/meditations',
        label: 'Listen Now',
        icon: 'audio',
      },
      {
        title: 'We Meditate 21-Day Path',
        description: 'Follow structured daily sessions in the free We Meditate mobile app.',
        icon: 'app',
      },
    ],
    stores: ['Download on App Store', 'Get it on Google Play'],
    journeyBannerTitle: 'Ready to meditate with others nearby?',
    journeyBannerBody: 'Browse weekly sessions across Hyderabad by day and time, or answer 3 quick questions to get a personal recommendation.',
    journeyPrimary: 'Browse Centers',
    journeySecondary: 'Personalize My Path',
    talkHeader: [
      'Talk of the Day',
      'Meditate with today’s talk',
      'Listen to a short excerpt from Shri Mataji and rest gently in thoughtless awareness afterward.',
    ],
  },
  te: {
    heroEyebrow: 'ప్రారంభికులకు అనువైన నిత్య సాధన',
    heroTitle: 'స్వీయ సాక్షాత్కారం & రోజువారీ ధ్యానాన్ని అనుభవించండి',
    heroBody:
      'ఎక్కడైనా సులభంగా చేయగల 10 నిమిషాల సహజ యోగ ధ్యానాన్ని ప్రారంభించండి. క్రింది సరళమైన దశలను అనుసరించి నాళాలను సమతుల్యం చేసుకుని ప్రశాంతతలో నిలవండి.',
    needLabel: 'మీకు కావలసింది:',
    need: 'నిశ్శబ్దమైన చోటు, కుర్చీ లేదా కుషన్, మరియు 10 నిమిషాల ప్రశాంత సమయం.',
    rhythmLabel: 'సరైన క్రమం:',
    rhythm: 'ఉదయం మరియు సాయంత్రం — బలవంతం లేకుండా మృదువుగా సాధన చేయండి.',
    ctaPrimary: 'సాక్షాత్కారం ప్రారంభించండి',
    ctaSecondary: 'నాళాల సమతుల్యత',
    ctaCenters: 'సమీప కేంద్రాలు చూడండి',

    realizationEyebrow: 'మొదటి అనుభవం',
    realizationTitle: 'ఇంట్లోనే స్వీయ సాక్షాత్కారాన్ని పొందండి',
    realizationIntro:
      'పాదరక్షలు తీసివేసి సౌకర్యవంతంగా కూర్చోండి. ఎడమ చేయిని అరచేయి పైకి ఉండేలా ఒడిలో ఉంచి, కళ్లు మృదువుగా మూసుకుని కుడి చేయితో క్రింది ఏడు దశలను అనుసరించండి.',
    beforeNotes: [
      'కుర్చీ లేదా నేలపై సౌకర్యవంతంగా, సాధ్యమైతే చెప్పులు లేకుండా కూర్చోండి',
      'సాధన అంతటా ఎడమ అరచేయిని తెరిచి ఒడిలో ఉంచండి',
      'కళ్లు మూసుకుని మీ లోపల ఉన్న తల్లి శక్తిని గౌరవంగా ప్రార్థించండి',
      'ఆలోచనలు వస్తే వాటితో పోరాడకండి — మృదువుగా క్షమించి వదిలేయండి',
    ],
    portraitCaption: 'శ్రీమాతాజీ చిత్రం ముందు లేదా ప్రశాంత నిశ్శబ్దంలో హృదయపూర్వకంగా సాధన చేయండి.',
    afterTitle: '7వ దశ తర్వాత 2–3 నిమిషాలు నిశ్శబ్దంగా కూర్చోండి',
    afterBody:
      'రెండు అరచేతులను పైకి ఉంచి కళ్లు మూసుకుని కూర్చోండి. మీ అరచేతులు మరియు తల పైభాగంలో చల్లని లేదా వెచ్చని చైతన్య స్పర్శను మృదువుగా గమనించండి.',
    realizationSteps: [
      {
        place: 'కుడి చేయిని ఛాతీ ఎడమ వైపున (హృదయం వద్ద) ఉంచండి',
        affirmation: '“మాతాజీ, నేను ఆత్మస్వరూపుడనా?”',
        hint: 'మనసులో 3 సార్లు అడగండి',
      },
      {
        place: 'కుడి చేయిని పొత్తికడుపు పైభాగంలో ఎడమ ప్రక్కన ఉంచండి',
        affirmation: '“మాతాజీ, నేను నాకు నేనే గురువునా?”',
        hint: 'మనసులో 3 సార్లు అడగండి',
      },
      {
        place: 'కుడి చేయిని పొత్తికడుపు క్రింది భాగంలో ఎడమ వైపున ఉంచండి',
        affirmation: '“మాతాజీ, దయచేసి నాకు శుద్ధ జ్ఞానాన్ని ప్రసాదించండి.”',
        hint: 'మనసులో 6 సార్లు ప్రార్థించండి',
      },
      {
        place: 'కుడి చేయిని తిరిగి పొత్తికడుపు పైభాగం ఎడమ వైపున ఉంచండి',
        affirmation: '“మాతాజీ, నేను నాకు నేనే గురువును.”',
        hint: '3 సార్లు దృఢంగా మనసులో చెప్పండి',
      },
      {
        place: 'కుడి చేయిని తిరిగి హృదయం వద్ద ఉంచండి',
        affirmation: '“మాతాజీ, నేను శుద్ధ ఆత్మస్వరూపుడను.”',
        hint: '3 సార్లు మనసులో చెప్పండి',
      },
      {
        place: 'కుడి చేయిని నుదుటిపై ఉంచి తలను కొద్దిగా ముందుకు వంచండి',
        affirmation: '“మాతాజీ, నేను అందరినీ క్షమిస్తున్నాను, నన్ను నేను కూడా క్షమిస్తున్నాను.”',
        hint: 'ఎవరి పేరూ తలచుకోకుండా హృదయపూర్వకంగా చెప్పండి',
      },
      {
        place: 'కుడి అరచేయి మధ్య భాగాన్ని తల పైభాగంలో (బ్రహ్మరంధ్రంపై) ఉంచి గడియార దిశలో 7 సార్లు మెల్లగా తిప్పండి',
        affirmation: '“మాతాజీ, దయచేసి నాకు స్వీయ సాక్షాత్కారాన్ని ప్రసాదించండి.”',
        hint: 'తర్వాత చేయిని ఒడిలో ఉంచి నిశ్శబ్దంగా కూర్చోండి',
      },
    ],

    stepsHeader: [
      'మన నాళాల సమతుల్యత',
      'ధ్యానానికి ముందు ఎడమ, కుడి, మధ్య నాళాలను ప్రశాంతపరచండి',
      'ఆలోచనలు ఎక్కువగా లేదా అలసటగా అనిపించినప్పుడు ఈ మూడు సరళమైన దశలను 2–3 నిమిషాలు చేయండి.',
    ],
    steps: [
      {
        tag: 'దశ 01 · ఎడమ నాళం',
        title: 'ఎడమ నాళం శుభ్రపరచడం',
        why: 'భూతత్వం సహాయంతో గత ఆలోచనలు, భావోద్వేగ భారాన్ని ప్రశాంతపరుస్తుంది.',
        image: '/meditation-steps/1.png',
        posture: 'ఎడమ అరచేయిని ఒడిలో ఉంచి, కుడి చేయిని నేల వైపు (భూమాత వైపు) చూపండి.',
        affirmation: '“మాతాజీ, దయచేసి నా ఎడమ నాళాన్ని శుభ్రపరచి గత భారాన్ని భూమిలోకి తీసుకోండి.”',
      },
      {
        tag: 'దశ 02 · కుడి నాళం',
        title: 'కుడి నాళం శుభ్రపరచడం',
        why: 'ఆకాశ తత్వంతో అధిక ఆలోచనలు, భవిష్యత్తు ఆందోళన మరియు మానసిక ఒత్తిడిని తగ్గిస్తుంది.',
        image: '/meditation-steps/2.png',
        posture: 'కుడి అరచేయిని ఒడిలో ఉంచి, ఎడమ చేయిని మోచేతి వద్ద వంచి అరచేయిని పైకి/వెనుకకు ఉంచండి.',
        affirmation: '“మాతాజీ, దయచేసి నా కుడి నాళాన్ని శుభ్రపరచి ఒత్తిడిని ఆకాశంలోకి వదిలివేయండి.”',
      },
      {
        tag: 'దశ 03 · మధ్య నాళం',
        title: 'సమతుల్యతలోకి చేరడం',
        why: 'రెండు వైపులా ప్రశాంతం అయిన తర్వాత నిర్విచార చైతన్య స్థితి సహజంగా కలుగుతుంది.',
        image: '/meditation-steps/3.png',
        posture: 'రెండు చేతులను ఒడిలో ఉంచి తల పైభాగం (సహస్రారం) వద్ద ధ్యాస ఉంచండి.',
        affirmation: '“మాతాజీ, దయచేసి మాకు నిర్విచార చైతన్య స్థితిని మరియు శాంతిని ప్రసాదించండి.”',
      },
    ],

    subtleHeader: [
      'సూక్ష్మ సమతుల్యత',
      'సూక్ష్మ వ్యవస్థను అర్థం చేసుకోండి',
      'ప్రతి మానవునిలో కుండలిని శక్తి మేల్కొల్పే మూడు ప్రధాన నాళాలు మరియు ఏడు చక్రాలు ఉన్నాయి.',
    ],
    subtleChannels: [
      {
        title: 'ఎడమ నాళం (ఇడా నాడి — చంద్ర / గతం)',
        body: 'భావోద్వేగాలు, కోరికలు మరియు గతాన్ని నియంత్రిస్తుంది. దీనిని శుభ్రపరచడం వల్ల ఉత్సాహం, ఆనందం పెరుగుతాయి.',
      },
      {
        title: 'కుడి నాళం (పింగళా నాడి — సూర్య / భవిష్యత్తు)',
        body: 'ఆలోచనలు, ప్రణాళికలు, భవిష్యత్తు కార్యాచరణకు సంబంధించినది. దీనిని ప్రశాంతపరచడం వల్ల ఒత్తిడి తగ్గుతుంది.',
      },
      {
        title: 'మధ్య నాళం (సుషుమ్న నాడి — సమతుల్యత & ఆరూఢి)',
        body: 'వర్తమాన క్షణంలో ఉండే సమతుల్య మార్గం. కుండలిని దీని ద్వారా ప్రవహించినప్పుడు లోతైన శాంతి కలుగుతుంది.',
      },
    ],
    subtleFootnote: 'వెన్నెముక వెంబడి ఉన్న ఏడు చక్రాలు కుండలిని శక్తి ద్వారా సహజంగా సమతుల్యమవుతాయి.',

    expectHeader: [
      'మీరు ఏమి ఆశించవచ్చు',
      'సాధారణ ధ్యాన సెషన్ ఎలా సాగుతుంది',
      'మీరు ఇంట్లో సాధన చేసినా లేదా సమీప కేంద్రంలో పాల్గొన్నా, ప్రతి సెషన్ ప్రశాంతంగా, సులభంగా ఉంటుంది.',
    ],
    expectSteps: [
      ['రాగానే ప్రశాంతపడండి.', 'సౌకర్యవంతంగా కూర్చుని రోజువారీ ఒత్తిడిని వదిలేయండి.'],
      ['స్వీయ సాక్షాత్కారం.', 'కళ్లు మూసుకుని మీ అంతర్గత శక్తిని మృదువుగా మేల్కొల్పండి.'],
      ['నిశ్శబ్ద సామూహిక ధ్యానం.', 'నిర్విచార స్థితిలో 5–10 నిమిషాలు ప్రశాంతంగా కూర్చోండి.'],
      ['నాళాల సమతుల్యత.', 'అవసరమైనప్పుడు సులభమైన సమతుల్య పద్ధతులు లేదా ఉప్పు నీటి ఫుట్‌సోక్ చేయండి.'],
      ['ఇంటి సాధన మార్గదర్శనం.', 'రోజువారీ పనుల్లోనూ ప్రశాంతత నిలుపుకునే చిట్కాలు నేర్చుకోండి.'],
      ['సందేహాల నివృత్తి.', 'వాలంటీర్లతో స్నేహపూర్వక వాతావరణంలో మీ ప్రశ్నలు పంచుకోండి.'],
    ],
    goodToKnowTitle: 'తెలుసుకోవాల్సినవి',
    goodToKnow: [
      {
        title: 'ఎల్లప్పుడూ ఉచితం',
        body: 'సహజ యోగ తరగతులు, కేంద్రాలు, మార్గదర్శకాలు పూర్తిగా ఉచితం.',
      },
      {
        title: 'కుర్చీ లేదా నేల',
        body: 'కష్టమైన ఆసనాలు అవసరం లేదు — కుర్చీలో కూర్చుని కూడా సులభంగా ధ్యానం చేయవచ్చు.',
      },
      {
        title: 'సాయంత్రం ఫుట్‌సోక్',
        body: 'రాత్రి పడుకునే ముందు ఉప్పు వేసిన నీటిలో 10 నిమిషాలు పాదాలు ఉంచడం అలసటను తగ్గిస్తుంది.',
      },
      {
        title: 'వారాంత సమీప కేంద్రాలు',
        body: 'తెలంగాణలోని 30+ కేంద్రాలలో సామూహిక ధ్యానం వల్ల లోతైన అనుభూతి కలుగుతుంది.',
      },
    ],

    resourcesHeader: [
      'సాధన వనరులు',
      'ఇంట్లో మీ ధ్యానాన్ని కొనసాగించండి',
      'డౌన్‌లోడ్ చేసుకోగల గైడ్, ఆన్‌లైన్ ధ్యానాలు, లేదా మీకు సమీప కేంద్రం ఎంచుకోండి.',
    ],
    featureCards: [
      {
        title: 'ధ్యానం & బ్యాలెన్సింగ్ గైడ్ (PDF)',
        description: 'స్వీయ సాక్షాత్కారం మరియు సమతుల్య పద్ధతుల కోసం ముద్రించగల మార్గదర్శిని.',
        href: '/Meditation-and-Balancing-Guide.pdf',
        label: 'PDF డౌన్‌లోడ్ చేయండి',
        icon: 'book',
      },
      {
        title: 'ఆన్‌లైన్ మార్గదర్శిత ధ్యానం',
        description: 'మీ రోజువారీ ధ్యానాన్ని లోతుగా చేసుకోవడానికి రికార్డ్ చేసిన సెషన్లను వినండి.',
        href: 'https://wemeditate.com/meditations',
        label: 'ఇప్పుడు వినండి',
        icon: 'audio',
      },
      {
        title: '21 రోజుల ధ్యాన మార్గం',
        description: 'We Meditate యాప్‌లో 21 రోజుల క్రమబద్ధమైన సెషన్లను అనుసరించండి.',
        icon: 'app',
      },
    ],
    stores: ['యాప్ స్టోర్‌లో డౌన్‌లోడ్ చేయండి', 'గూగుల్ ప్లేలో పొందండి'],
    journeyBannerTitle: 'సమీప కేంద్రంలో ధ్యానం చేయాలనుకుంటున్నారా?',
    journeyBannerBody: 'రోజు, సమయం వారీగా హైదరాబాద్ కేంద్రాలను చూడండి లేదా మీకు సరైన మార్గాన్ని ఎంచుకోండి.',
    journeyPrimary: 'కేంద్రాలను చూడండి',
    journeySecondary: 'నా మార్గాన్ని ఎంచుకోండి',
    talkHeader: [
      'నేటి ప్రసంగం',
      'నేటి ప్రసంగంతో ధ్యానం చేయండి',
      'శ్రీమాతాజీ ప్రసంగాన్ని విని, అనంతరం నిర్విచార చైతన్య స్థితిలో నిశ్శబ్దంగా కూర్చోండి.',
    ],
  },
} as const;

export const dynamic = 'force-dynamic';

export const metadata: Metadata = pageMetadata({
  title: 'Guided Kundalini & Chakra Meditation (Free 10-Min Practice)',
  description:
    'Try free Sahaja Yoga meditation at home: 7-step Kundalini awakening (Self-Realization), 7-chakra & channel balancing guide, and free local Hyderabad centers.',
  path: '/meditate',
  image: '/meditate-hero.png',
  keywords: [
    'meditation',
    'free meditation',
    'guided meditation',
    'kundalini meditation',
    'chakra meditation',
    'self realization meditation',
    '10 minute meditation at home',
    'Sahaja Yoga meditation',
  ],
});

function SectionHeader({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="max-w-2xl">
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="mt-3 font-display text-[clamp(22px,2.6vw,30px)] leading-[1.18] tracking-[-0.015em] text-[color:var(--ink)]">
        {title}
      </h2>
      <p className="mt-3 text-[15.5px] leading-[1.75] text-[color:var(--muted)] md:text-base">{description}</p>
    </div>
  );
}

const iconMap: Record<'book' | 'audio' | 'app', IconType> = {
  book: FiBookOpen,
  audio: FiHeadphones,
  app: FiSmartphone,
};

export default function MeditatePage() {
  const locale = getRequestLocale();
  const copy = content[locale];

  return (
    <div className="bg-[color:var(--bg)]">
      <SeoJsonLd
        json={[
          {
            '@context': 'https://schema.org',
            '@type': 'WebPage',
            name: copy.heroTitle,
            url: absoluteUrl('/meditate'),
            description: copy.heroBody,
            isAccessibleForFree: true,
          },
          {
            '@context': 'https://schema.org',
            '@type': 'HowTo',
            name: copy.realizationTitle,
            description: copy.realizationIntro,
            totalTime: 'PT10M',
            isAccessibleForFree: true,
            step: copy.realizationSteps.map((step, index) => ({
              '@type': 'HowToStep',
              position: index + 1,
              name: step.place,
              text: `${step.affirmation} ${step.hint}`,
            })),
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
              { '@type': 'ListItem', position: 2, name: 'Guided Meditation', item: absoluteUrl('/meditate') },
            ],
          },
        ]}
      />

      {/* HERO */}
      <section className="wash-dawn border-b border-[color:var(--border)]">
        <div className="mx-auto grid max-w-[1200px] items-center gap-8 px-[var(--gutter)] py-8 sm:py-14 lg:grid-cols-[1.1fr_0.9fr] lg:gap-12 lg:py-20">
          <div>
            <p className="eyebrow">{copy.heroEyebrow}</p>
            <h1 className="mt-3 font-display text-[clamp(26px,3.3vw,38px)] leading-[1.12] tracking-[-0.02em] text-[color:var(--ink)]">
              {copy.heroTitle}
            </h1>
            <p className="mt-4 max-w-xl text-[15.5px] leading-[1.75] text-[color:var(--muted)] md:text-[17px]">
              {copy.heroBody}
            </p>

            <ul className="mt-5 space-y-2.5 max-w-xl text-sm leading-relaxed text-[color:var(--muted)] md:text-[15px]">
              <li className="flex items-start gap-2.5">
                <span className="mt-[8px] h-1.5 w-1.5 shrink-0 rotate-45 bg-[color:var(--accent)]" aria-hidden />
                <span>
                  <strong className="font-semibold text-[color:var(--ink)]">{copy.needLabel}</strong> {copy.need}
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-[8px] h-1.5 w-1.5 shrink-0 rotate-45 bg-[color:var(--accent)]" aria-hidden />
                <span>
                  <strong className="font-semibold text-[color:var(--ink)]">{copy.rhythmLabel}</strong> {copy.rhythm}
                </span>
              </li>
            </ul>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a href="#self-realization" className="btn btn-primary btn-sm">
                <span>{copy.ctaPrimary}</span>
                <FiArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a href="#daily-steps" className="btn btn-secondary btn-sm">
                {copy.ctaSecondary}
              </a>
              <Link
                href="/centers"
                className="inline-flex min-h-[44px] items-center gap-1.5 px-2 text-sm font-semibold text-[color:var(--primary)] hover:underline"
              >
                <FiMapPin className="h-4 w-4" aria-hidden="true" />
                {copy.ctaCenters}
              </Link>
            </div>
          </div>

          <div className="mx-auto w-full max-w-[340px] sm:max-w-[440px]">
            <Image
              src="/meditate-hero.png"
              alt="Calm Sahaja Yoga meditation illustration"
              width={1200}
              height={850}
              className="h-auto w-full rounded-[24px] object-cover shadow-soft"
              priority
            />
          </div>
        </div>
      </section>

      {/* GUIDED SELF-REALIZATION (Vadodara-inspired clarity) */}
      <section id="self-realization" className="scroll-mt-24 bg-[color:var(--surface-2)] py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-[1200px] px-[var(--gutter)]">
          <SectionHeader
            eyebrow={copy.realizationEyebrow}
            title={copy.realizationTitle}
            description={copy.realizationIntro}
          />

          <ul className="mt-6 grid gap-x-8 gap-y-2.5 border-y border-[color:var(--border)] py-5 text-sm leading-relaxed text-[color:var(--muted)] sm:grid-cols-2 lg:grid-cols-4">
            {copy.beforeNotes.map((note) => (
              <li key={note} className="flex items-start gap-2.5">
                <span className="mt-[8px] h-1.5 w-1.5 shrink-0 rotate-45 bg-[color:var(--accent)]" aria-hidden />
                <span>{note}</span>
              </li>
            ))}
          </ul>

          <div className="mt-8 grid items-start gap-8 lg:grid-cols-[0.78fr_1.22fr] lg:gap-12">
            <div className="lg:sticky lg:top-24 space-y-5">
              <div className="mx-auto max-w-[240px] sm:max-w-[290px] lg:mx-0">
                <Image
                  src="/maaa-with-hand.jpg"
                  alt="Shri Mataji Nirmala Devi portrait for Self-Realization meditation"
                  width={900}
                  height={1200}
                  className="arch h-auto w-full object-cover shadow-soft"
                />
                <p className="mt-3 text-center text-xs leading-relaxed text-[color:var(--muted)] lg:text-left">
                  {copy.portraitCaption}
                </p>
              </div>

              <div className="rounded-2xl border border-[color:var(--border)] border-t-2 border-t-[color:var(--accent)] bg-[color:var(--surface)] p-5">
                <h3 className="font-display text-lg font-medium text-[color:var(--ink)]">{copy.afterTitle}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[color:var(--muted)]">{copy.afterBody}</p>
              </div>
            </div>

            <div className="rounded-2xl border border-[color:var(--border)] border-t-2 border-t-[color:var(--accent)] bg-[color:var(--surface)] px-5 py-2 shadow-sm sm:px-8 sm:py-4">
              <ol className="divide-y divide-[color:var(--border)]">
                {copy.realizationSteps.map((item, index) => (
                  <li key={item.place} className="flex gap-4 py-4 sm:py-5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[color:var(--surface-2)] font-display text-sm font-semibold text-[color:var(--primary)]">
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[15px] font-medium leading-snug text-[color:var(--ink)]">{item.place}</p>
                      <p className="mt-1.5 font-display text-[17px] italic leading-snug text-[color:var(--primary)]">
                        {item.affirmation}
                      </p>
                      <p className="mt-1 text-xs font-medium text-[color:var(--muted)]">{item.hint}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* BALANCING OUR CHANNELS (Decluttered single-border editorial cards) */}
      <section id="daily-steps" className="scroll-mt-24 bg-[color:var(--bg)] py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-[1200px] px-[var(--gutter)]">
          <SectionHeader
            eyebrow={copy.stepsHeader[0]}
            title={copy.stepsHeader[1]}
            description={copy.stepsHeader[2]}
          />

          <div className="mt-8 grid gap-6 md:grid-cols-3 lg:gap-8">
            {copy.steps.map((step) => (
              <article
                key={step.tag}
                className="flex h-full flex-col rounded-2xl border border-[color:var(--border)] border-t-2 border-t-[color:var(--accent)] bg-[color:var(--surface)] p-5 shadow-sm sm:p-6"
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[color:var(--muted)]">
                  {step.tag}
                </p>
                <h3 className="mt-2 font-display text-xl font-medium leading-snug text-[color:var(--ink)]">
                  {step.title}
                </h3>

                <div className="mt-4 overflow-hidden rounded-xl bg-[color:var(--surface-2)] p-3">
                  <Image
                    src={step.image}
                    alt={step.title}
                    width={900}
                    height={900}
                    className="mx-auto h-auto max-h-60 w-full object-contain"
                  />
                </div>

                <p className="mt-4 text-sm leading-relaxed text-[color:var(--muted)]">{step.why}</p>
                <p className="mt-3 text-sm leading-relaxed text-[color:var(--ink)]">{step.posture}</p>

                <blockquote className="mt-auto border-l-2 border-[color:var(--accent)] pl-3.5 pt-1 text-sm italic leading-relaxed text-[color:var(--ink)]">
                  <span className="mt-4 block">{step.affirmation}</span>
                </blockquote>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* UNDERSTAND THE SUBTLE SYSTEM */}
      <section id="subtle-system" className="scroll-mt-24 border-y border-[color:var(--border)] bg-[color:var(--surface-2)] py-12 sm:py-16 lg:py-20">
        <div className="mx-auto grid max-w-[1200px] items-center gap-10 px-[var(--gutter)] lg:grid-cols-[0.95fr_1.05fr] lg:gap-12">
          <div>
            <SectionHeader
              eyebrow={copy.subtleHeader[0]}
              title={copy.subtleHeader[1]}
              description={copy.subtleHeader[2]}
            />

            <div className="mt-7 divide-y divide-[color:var(--border)]">
              {copy.subtleChannels.map((channel) => (
                <div key={channel.title} className="py-4 first:pt-0 last:pb-0">
                  <h3 className="font-display text-lg font-medium text-[color:var(--ink)] sm:text-xl">{channel.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[color:var(--muted)] sm:text-[15.5px]">
                    {channel.body}
                  </p>
                </div>
              ))}
            </div>

            <p className="mt-6 text-sm italic leading-relaxed text-[color:var(--muted)]">{copy.subtleFootnote}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/chakra-meditation" className="btn btn-secondary btn-sm">
                {locale === 'te' ? '7 చక్రాల మార్గదర్శి' : '7 Chakras & Subtle System Guide'}
              </Link>
              <Link href="/kundalini-meditation" className="btn btn-secondary btn-sm">
                {locale === 'te' ? 'కుండలిని ధ్యాన మార్గదర్శి' : 'Kundalini Meditation Guide'}
              </Link>
            </div>
          </div>

          <div className="mx-auto w-full max-w-[540px]">
            <Image
              src="/subtle-system.png"
              alt="Nadis and chakras subtle system diagram"
              width={1800}
              height={1800}
              className="h-auto w-full rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-3 shadow-sm"
            />
          </div>
        </div>
      </section>

      {/* WHAT TO EXPECT (Vadodara-inspired numbered flow + 2x2 Good to Know) */}
      <section id="what-to-expect" className="scroll-mt-24 bg-[color:var(--bg)] py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-[1200px] px-[var(--gutter)]">
          <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
            <div>
              <SectionHeader
                eyebrow={copy.expectHeader[0]}
                title={copy.expectHeader[1]}
                description={copy.expectHeader[2]}
              />

              <ol className="mt-6 space-y-3 text-[15px] leading-relaxed text-[color:var(--muted)] sm:text-base">
                {copy.expectSteps.map(([lead, body], idx) => (
                  <li key={lead} className="flex gap-3">
                    <span className="numeric-font shrink-0 font-semibold text-[color:var(--primary)]">{idx + 1}.</span>
                    <span>
                      <strong className="font-semibold text-[color:var(--ink)]">{lead}</strong> {body}
                    </span>
                  </li>
                ))}
              </ol>
            </div>

            <div>
              <Image
                src="/sahaja2.jpg"
                alt="Calm group meditation session"
                width={900}
                height={630}
                className="aspect-[10/7] w-full rounded-2xl object-cover shadow-soft"
              />
            </div>
          </div>

          <div className="mt-12 sm:mt-16">
            <h3 className="font-display text-2xl font-medium text-[color:var(--ink)] sm:text-[28px]">
              {copy.goodToKnowTitle}
            </h3>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              {copy.goodToKnow.map((card) => (
                <div
                  key={card.title}
                  className="rounded-2xl border border-[color:var(--border)] border-t-2 border-t-[color:var(--accent)] bg-[color:var(--surface)] p-6 shadow-sm"
                >
                  <h4 className="text-lg font-semibold text-[color:var(--ink)]">{card.title}</h4>
                  <p className="mt-2 text-sm leading-relaxed text-[color:var(--muted)] sm:text-[15px]">{card.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* TALK OF THE DAY */}
      <DailyTalkOfTheDay
        eyebrow={copy.talkHeader[0]}
        title={copy.talkHeader[1]}
        description={copy.talkHeader[2]}
      />

      {/* PRACTICE RESOURCES & NEXT STEPS (No intrusive auto-popup) */}
      <section className="bg-[color:var(--bg)] py-12 sm:py-16">
        <div className="mx-auto max-w-[1200px] px-[var(--gutter)]">
          <SectionHeader
            eyebrow={copy.resourcesHeader[0]}
            title={copy.resourcesHeader[1]}
            description={copy.resourcesHeader[2]}
          />

          <div className="mt-8 grid gap-6 lg:grid-cols-3">
            {copy.featureCards.map((card) => {
              const Icon = iconMap[card.icon];
              const stores =
                card.icon === 'app'
                  ? [
                      {
                        href: 'https://apps.apple.com/in/app/we-meditate/id6465684494',
                        label: copy.stores[0],
                      },
                      {
                        href: 'https://play.google.com/store/apps/details?id=co.wemeditate.sahajaapp&pcampaignid=web_share',
                        label: copy.stores[1],
                      },
                    ]
                  : null;

              return (
                <article
                  key={card.title}
                  className="flex h-full flex-col rounded-2xl border border-[color:var(--border)] border-t-2 border-t-[color:var(--accent)] bg-[color:var(--surface)] p-6 shadow-sm"
                >
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[color:var(--surface-2)] text-[color:var(--primary)]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold leading-snug text-[color:var(--ink)] sm:text-xl">
                    {card.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[color:var(--muted)]">{card.description}</p>
                  <div className="mt-auto pt-5">
                    {stores ? (
                      <div className="flex flex-col gap-2.5">
                        {stores.map((store) => (
                          <a
                            key={store.label}
                            href={store.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-secondary btn-sm w-full"
                          >
                            {store.label}
                          </a>
                        ))}
                      </div>
                    ) : 'href' in card ? (
                      <a
                        href={card.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-primary btn-sm w-full"
                      >
                        <span>{card.label}</span>
                        <FiArrowRight className="h-4 w-4" aria-hidden="true" />
                      </a>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>

          <div className="mt-10 flex flex-col gap-4 rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface-2)] p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div className="max-w-xl">
              <h3 className="font-display text-xl font-medium text-[color:var(--ink)] sm:text-2xl">
                {copy.journeyBannerTitle}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[color:var(--muted)]">{copy.journeyBannerBody}</p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link href="/centers" className="btn btn-primary btn-sm">
                {copy.journeyPrimary}
              </Link>
              <Link href="/start-your-journey?source=meditate" className="btn btn-secondary btn-sm">
                {copy.journeySecondary}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
