import { cvUrl } from '../lib/cv';
export type Locale = 'en' | 'zh';
export const identity = {
  name: 'Shay Chen', chineseName: '陈乐涵', email: 'shay04817@gmail.com',
  phones: [
    { country:'be', number:'+32 456 77 71 45', en:'Belgium', zh:'比利时' },
    { country:'cn', number:'+86 18701126817', en:'China', zh:'中国' }
  ] as const,
  linkedin: 'https://www.linkedin.com/in/shay-chen-a3a1592b4/', github: 'https://github.com/ShayChen817', knoqs: 'https://knoqs.com/',
  cv: cvUrl, leuvo: 'https://leuvo-intro.vercel.app/', band: 'http://slow-erosion.asia/', updated: '2026-12-24'
};
export const chapters = ['abstract', 'engineering', 'works', 'awards', 'writing', 'art', 'toolkit', 'contact'] as const;
export const employers = {
  Sweco: { url:'https://www.swecogroup.com/', logo:'sweco-logo.png', color:'#c6b37c', size:.60 },
  DataCamp: { url:'https://www.datacamp.com/', logo:'datacamp-logo.svg', color:'#03EF62', size:.52 },
  KNOQS: { url:'https://knoqs.com/', logo:'knoqs-logo.png', color:'#58b395', size:.56 }
} as const;
export const copy = {
  en: {
    lang: 'en', other: 'zh', title: 'Shay Chen — Engineering & Music', description: 'Shay Chen / 陈乐涵. Engineer working across electronics, software and AI, guitarist, and Art & Design Director of Slow Erosion. Based in Leuven, Belgium.',
    skip: 'Skip to content', index: 'Index', close: 'Close index', contents: 'A table of contents', journal: 'A journal printed in ink', edition: 'Selected work · 2025—2026',
    role: 'Engineer · Guitarist', location: 'From Beijing · Based in Leuven, Belgium', scroll: 'Scroll to read',
    nav: ['About', 'Engineering', 'Works', 'Awards', 'Writing', 'Music', 'Toolkit', 'Contact'],
    hint: 'Drag through the water. Click to drop ink.', openEnded: 'present', since: 'Since 2024',
    months: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], gantt: 'Roles across 2026, one brush stroke each',
    worksNote: 'Each project comes with a small working model, written for this page. They all run in your browser.', worksPrivate: 'Most of my projects are private, so they are not on this page.', worksAsk: 'Write to me if you’d like to hear about them.',
    writingTitle: 'Writing', writingNote: 'Two essays: what is left of a will without desire, and who decides what a degree is worth. Open one and it unrolls here.',
    reader: { read: 'Unroll it', page: 'Open as a page', pdf: 'Download PDF', contents: 'Contents', close: 'Roll it up', back: 'Back', on: 'Next', of: 'of', region: 'Essay text. Use the left and right arrow keys to turn.' },
    papers: [
      { id: 'will', figure: 'mirror', slug: 'will-without-desire', title: 'Will without Desire?', sub: 'Choosing an End in Macbeth and Caligula', lead: 'Macbeth and Caligula each give an order to a man who will strike him. Can a will outlast the capacity to desire, and how would anyone watching be able to tell?', meta: 'Comparative literature. Working paper, version 11, 2026. About 9,700 words.', hint: 'Strike the glass.', alt: 'A dark mirror whose reflection answers the pointer. It cracks where it is struck.', pdf: '/assets/Will-without-Desire.pdf' },
      { id: 'degree', figure: 'rosette', slug: 'what-a-degree-certifies', title: 'Who Chooses What a Degree Certifies?', sub: 'Generative AI, Assessment Validity and Students’ Share in Setting Programme Aims', lead: 'When a programme rewrites its rules for AI, it also decides what its degree stands for. Experts can say which aims are sound. Who chooses between them?', meta: 'Higher education and philosophy. Submitted for peer review, December 2026. About 7,900 words.', hint: 'Every line belongs to someone. Sweep across to bring them in.', alt: 'The engraved rosette of a certificate, made of lines that each belong to one person at the rim.', pdf: '' },
    ],
    lineage: { alt: 'A branching lineage tree. Each twig is an answer and the trunk is its source.', hint: 'Point at a branch to trace an answer back to its source.', steps: [
      ['Answer', 'The figure, with its trail attached.'], ['Rule check', 'A deterministic Pandas rule recomputes it. 20 of 20 metrics matched.'],
      ['SQL', 'Claude writes the query from the governed definition.'], ['Business term', 'Collibra says what the metric means.'], ['Source', 'The table the rows came from.']] },
    seal: { alt: 'Ink rings on black water, carrying an invisible watermark.', hint: 'Move the lens to find the mark. Press and drag to damage it.', score: 'Mark recovered', damage: 'Damage it', restore: 'Restore', note: 'A real watermark, two grey levels deep, read back from the pixels alone. Not the hackathon code.' },
    gate: { label: 'Ask this page something', ask: 'Ask', samples: ['Where is Shay based?', 'What did Shay build at DataCamp?', 'Who named Slow Erosion?', 'Does Shay play the drums?'], released: 'Released, with its source', withheld: 'Withheld', why: 'This page does not hold enough evidence to answer that.', evidence: 'Evidence found', needed: 'needed', source: 'Source', note: 'Retrieval here is term matching over the text of this page. The product itself is under NDA.' },
    strings: { hint: 'Drop E. Run the pointer across the strings.', on: 'Turn sound on', off: 'Turn sound off', pluck: 'Pluck string', gain: 'Gain', mute: 'Palm mute', riff: 'Play four bars', stop: 'Stop' },
    field: { alt: 'A contour map. Faint lines show the true field, bright lines what six probes can reconstruct of it.', hint: 'Drag a probe. The bright lines are all the model can know from six readings.', error: 'Reconstruction error', solve: 'Let the solver place them', scatter: 'Scatter them', probe: 'Probe' },
    board: { alt: 'A circuit board in separate layers that close into one as you scroll.', hint: 'Scroll to assemble it. Point at a layer to lift it out.', layers: ['Parts', 'Signal', 'Ground', 'Power', 'Signal'] },
    record: { alt: 'A small pixel photograph of a white guitar. Clicking it paints a scratch.', hint: 'Both sides sign, then try scratching the guitar.', sender: 'Sender', receiver: 'Receiver', senderNote: 'No marks when I packed it.', receiverNote: 'Same as the photo.', sign: 'Sign', signed: 'Signed', waiting: 'Waiting for both signatures', sealed: 'Sealed. The copy matches.', broken: 'The seal is broken.', changed: 'of 256 bits changed', restore: 'Restore the photo', note: 'A real SHA-256 fingerprint, computed in your browser. It shows whether a copy changed, not whether a scene was true.', original: 'Sealed record', copy: 'This copy' },
    cv: 'Download CV (PDF)', view: 'View CV', email: 'Email', phone: 'Telephone',
    abstractTitle: 'Precision in the system.\nFeeling in the details.',
    abstract: "I'm Shay — 陈乐涵.\n\nAn engineer working at the intersection of electronics, software, and AI, currently studying Engineering Technology (Electronics & ICT) at KU Leuven.\n\nI build systems meant to exist beyond the prototype — from backend infrastructure and multi-tenant platforms to AI-powered workflows. I'm drawn to problems that demand both technical depth and independent judgment, and I care as much about why something is built as how it works.\n\nOutside engineering, I'm a guitarist and the art & design director of Slow Erosion, where I explore the visual identity of music.\n\nI have a soft spot for thoughtful engineering, unconventional ideas, and things made with intention.",
    abstractMargin: 'Two practices.\nOne way of seeing.', portraitAlt: 'Shay Chen in a navy jacket against a deep blue studio background.', portraitCaption: 'Portrait, Leuven',
    engineeringTitle: 'Engineering', engineeringAbstract: 'Engineering roles I held while studying at KU Leuven.', engineeringMargin: 'Structure before spectacle.\nCare at every layer.',
    experience: [
      {company:'Sweco', from:10, to:null, arrangement:'Internship', role:'Product Engineer Intern', date:'Oct 2026 — present', place:'Leuven, Belgium', text:'Working on software product development in an engineering consultancy setting.', stack:'', note:''},
      {company:'DataCamp', from:7, to:9, arrangement:'Paid internship', role:'Full-Stack Engineer Intern', date:'Jul — Sep 2026', place:'Leuven, Belgium', text:'Built internal tools and dashboards with TypeScript and React, and used AWS services to support workflow automation.', stack:'TypeScript · React · AWS', note:''},
      {company:'KNOQS', from:4, to:10, arrangement:'Part-time contract', role:'Backend / AI Engineer', date:'Apr — Oct 2026', place:'Belgium', headline:'Building from Zero to One', text:'I was the main backend engineer at KNOQS from the first commit through production. I built the backend of an AI knowledge platform for European SMEs.\n\nWorking with the founding team, I connected enterprise data to AI workflows and carried features from their first design through deployment. I used LLM evaluations and added a verification gate that withheld answers without enough source evidence. I also set up, deployed and monitored the production environment myself.\n\nKNOQS was an opening chapter for me as an engineer. I learned to make decisions while the requirements were still taking shape, and to stay responsible for what happened after a feature shipped.', stack:'FastAPI · PostgreSQL · Docker · Coolify', note:'Further product details are under NDA.'}
    ], educationLabel:'Education', education: ['KU Leuven · Bachelor of Engineering Technology (ICT) · 2024—present'],
    worksTitle: 'Works', worksAbstract: 'Built, tested, put to work.', worksMargin: 'Three projects.\nSystems made tangible.', 
    projects: [
      {id:'data', title:'Ask Your Data', year:'2026', category:'AI / DATA GOVERNANCE', summary:'From governance metadata to answers you can trace.', prize:true, description:'A metadata-grounded assistant that turns Collibra governance data into traceable, context-aware SQL with Claude. A deterministic Pandas rule engine checks the numbers: 20 of 20 metric outputs verified.', stack:'Python · Flask · RAG · Collibra API · Databricks · Render', award:'Grand Prize, Collibra Track + Best Technical Award', context:'Next Level Challenge · Leuven · 300+ participants', citation:'Ask Your Data. Next Level Challenge Hackathon, Leuven.', link:''},
      {id:'newtech', title:'NewTech', year:'2026', category:'SIMULATION / HARDWARE', summary:'Instruments don’t get to guess.', description:'The redesign of an industrial instrument, in two halves that have to agree with each other: a simulation that says what it should read, and a board designed to read it. I wrote the blueprint for both, with its key numbers checked automatically on every change.', stack:'Python · Simulation · PCB design · CI', award:'In development, part-time', context:'Under NDA. Both exhibits use an invented field and an invented layout.', citation:'', link:''},
      {id:'leuvo', title:'Leuvo', year:'2026', category:'TRUST / IMAGES', summary:'One photo, and both sides of the story.', description:'A shared photo record for everyday handovers: a rented room, a second-hand guitar, a parcel. Both people look at the same picture and add what they know. If the file is changed afterwards, the record shows it.', stack:'Capture · Detect · Prove · Verify', award:'In development', context:'Leuven, Belgium', citation:'', link:'https://leuvo-intro.vercel.app/', linkText:'See the introduction'},
      {id:'aqua', title:'Aqua Seal', year:'2025', category:'WEB3 / DIGITAL OWNERSHIP', summary:'A quiet mark. Verifiable ownership.', prize:true, description:'Decentralised IP protection through invisible watermarks for images, audio and PDFs. A React / TypeScript frontend and FastAPI backend verify ownership against on-chain metadata using MetaMask, CAMP Network and Origin SDK.', stack:'FastAPI · React · TypeScript · Docker · CAMP Network', award:'Grand Prize, CAMP Network Track', context:'WAIB Summit Hackathon · Monaco', citation:'Aqua Seal. WAIB Summit Hackathon, Monaco.', link:''},
      {id:'knoqs', title:'KNOQS', year:'2026', category:'BACKEND / KNOWLEDGE SYSTEMS', summary:'I led backend development for a multi-tenant AI knowledge platform, from the first commit to production.', description:'What makes an AI answer verifiable? In a knowledge system, hybrid retrieval can surface candidate passages, and the answer can cite the passages that support each claim.\n\nA verification gate checks those claims against the retrieved text before release. If the evidence is insufficient, the system withholds the answer. Evaluation should cover both outcomes: supported answers that pass and unsupported answers that are withheld.', stack:'Hybrid retrieval · LLM evaluation', award:'Backend / AI engineering · Apr–Oct 2026', context:'Belgium · Confidential under NDA', citation:'Chen, S. (2026). KNOQS. Backend / AI engineering, Belgium.', link:''}
    ], awardsTitle:'Awards', awardsHint:'The lamp follows your pointer.',
    awards:[
      { figure:'tree', year:'2026', titles:['Grand Prize','Best Technical Award'], event:'Next Level Challenge, Leuven', detail:'Won the Collibra Track, and the technical award across all tracks. More than 300 participants.', project:'Ask Your Data', href:'#data' },
      { figure:'ring', year:'2025', titles:['Grand Prize'], event:'WAIB Summit, Monaco', detail:'Won the CAMP Network Track.', project:'Aqua Seal', href:'#aqua' },
      { figure:'arm', year:'2020', titles:['First Prize'], event:'20th Beijing Youth Robot Competition', detail:'Held online. A second prize in Comprehensive Skills followed at the 21st Beijing Robot Competition.', project:'', href:'' },
      { figure:'rover', year:'2019', titles:['First Prize','Champion, Comprehensive Skills'], event:'Haidian District Youth Robot Competition, Beijing', detail:'', project:'', href:'' }
    ], artTitle:'Music & art direction', artAbstract:'The other side of the practice.', artRole:'Art & Design Director', artMargin:'Sound takes shape.\nA visual language for music.',
    earlyStage:'Early days, on stage', atticRole:'High-school band · Guitarist', atticText:'Performed with The Attic, my high-school band, for an audience of more than 500.', audience:'PEOPLE IN THE AUDIENCE',
    bandIntro:'Slow Erosion is a metalcore band from Wuhan, China, formed in 2023 by former members of DOPAINE. Its sound draws on the coldness of black metal, the vastness of post-rock and the haze of shoegaze — suspended between violence and dream, oppression and weightlessness.',
    artStatement:'I named the band Slow Erosion. The name speaks to the gradual wearing away of the self under systems, technology, capital and social order. It is the starting point for my art direction: a dark dream shaped around quiet dispossession, numbness and the slow loss of our capacity to resist. The end arrives as a low, prolonged sigh.', artCredit:'Naming & art direction / Shay Chen', bandAlt:'Shay Chen playing a white electric guitar in a rehearsal room.', bandCaption:'Rehearsal. It wears away where you touch it.', bandVisit:'Visit Slow Erosion', bandFacts:'Wuhan, China · Formed in 2023 · Metalcore / black metal / post-rock / shoegaze',
    notesTitle:'Field notes', notesAbstract:'A little life, in the margins.', notesText:'A pause by the sea in Nice. A little distance from the screen. The work is better when life gets a say.', stageAlt:'Shay presenting Ask Your Data with a microphone at the Next Level Challenge.', stageCaption:'Next Level Challenge · Leuven · 2026', niceAlt:'Shay at a blue railing overlooking the sea and the Promenade des Anglais in Nice.', niceCaption:'Promenade des Anglais, Nice. The only sea on this page that is not code.',
    toolkitTitle:'The rigging', toolkitAbstract:'Every tool, tied to the work it held up. Point at one and its lines take the load.', toolkitLoose:'Nothing on this page hangs from this one yet.', skillLabels:['Daily toolkit', 'Also used'],
    contactTitle:'Write to me', contactAbstract:'Good work begins with a conversation.', contactText:'Open to backend, AI and full-stack roles, and to art direction for music.', copy:'Copy email', copied:'Copied', copyFailed:'Please select and copy the email above.', contactMargin:'Based in Leuven.\nConnected elsewhere.', footerLine:'Build carefully.\nLeave a mark.', colophon:'Set in Instrument Serif, Newsreader, Noto Serif SC and LXGW WenKai. The sea is a fluid simulation in WebGL2. Built with Astro.', updated:'Last updated', top:'Back to the beginning',
  },
  zh: {
    lang:'zh-CN', other:'en', title:'陈乐涵 Shay Chen — 工程与音乐', description:'陈乐涵的个人期刊。电子工程、软件与 AI，吉他演奏与 Slow Erosion 乐队艺术指导。现居比利时鲁汶。',
    skip:'跳至正文', index:'目录', close:'关闭目录', contents:'本期目录', journal:'墨印的期刊', edition:'作品选集 · 2025—2026',
    role:'工程师 · 吉他手', location:'来自北京 · 现居比利时鲁汶', scroll:'向下阅读',
    nav:['关于我','工程实践','项目','奖项','文章','音乐','工具','联系'],
    hint:'划过水面，搅动墨色。点击，落一滴墨。', openEnded:'至今', since:'始于 2024 年',
    months:['1','2','3','4','5','6','7','8','9','10','11','12'], gantt:'2026 年的经历，一笔一段',
    worksNote:'每个项目都附一件可以动手的小模型，专为这一页而写，全部在你的浏览器里运行。', worksPrivate:'大部分项目都是私密的，没有放在这一页。', worksAsk:'想了解的话，欢迎联系我。',
    writingTitle:'文章', writingNote:'两篇英文文章：没有欲望，意志还剩下什么；一张学位证书的分量，由谁来定。点开，就在这里展卷。',
    reader:{ read:'展卷', page:'单独打开', pdf:'下载 PDF', contents:'目录', close:'收卷', back:'往前', on:'往后', of:'/', region:'文章正文，可用左右方向键翻页。' },
    papers:[
      { id:'will', figure:'mirror', slug:'will-without-desire', title:'Will without Desire?', sub:'Choosing an End in Macbeth and Caligula', lead:'麦克白与卡里古拉，都向将要对自己动手的人下过命令。欲望的能力毁掉之后，意志还能独自留下来吗？旁观的人又怎么看得出来？', meta:'比较文学。工作论文第 11 版，2026 年。英文，约 9,700 词。', hint:'敲一下镜面。', alt:'一面暗色的镜子，映像随指针而动，敲击之处会裂开。', pdf:'/assets/Will-without-Desire.pdf' },
      { id:'degree', figure:'rosette', slug:'what-a-degree-certifies', title:'Who Chooses What a Degree Certifies?', sub:'Generative AI, Assessment Validity and Students’ Share in Setting Programme Aims', lead:'一个专业为 AI 改写规则时，也在决定它的学位代表什么。哪些目标站得住脚，可以由专家判断。在这些目标之间，由谁来选？', meta:'高等教育与哲学。2026 年 12 月投稿，同行评审中。英文，约 7,900 词。', hint:'每条线都属于一个人。划过去，把他们请进来。', alt:'证书上的雕刻花纹，每一条线都属于圆周上的一个人。', pdf:'' },
    ],
    lineage:{ alt:'一棵分叉的数据谱系树：每根末梢是一个答案，树干是它的来源。', hint:'指向任意枝条，把答案追溯到源头。', steps:[
      ['答案','给出数字，也附上来路。'],['规则校验','确定性的 Pandas 规则重新计算，20 项指标全部吻合。'],
      ['SQL','Claude 依据治理定义写出查询。'],['业务术语','Collibra 说明这个指标的含义。'],['来源','这些数据出自哪张表。']] },
    seal:{ alt:'黑色水面上的墨色圆环，其中藏着一枚隐形水印。', hint:'移动镜片寻找印记。按住拖动，试着破坏它。', score:'印记还原度', damage:'破坏它', restore:'复原', note:'真实的水印，只有两级灰度之差，仅凭像素读回。并非黑客松原代码。' },
    gate:{ label:'向这一页提问', ask:'提问', samples:['陈乐涵现居哪里？','在 DataCamp 开发了什么？','乐队名字由谁取定？','会弹钢琴吗？'], released:'放行，并附出处', withheld:'暂缓作答', why:'这一页没有足够的证据回答这个问题。', evidence:'找到的证据', needed:'需要', source:'出处', note:'这里只对本页文字做词语匹配检索。产品本身受保密协议约束。' },
    strings:{ hint:'Drop E 调弦。让指针划过琴弦。', on:'打开声音', off:'关闭声音', pluck:'拨动琴弦', gain:'增益', mute:'闷音', riff:'弹四小节', stop:'停下' },
    field:{ alt:'一张等高线图：暗线是真实的场，亮线是六个探头能重建出的部分。', hint:'拖动探头。亮线就是模型凭六个读数所能知道的一切。', error:'重建误差', solve:'交给求解器布点', scatter:'打散', probe:'探头' },
    board:{ alt:'一块分层展开的电路板，随滚动合为一体。', hint:'向下滚动，把它装起来。指向某一层，把它抽出来看。', layers:['器件','信号','接地','电源','信号'] },
    record:{ alt:'一张像素风的白色吉他照片，点击会留下划痕。', hint:'双方先签字，再试着在吉他上划一道。', sender:'寄出方', receiver:'收到方', senderNote:'打包时没有划痕。', receiverNote:'和照片一致。', sign:'签字', signed:'已签', waiting:'等待双方签字', sealed:'已封存，副本一致。', broken:'封印已破。', changed:'/ 256 位发生变化', restore:'复原照片', note:'真实的 SHA-256 指纹，在你的浏览器里计算。它能说明副本是否被改动，不能证明画面本身为真。', original:'封存的记录', copy:'这份副本' }, cv:'下载简历（PDF）', view:'查看简历', email:'邮件', phone:'电话',
    abstractTitle:'系统里的精确。\n细节中的感受。', abstract:"我是 Shay，陈乐涵。\n\n电子与信息工程背景，目前就读于鲁汶大学，主要从事软件系统与人工智能相关的工程实践。\n\n比起停留在原型和概念，我更喜欢构建真正投入使用的系统。从后端架构、多租户平台到人工智能应用，我关心技术如何运作，也关心一个方案为什么值得被选择。\n\n工程之外，我是一名吉他手，也是 Slow Erosion 的艺术与设计总监，负责探索音乐在视觉上的表达。\n\n我偏爱有判断力的设计、非惯常的想法，以及那些经过认真思考才被创造出来的东西。", abstractMargin:'两种实践。\n同一种目光。', portraitAlt:'陈乐涵穿深蓝色外套，在蓝色背景前拍摄的肖像。', portraitCaption:'肖像，鲁汶',
    engineeringTitle:'工程实践', engineeringAbstract:'在鲁汶大学读本科期间的工程经历。', engineeringMargin:'先有结构，再有表达。\n每一层都值得认真。',
    experience:[
      {company:'Sweco',from:10,to:null,arrangement:'实习',role:'产品工程师实习生',date:'2026 年 10 月 — 至今',place:'比利时，鲁汶',text:'在工程咨询环境中参与软件产品开发。',stack:'',note:''},
      {company:'DataCamp',from:7,to:9,arrangement:'带薪实习',role:'全栈工程师实习生',date:'2026 年 7 — 9 月',place:'比利时，鲁汶',text:'使用 TypeScript 和 React 开发内部工具与看板，并借助 AWS 服务支持工作流程自动化。',stack:'TypeScript · React · AWS',note:''},
      {company:'KNOQS',from:4,to:10,arrangement:'兼职合同',role:'后端 / AI 工程师',date:'2026 年 4 月 — 10 月',place:'比利时',headline:'从零到一', text:'从第一次提交代码到平台上线，我一直是 KNOQS 的主要后端工程师。我负责为欧洲中小企业搭建 AI 知识平台的后端。\n\n我和创始团队一起把企业数据接入 AI 工作流，从最初的技术设计一直跟到功能上线。我通过 LLM 评测检查回答质量，并在交付前核验来源。证据不足时，系统会暂缓作答。生产环境也由我搭建、部署和监控。\n\n这段经历是我工程生涯的开篇。我学会了在需求还未明朗时做判断，也学会了在功能交付之后，继续为它的运行负责。', stack:'FastAPI · PostgreSQL · Docker · Coolify',note:'产品细节受保密协议约束。'}
    ],educationLabel:'教育',education:['鲁汶大学 · 工程技术学士（ICT）· 2024 至今'],
    worksTitle:'项目',worksAbstract:'构建、验证，让它真正工作。',worksMargin:'三个项目。\n把系统变成可见之物。',
    projects:[
      {id:'data',title:'Ask Your Data',year:'2026',category:'AI / 数据治理',summary:'从治理元数据，到可追溯的答案。',prize:true,description:'以 Collibra 治理元数据为依据，借助 Claude 生成可追溯、懂上下文的 SQL；确定性的 Pandas 规则引擎负责校验，20 项指标输出全部通过验证。',stack:'Python · Flask · RAG · Collibra API · Databricks · Render',award:'Collibra 赛道总冠军 + 全场最佳技术奖',context:'Next Level Challenge · 鲁汶 · 300+ 参赛者',citation:'Ask Your Data. Next Level Challenge Hackathon, Leuven.',link:''},
      {id:'newtech',title:'NewTech',year:'2026',category:'仿真 / 硬件',summary:'仪表没有资格靠猜。',description:'为一款工业仪表做重新设计。它分成必须彼此印证的两半：一套仿真，说明它应该读到什么；一块电路板，负责把它读出来。两部分的技术蓝图由我撰写，其中的关键数字在每次改动时自动核查。',stack:'Python · 仿真 · PCB 设计 · CI',award:'开发中，兼职参与',context:'受保密协议约束。两件展品使用的都是虚构的场与虚构的布线。',citation:'',link:''},
      {id:'leuvo',title:'Leuvo',year:'2026',category:'信任 / 图像',summary:'一张照片，留住双方的说法。',description:'为日常交接而做的共享照片记录：一间出租屋、一把二手吉他、一件包裹。双方看着同一张照片，各自写下所知。文件若在事后被改动，记录会显示出来。',stack:'拍摄 · 检测 · 存证 · 核验',award:'开发中',context:'比利时，鲁汶',citation:'',link:'https://leuvo-intro.vercel.app/',linkText:'查看介绍页'},
      {id:'aqua',title:'Aqua Seal',year:'2025',category:'WEB3 / 数字所有权',summary:'不显眼的印记，可验证的归属。',prize:true,description:'去中心化的数字版权保护：为图像、音频与 PDF 嵌入隐形水印，以 React / TypeScript 前端和 FastAPI 后端，通过 MetaMask、CAMP Network 与 Origin SDK 对照链上元数据验证所有权。',stack:'FastAPI · React · TypeScript · Docker · CAMP Network',award:'CAMP Network 赛道总冠军',context:'WAIB Summit 黑客松 · 摩纳哥',citation:'Aqua Seal. WAIB Summit Hackathon, Monaco.',link:''},
      {id:'knoqs',title:'KNOQS',year:'2026',category:'后端 / 知识系统',summary:'从首次提交到上线，我负责多租户 AI 知识平台的后端开发。',description:'怎样让 AI 回答可以核验？知识系统可以用混合检索找出候选资料，并给回答里的关键论断标上对应出处。\n\n在交付前，系统逐项检查论断能否从检索到的资料得到支持。证据不足时就暂缓作答。评测应同时覆盖两类情况：有证据的回答能否通过，证据不足的回答能否被拦下。',stack:'Hybrid retrieval · LLM evaluation',award:'后端与 AI 工程 · 2026 年 4 月至 10 月',context:'比利时 · 产品细节受保密协议约束',citation:'Chen, S. (2026). KNOQS. Backend / AI engineering, Belgium.',link:''}
    ],awardsTitle:'奖项',awardsHint:'灯随指针而动。',awards:[
      { figure:'tree', year:'2026', titles:['总冠军','全场最佳技术奖'], event:'Next Level Challenge，鲁汶', detail:'Collibra 赛道总冠军，并获全场技术奖。参赛者超过 300 人。', project:'Ask Your Data', href:'#data' },
      { figure:'ring', year:'2025', titles:['总冠军'], event:'WAIB Summit，摩纳哥', detail:'CAMP Network 赛道总冠军。', project:'Aqua Seal', href:'#aqua' },
      { figure:'arm', year:'2020', titles:['一等奖'], event:'第二十届北京市青少年机器人竞赛', detail:'线上举行。随后在第二十一届北京市机器人竞赛获综合技能二等奖。', project:'', href:'' },
      { figure:'rover', year:'2019', titles:['一等奖','综合技能冠军'], event:'海淀区青少年机器人竞赛', detail:'', project:'', href:'' }
    ],artTitle:'音乐与艺术指导',artAbstract:'实践的另一面。',artRole:'艺术设计总监',artMargin:'让声音有形。\n为音乐建立视觉语言。',
    earlyStage:'更早的舞台',atticRole:'高中乐队 · 吉他手',atticText:'高中时与乐队 The Attic 一起，曾面向 500 多位观众现场演出。',audience:'现场观众',
    bandIntro:'Slow Erosion 来自中国武汉，由 DOPAINE 前成员于 2023 年正式组建。以金属核为根，融入黑金属的冷峻、后摇的辽阔与盯鞋的朦胧，声音悬于暴烈与梦境、压迫与失重之间。',
    artStatement:'Slow Erosion 这个名字由我取定。它指向一种缓慢发生的侵蚀：个体在制度、技术、资本与社会秩序中，逐渐失去锋芒、感知与抵抗的能力。这也是我做艺术指导的出发点——让暗色的梦境承载难以命名的压力、麻木与精神剥落。终点没有轰然降临，只留下一声低沉而绵长的叹息。',artCredit:'乐队命名与艺术指导 / 陈乐涵',bandAlt:'陈乐涵在排练室演奏白色电吉他。',bandCaption:'排练。触碰之处，会被慢慢侵蚀。',bandVisit:'访问乐队官网',bandFacts:'中国武汉 · 2023 年成立 · 金属核 / 黑金属 / 后摇 / 盯鞋',
    notesTitle:'札记',notesAbstract:'在页边，留一点生活。',notesText:'在尼斯的海边停一停，离屏幕远一点。生活参与进来，作品才会更好。',stageAlt:'Shay 在 Next Level Challenge 手持麦克风介绍 Ask Your Data。',stageCaption:'Next Level Challenge · 鲁汶 · 2026',niceAlt:'陈乐涵在尼斯海边的蓝色栏杆旁，远处是英国人大道与地中海。',niceCaption:'尼斯，英国人大道。这一页上唯一不是代码的海。',
    toolkitTitle:'缆索',toolkitAbstract:'每件工具，都系着它撑起过的工作。指向其中一件，它的缆绳就会绷紧。',toolkitLoose:'这一页上，还没有项目挂在它身上。',skillLabels:['日常主力','用过的工具'],contactTitle:'来信',contactAbstract:'好的作品，从一次交谈开始。',contactText:'欢迎后端、AI、全栈相关机会，也欢迎音乐相关的视觉合作。',copy:'复制邮箱',copied:'已复制',copyFailed:'请选中并复制上方邮箱。',contactMargin:'现居鲁汶。\n连接更远的地方。',footerLine:'慎造，\n留痕。',colophon:'字体：Instrument Serif、Newsreader、思源宋体与霞鹜文楷。墨海为 WebGL2 流体模拟。基于 Astro 构建。',updated:'最后更新',top:'回到开篇',
  }
} as const;
export const skills = {
  en: [
    ['Python · SQL · FastAPI', 'PostgreSQL (RLS) · Alembic', 'Redis · pgvector', 'RAG · LLM evaluation', 'Docker · Kubernetes · Coolify', 'Prometheus · Grafana'],
    ['TypeScript · React · Next.js', 'Flask · Pandas · Databricks', 'AWS · Collibra API']
  ],
  zh: [
    ['Python · SQL · FastAPI', 'PostgreSQL 行级安全（RLS） · Alembic', 'Redis · pgvector', 'RAG · LLM 评测', 'Docker · Kubernetes · Coolify', 'Prometheus · Grafana'],
    ['TypeScript · React · Next.js', 'Flask · Pandas · Databricks', 'AWS · Collibra API']
  ]
};
export type Copy = typeof copy[Locale];
